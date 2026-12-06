#!/usr/bin/env bash
# Ana akışlar için curl duman testi. Kullanım: BASE=http://localhost:3002 bash scripts/smoke.sh
# Önce: npm run seed ve sunucu çalışıyor olmalı (giriş sınırına takılmamak için: AUTH_THROTTLE_LIMIT=1000 npm run start:prod). Gerekli: curl, jq
BASE="${BASE:-http://localhost:3002}"
PASS=0; FAIL=0
ok()   { PASS=$((PASS+1)); echo "  ok   - $1"; }
bad()  { FAIL=$((FAIL+1)); echo "  FAIL - $1 (beklenen: $2, gelen: $3)"; }
# req METHOD PATH TOKEN [JSON]  -> BODY ve CODE değişkenlerini doldurur
req() {
  local m="$1" p="$2" t="$3" d="$4"
  local args=(-s -o /tmp/smoke_body -w '%{http_code}' -X "$m" "$BASE$p" -H 'Content-Type: application/json')
  [ -n "$t" ] && args+=(-H "Authorization: Bearer $t")
  [ -n "$d" ] && args+=(-d "$d")
  CODE=$(curl "${args[@]}"); BODY=$(cat /tmp/smoke_body)
}
expect() { # expect "açıklama" beklenenKod
  if [ "$CODE" = "$2" ]; then ok "$1"; else bad "$1" "$2" "$CODE: $BODY"; fi
}
j() { echo "$BODY" | jq -r "$1"; }
login() { req POST /auth/login "" "{\"email\":\"$1\",\"sifre\":\"${2:-Test1234!}\"}"; j .accessToken; }

echo "== Auth =="
req POST /auth/login "" '{"email":"admin@tutoring.test","sifre":"yanlis"}'; expect "yanlış şifre 401" 401
[ "$(j .code)" = "UNAUTHORIZED" ] && ok "hata biçimi {error,code}" || bad "hata biçimi" UNAUTHORIZED "$BODY"
req POST /auth/login "" '{"email":"admin@tutoring.test","sifre":"Test1234!"}'; expect "admin login" 200
ADMIN=$(j .accessToken); AREFRESH=$(j .refreshToken)
req POST /auth/refresh "" "{\"refreshToken\":\"$AREFRESH\"}"; expect "refresh (rotation)" 200
NEWREFRESH=$(j .refreshToken); ADMIN=$(j .accessToken)
req POST /auth/refresh "" "{\"refreshToken\":\"$AREFRESH\"}"; expect "eski refresh token reddedilir" 401
req POST /auth/refresh "" "{\"refreshToken\":\"$NEWREFRESH\"}"; expect "reuse sonrası oturum kapanır" 401
ADMIN=$(login admin@tutoring.test)
req POST /auth/logout "$ADMIN"; expect "logout" 200
req POST /auth/register "" '{"ad":"X","email":"x@y.com","sifre":"123456","role":"Admin"}'; expect "Admin olarak kayıt reddedilir" 400
SUF=$RANDOM
req POST /auth/register "" "{\"ad\":\"Yeni Öğrenci\",\"email\":\"yeni$SUF@test.com\",\"sifre\":\"123456\",\"role\":\"Öğrenci\"}"; expect "register Öğrenci" 201
req POST /auth/register "" "{\"ad\":\"Yeni Öğrenci\",\"email\":\"yeni$SUF@test.com\",\"sifre\":\"123456\",\"role\":\"Öğrenci\"}"; expect "aynı email 409" 409
req GET /users ""; expect "tokensız 401" 401

ADMIN=$(login admin@tutoring.test); OGR=$(login ogrenci@tutoring.test); EGT=$(login egitmen@tutoring.test)
VELI=$(login veli@tutoring.test); OGR2=$(login ogrenci2@tutoring.test); EGT3=$(login egitmen3@tutoring.test)

echo "== Roller =="
req GET /users "$OGR"; expect "Öğrenci /users 403" 403
req GET /users "$ADMIN"; expect "Admin /users 200" 200
req GET /stats "$ADMIN"; expect "Admin /stats" 200
req GET /stats "$EGT"; expect "Eğitmen /stats 403" 403

echo "== Eğitmen arama / onay =="
req GET /tutor-profiles "$OGR"; expect "eğitmen listesi" 200
[ "$(j 'length')" = "2" ] && ok "sadece onaylı 2 eğitmen görünür" || bad "onaylı filtre" 2 "$(j length)"
req GET "/tutor-profiles?q=Zeynep" "$OGR"; expect "isimle arama" 200
T1=$(j '.[0].id'); echo "  eğitmen1 id: $T1"
req GET "/tutor-profiles?onayli=false" "$ADMIN"; T3=$(j '.[0].id')
req POST /bookings "$OGR" "{\"tutorId\":\"$T3\",\"baslangic\":\"2030-01-01T10:00:00Z\",\"bitis\":\"2030-01-01T11:00:00Z\"}"; expect "onaysız eğitmene randevu reddedilir" 409
req PATCH "/tutor-profiles/$T3/approve" "$ADMIN" '{"onayli":true}'; expect "Admin eğitmen onaylar" 200
req PATCH "/tutor-profiles/$T3/approve" "$ADMIN" '{"onayli":false}'

echo "== Müsaitlik =="
req GET "/availabilities/mine" "$EGT"; expect "eğitmen müsaitliklerim" 200
AV=$(j '.[0].id'); AVBAS=$(j '.[0].baslangic'); AVBIT=$(j '.[0].bitis')
req POST /availabilities "$EGT" "{\"baslangic\":\"$AVBAS\",\"bitis\":\"$AVBIT\"}"; expect "çakışan müsaitlik 409" 409
[ "$(j .code)" = "AVAILABILITY_OVERLAP" ] && ok "kod AVAILABILITY_OVERLAP" || bad kod AVAILABILITY_OVERLAP "$BODY"
OFFSET=$((30 + RANDOM % 600))   # her çalıştırmada farklı gün: script tekrar çalıştırılabilir
NEXTDAY=$(date -u -d "+$OFFSET days" +%Y-%m-%dT)
req POST /availabilities "$EGT" "{\"baslangic\":\"${NEXTDAY}10:00:00.000Z\",\"bitis\":\"${NEXTDAY}14:00:00.000Z\"}"; expect "yeni müsaitlik eklendi" 201
NEWAV=$(j .id)

echo "== Randevu =="
SLOT=$NEXTDAY
req POST /bookings "$OGR" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}09:00:00.000Z\",\"bitis\":\"${SLOT}10:00:00.000Z\"}"; expect "müsaitlik dışı 409" 409
[ "$(j .code)" = "OUTSIDE_AVAILABILITY" ] && ok "kod OUTSIDE_AVAILABILITY" || bad kod OUTSIDE_AVAILABILITY "$BODY"
req POST /bookings "$OGR" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}10:00:00.000Z\",\"bitis\":\"${SLOT}11:00:00.000Z\"}"; expect "randevu alındı (pending)" 201
B1=$(j .id); [ "$(j .durum)" = "pending" ] && ok "durum pending" || bad durum pending "$(j .durum)"
req POST /bookings "$OGR2" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}10:30:00.000Z\",\"bitis\":\"${SLOT}11:30:00.000Z\"}"; expect "çakışan randevu 409" 409
[ "$(j .code)" = "BOOKING_OVERLAP" ] && ok "kod BOOKING_OVERLAP" || bad kod BOOKING_OVERLAP "$BODY"
req POST /bookings "$OGR2" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}11:00:00.000Z\",\"bitis\":\"${SLOT}12:00:00.000Z\"}"; expect "uç uca randevu çakışmaz" 201
B2=$(j .id)
req GET "/availabilities?tutorId=$T1" "$OGR"; expect "müsaitlik + dolu aralıklar" 200
req PATCH "/bookings/$B1/status" "$OGR" '{"durum":"confirmed"}'; expect "öğrenci onaylayamaz 403" 403
req PATCH "/bookings/$B1/status" "$EGT" '{"durum":"completed"}'; expect "pending->completed geçersiz 409" 409
req PATCH "/bookings/$B1/status" "$EGT" '{"durum":"confirmed"}'; expect "eğitmen onaylar" 200
req PATCH "/bookings/$B1/status" "$EGT" '{"durum":"completed"}'; expect "gelecek ders tamamlanamaz 409" 409
req PATCH "/bookings/$B1/status" "$ADMIN" '{"durum":"completed"}'; expect "Admin tamamlar" 200
req POST /reviews "$OGR2" "{\"bookingId\":\"$B2\",\"puan\":4}"; expect "tamamlanmamış randevuya yorum 409" 409
req POST /reviews "$OGR2" "{\"bookingId\":\"$B1\",\"puan\":4}"; expect "başkasının randevusuna yorum 403" 403
req POST /reviews "$OGR" "{\"bookingId\":\"$B1\",\"puan\":5,\"yorum\":\"Harika\"}"; expect "tamamlanmış randevuya yorum" 201
R1=$(j .id)
req POST /reviews "$OGR" "{\"bookingId\":\"$B1\",\"puan\":5}"; expect "ikinci yorum 409" 409
req POST /reviews "$OGR" "{\"bookingId\":\"$B1\",\"puan\":9}"; expect "puan 9 geçersiz 400" 400
req PATCH "/bookings/$B2/status" "$OGR2" '{"durum":"cancelled"}'; expect "öğrenci iptal eder" 200
req POST /bookings "$OGR" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}11:00:00.000Z\",\"bitis\":\"${SLOT}12:00:00.000Z\"}"; expect "iptal sonrası saat tekrar alınabilir" 201
B3=$(j .id)
req GET /bookings "$VELI"; expect "veli çocuğunun randevularını görür" 200

echo "== Paket / ödeme =="
req GET /packages "$OGR"; PK=$(j '.[0].id'); expect "paket listesi" 200
req POST "/packages/$PK/purchase" "$OGR" '{}'; expect "paket satın al (ödeme bekliyor)" 201
SP=$(j .id); TOP=$(j .toplamDers); [ "$(j .aktif)" = "false" ] && ok "paket aktif değil" || bad aktif false "$(j .aktif)"
req POST /bookings "$OGR" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}12:00:00.000Z\",\"bitis\":\"${SLOT}13:00:00.000Z\",\"studentPackageId\":\"$SP\"}"; expect "ödenmemiş paketle randevu 409" 409
req POST /payments "$OGR" "{\"studentPackageId\":\"$SP\",\"kartNo\":\"4000000000000000\"}"; expect "kart 0000 ile biter -> ödeme reddi 402" 402
req POST /payments "$OGR" "{\"studentPackageId\":\"$SP\",\"kartNo\":\"4242424242424242\"}"; expect "ödeme başarılı" 201
PAY=$(j .id)
req POST /payments "$OGR" "{\"studentPackageId\":\"$SP\"}"; expect "aynı paket tekrar ödenemez 409" 409
req POST /bookings "$OGR" "{\"tutorId\":\"$T1\",\"baslangic\":\"${SLOT}12:00:00.000Z\",\"bitis\":\"${SLOT}13:00:00.000Z\",\"studentPackageId\":\"$SP\"}"; expect "paketli randevu" 201
B4=$(j .id)
req GET "/student-packages/$SP" "$OGR"; [ "$(j .kalanDers)" = "$((TOP-1))" ] && ok "kalanDers $TOP -> $((TOP-1))" || bad kalanDers $((TOP-1)) "$(j .kalanDers)"
req PATCH "/bookings/$B4/status" "$OGR" '{"durum":"cancelled"}'; expect "paketli randevu iptal" 200
req GET "/student-packages/$SP" "$OGR"; [ "$(j .kalanDers)" = "$TOP" ] && ok "iptalde hak iade: $TOP" || bad kalanDers $TOP "$(j .kalanDers)"
req GET /payments "$VELI"; expect "veli ödemelerini görür" 200
req PATCH "/payments/$PAY/refund" "$OGR"; expect "öğrenci iade yapamaz 403" 403
req PATCH "/payments/$PAY/refund" "$ADMIN"; expect "Admin iade eder" 200

echo "== Veli bağlama =="
req POST /auth/register "" "{\"ad\":\"Veli Yeni\",\"email\":\"veli$SUF@test.com\",\"sifre\":\"123456\",\"role\":\"Veli\"}"; VT=$(j .accessToken)
req POST /student-profiles/link-child "$VT" '{"veliKodu":"YANLIS"}'; expect "yanlış veli kodu 404" 404
req GET /student-profiles/me "$(login yeni$SUF@test.com 123456)"; KOD=$(j .veliKodu)
req POST /student-profiles/link-child "$VT" "{\"veliKodu\":\"$KOD\"}"; expect "veli kodu ile bağlama" 201
req POST /student-profiles/link-child "$VT" "{\"veliKodu\":\"$KOD\"}"; expect "aynı öğrenci tekrar bağlanamaz 409" 409
req GET /student-profiles/children "$VT"; expect "çocuklarım" 200

echo "== Push / storage =="
req POST /push-tokens "$OGR" '{"token":"ExponentPushToken[abc123]","platform":"android"}'; expect "push token kaydı" 201
req POST /push-tokens "$OGR" '{"token":"ExponentPushToken[abc123]","platform":"android"}'; expect "aynı token upsert" 201
req GET /storage/status "$OGR"; expect "storage status" 200
req POST /storage/presign-upload "$OGR" '{"contentType":"image/png"}'; expect "storage kapalıyken 503" 503
[ "$(j .code)" = "STORAGE_DISABLED" ] && ok "kod STORAGE_DISABLED" || bad kod STORAGE_DISABLED "$BODY"

echo "== Soft / hard delete (subjects) =="
req POST /subjects "$ADMIN" "{\"ad\":\"Test Dersi $SUF\"}"; expect "ders oluştur" 201; SUB=$(j .id)
req DELETE "/subjects/$SUB" "$EGT"; expect "eğitmen silemez 403" 403
req DELETE "/subjects/$SUB" "$ADMIN"; expect "soft delete" 200
req GET /subjects "$ADMIN"; echo "$BODY" | jq -e "map(select(.id==\"$SUB\"))|length==0" >/dev/null && ok "listede görünmez" || bad "listede görünmez" 0 "var"
req GET /subjects/deleted "$ADMIN"; echo "$BODY" | jq -e "map(select(.id==\"$SUB\"))|length==1" >/dev/null && ok "deleted listesinde görünür" || bad "deleted listesi" 1 "yok"
req PATCH "/subjects/$SUB/restore" "$ADMIN"; expect "restore" 200
req DELETE "/subjects/$SUB" "$ADMIN"; expect "tekrar soft delete" 200
req DELETE "/subjects/$SUB/hard" "$ADMIN"; expect "hard delete" 200
req GET "/subjects/$SUB" "$ADMIN"; expect "hard delete sonrası 404" 404

echo "== Users admin =="
req GET /users/deleted "$ADMIN"; expect "silinen kullanıcılar" 200
req GET /users "$ADMIN"; UID_NEW=$(echo "$BODY" | jq -r ".[]|select(.email==\"yeni$SUF@test.com\")|.id")
req PATCH "/users/$UID_NEW/role" "$ADMIN" '{"role":"Eğitmen"}'; expect "rol değiştir" 200
req DELETE "/users/$UID_NEW" "$ADMIN"; expect "kullanıcı soft delete" 200
req POST /auth/login "" "{\"email\":\"yeni$SUF@test.com\",\"sifre\":\"123456\"}"; expect "silinen kullanıcı giriş yapamaz 401" 401
req PATCH "/users/$UID_NEW/restore" "$ADMIN"; expect "kullanıcı restore" 200
req DELETE "/users/$UID_NEW/hard" "$ADMIN"; expect "kullanıcı hard delete" 200
ADMINID=$(curl -s $BASE/auth/me -H "Authorization: Bearer $ADMIN" | jq -r .id)
req DELETE "/users/$ADMINID" "$ADMIN"; expect "kendini silemez 400" 400

echo "== Doğrulama / eğitmen güncelle =="
req PATCH /tutor-profiles/me "$EGT" '{"saatlikUcret":"abc"}'; expect "geçersiz alan 400" 400
req PATCH /tutor-profiles/me "$EGT" '{"bio":"Güncel bio","hack":1}'; expect "bilinmeyen alan atılır (whitelist)" 200

echo
echo "SONUÇ: $PASS başarılı, $FAIL hatalı"
[ "$FAIL" = "0" ]
