#!/usr/bin/env bash
# ÇAPRAZ PLATFORM TESTİ: "Admin web'de yapılan değişiklik, mobilde anında görünüyor mu?" (ve tersi)
#
# Nasıl çalışır? Admin web ile mobil uygulama AYNI backend'e bağlanır; fark sadece kimin token'ı olduğudur.
#   - "WEB"   = admin web'in çağırdığı uçlar (Admin token'ı): eğitmen onayı, randevu durumu, silme/geri alma.
#   - "MOBİL" = mobilin çağırdığı uçlar (öğrenci / eğitmen token'ı): eğitmen ara, randevu al, randevularım...
# Bir tarafta değişiklik yapılır, HEMEN ardından (bekleme yok) diğer tarafın ucundan okunur.
#
# Kullanım:  BASE=http://localhost:3002 bash scripts/cross-platform.sh
# Gerekli : sunucu çalışıyor, `npm run seed` yapılmış, curl + jq kurulu.
#           (Giriş hız sınırına takılmamak için sunucuyu AUTH_THROTTLE_LIMIT=1000 ile başlatın.)
# Kendi (benzersiz adlı) eğitmen ve öğrencisini üretir, sonunda siler; seed verisine dokunmaz.
#
# Dürüst not: Bu betik API katmanını doğrular. Mobil EKRANIN kendisi (React Query önbelleği 30 sn "taze" sayar;
# ekranı çekerek yenileyince / yeniden açınca güncellenir) gerçek cihazda denenmedi. Admin ekranı ise Playwright ile denendi.
BASE="${BASE:-http://localhost:3002}"
PASS=0; FAIL=0
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
ok()  { PASS=$((PASS+1)); echo "  ok   - $1"; }
bad() { FAIL=$((FAIL+1)); echo "  FAIL - $1 (beklenen: $2, gelen: $3)"; }
# req METHOD PATH TOKEN [JSON]  -> BODY ve CODE değişkenlerini doldurur
req() {
  local m="$1" p="$2" t="$3" d="$4"
  local args=(-s -o "$TMP" -w '%{http_code}' -X "$m" "$BASE$p" -H 'Content-Type: application/json')
  [ -n "$t" ] && args+=(-H "Authorization: Bearer $t")
  [ -n "$d" ] && args+=(-d "$d")
  CODE=$(curl "${args[@]}"); BODY=$(cat "$TMP")
}
expect() { if [ "$CODE" = "$2" ]; then ok "$1"; else bad "$1" "$2" "$CODE: $BODY"; fi; }
j() { echo "$BODY" | jq -r "$1"; }
eq() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "$3" "$2"; fi; }
login() { req POST /auth/login "" "{\"email\":\"$1\",\"sifre\":\"Test1234!\"}"; j .accessToken; }
command -v jq >/dev/null || { echo "jq gerekli"; exit 2; }

SUF="$(date +%s)$RANDOM"
HOCA_AD="Capraz Hoca $SUF"
ADMIN=$(login admin@tutoring.test)          # WEB tarafı
[ -n "$ADMIN" ] && [ "$ADMIN" != "null" ] || { echo "Admin girişi başarısız: sunucu çalışıyor ve seed yapılmış mı? ($BASE)"; exit 2; }

echo "== Hazırlık: mobilin 'Kayıt ol' ekranıyla yeni eğitmen + yeni öğrenci =="
req POST /auth/register "" "{\"ad\":\"$HOCA_AD\",\"email\":\"hoca$SUF@test.com\",\"sifre\":\"Test1234!\",\"role\":\"Eğitmen\"}"; expect "eğitmen kaydı (mobil)" 201
HOCA=$(j .accessToken); HOCA_USER=$(j .user.id)
req POST /auth/register "" "{\"ad\":\"Capraz Ogrenci $SUF\",\"email\":\"ogr$SUF@test.com\",\"sifre\":\"Test1234!\",\"role\":\"Öğrenci\"}"; expect "öğrenci kaydı (mobil)" 201
OGR=$(j .accessToken); OGR_USER=$(j .user.id)
req POST /auth/register "" "{\"ad\":\"Capraz Ogrenci2 $SUF\",\"email\":\"ogr2$SUF@test.com\",\"sifre\":\"Test1234!\",\"role\":\"Öğrenci\"}"; OGR2=$(j .accessToken); OGR2_USER=$(j .user.id)
req GET /tutor-profiles/me "$HOCA"; expect "eğitmen kendi profilini görür (mobil)" 200
TUTOR=$(j .id)
OFFSET=$((40 + RANDOM % 2000)); GUN=$(date -u -d "+$OFFSET days" +%Y-%m-%d)
req POST /availabilities "$HOCA" "{\"baslangic\":\"${GUN}T09:00:00.000Z\",\"bitis\":\"${GUN}T13:00:00.000Z\"}"; expect "eğitmen müsaitlik ekler (mobil 'Müsaitlik')" 201
AV=$(j .id)

echo "== 1) EĞİTMEN ONAYI: Admin web onaylar -> mobilde öğrenci anında görür =="
req GET "/tutor-profiles?q=$(echo "$HOCA_AD" | sed 's/ /%20/g')" "$OGR"; expect "öğrenci 'Eğitmen ara' (mobil)" 200
eq "onaysız eğitmen öğrenciye GÖRÜNMEZ" "$(j length)" "0"
req POST /bookings "$OGR" "{\"tutorId\":\"$TUTOR\",\"baslangic\":\"${GUN}T10:00:00.000Z\",\"bitis\":\"${GUN}T11:00:00.000Z\"}"; expect "onaysız eğitmene randevu reddedilir" 409
req GET "/tutor-profiles?onayli=false" "$ADMIN"; expect "Admin 'Eğitmen Onayı' listesi (web)" 200
eq "Admin onay bekleyenlerde eğitmeni görür" "$(echo "$BODY" | jq --arg id "$TUTOR" '[.[]|select(.id==$id)]|length')" "1"
req PATCH "/tutor-profiles/$TUTOR/approve" "$ADMIN" '{"onayli":true}'; expect "Admin 'Onayla' (web)" 200
req GET "/tutor-profiles?q=$(echo "$HOCA_AD" | sed 's/ /%20/g')" "$OGR"
eq "onaydan HEMEN sonra öğrenci eğitmeni görür (mobil)" "$(j length)" "1"
req GET "/tutor-profiles/$TUTOR" "$OGR"; eq "eğitmen detayında onayli=true (mobil)" "$(j .onayli)" "true"
req GET "/availabilities?tutorId=$TUTOR" "$OGR"; eq "öğrenci müsait saatleri görür (mobil 'Müsait saatler')" "$(j length)" "1"

echo "== 2) RANDEVU: mobilde al -> web'de gör; web'de onayla/tamamla -> mobilde gör =="
req POST /bookings "$OGR" "{\"tutorId\":\"$TUTOR\",\"baslangic\":\"${GUN}T10:00:00.000Z\",\"bitis\":\"${GUN}T11:00:00.000Z\"}"; expect "öğrenci randevu alır (mobil 'Randevu al')" 201
B1=$(j .id); eq "ilk durum pending" "$(j .durum)" "pending"
req GET "/bookings?durum=pending" "$ADMIN"
eq "Admin 'Randevular' (web) yeni randevuyu HEMEN görür" "$(echo "$BODY" | jq --arg id "$B1" '[.[]|select(.id==$id)]|length')" "1"
req GET /bookings "$HOCA"
eq "eğitmen (mobil) randevuyu 'pending' görür" "$(echo "$BODY" | jq -r --arg id "$B1" '.[]|select(.id==$id)|.durum')" "pending"

req PATCH "/bookings/$B1/status" "$ADMIN" '{"durum":"confirmed"}'; expect "Admin 'Onayla' (web)" 200
req GET "/bookings/$B1" "$OGR"; eq "öğrenci (mobil) HEMEN 'confirmed' görür" "$(j .durum)" "confirmed"
req GET /bookings "$HOCA"; eq "eğitmen (mobil) HEMEN 'confirmed' görür" "$(echo "$BODY" | jq -r --arg id "$B1" '.[]|select(.id==$id)|.durum')" "confirmed"
req POST /reviews "$OGR" "{\"bookingId\":\"$B1\",\"puan\":5}"; expect "tamamlanmamış derse yorum henüz yazılamaz" 409
req PATCH "/bookings/$B1/status" "$ADMIN" '{"durum":"completed"}'; expect "Admin 'Tamamla' (web)" 200
req GET "/bookings/$B1" "$OGR"; eq "öğrenci (mobil) HEMEN 'completed' görür" "$(j .durum)" "completed"
req POST /reviews "$OGR" "{\"bookingId\":\"$B1\",\"puan\":5,\"yorum\":\"capraz test\"}"; expect "tamamlanınca öğrenci yorum yazabilir (mobil)" 201
req GET "/reviews?tutorId=$TUTOR" "$OGR2"; eq "yorum diğer kullanıcılara da görünür (mobil)" "$(j length)" "1"

echo "== 3) TERSİ: mobilde eğitmen onaylar/iptal eder -> Admin web anında görür =="
GUN2=$(date -u -d "+$((OFFSET+1)) days" +%Y-%m-%d)
req POST /availabilities "$HOCA" "{\"baslangic\":\"${GUN2}T09:00:00.000Z\",\"bitis\":\"${GUN2}T13:00:00.000Z\"}"; AV2=$(j .id)
req POST /bookings "$OGR2" "{\"tutorId\":\"$TUTOR\",\"baslangic\":\"${GUN2}T10:00:00.000Z\",\"bitis\":\"${GUN2}T11:00:00.000Z\"}"; expect "ikinci öğrenci randevu alır (mobil)" 201
B2=$(j .id)
req PATCH "/bookings/$B2/status" "$HOCA" '{"durum":"confirmed"}'; expect "eğitmen randevuyu onaylar (mobil)" 200
req GET "/bookings?durum=confirmed" "$ADMIN"
eq "Admin (web) 'Onaylandı' filtresinde HEMEN görür" "$(echo "$BODY" | jq --arg id "$B2" '[.[]|select(.id==$id)]|length')" "1"
req PATCH "/bookings/$B2/status" "$OGR2" '{"durum":"cancelled"}'; expect "öğrenci iptal eder (mobil)" 200
req GET "/bookings?durum=cancelled" "$ADMIN"
eq "Admin (web) 'İptal' filtresinde HEMEN görür" "$(echo "$BODY" | jq --arg id "$B2" '[.[]|select(.id==$id)]|length')" "1"
req POST /bookings "$OGR" "{\"tutorId\":\"$TUTOR\",\"baslangic\":\"${GUN2}T10:00:00.000Z\",\"bitis\":\"${GUN2}T11:00:00.000Z\"}"; expect "iptal edilen saat başkasına açılır (mobil)" 201
B3=$(j .id)

echo "== 4) SİLME / GERİ ALMA: Admin web'de sil -> mobilde kaybolur; geri al -> döner =="
req DELETE "/bookings/$B3" "$ADMIN"; expect "Admin randevuyu siler (web, soft delete)" 200
req GET /bookings "$OGR"
eq "öğrenci (mobil) listesinden HEMEN kayboldu" "$(echo "$BODY" | jq --arg id "$B3" '[.[]|select(.id==$id)]|length')" "0"
req GET /bookings/deleted "$ADMIN"
eq "Admin 'Silinenler' (web) listesinde görünür" "$(echo "$BODY" | jq --arg id "$B3" '[.[]|select(.id==$id)]|length')" "1"
req PATCH "/bookings/$B3/restore" "$ADMIN"; expect "Admin geri alır (web)" 200
req GET /bookings "$OGR"
eq "öğrenci (mobil) listesinde HEMEN geri geldi" "$(echo "$BODY" | jq --arg id "$B3" '[.[]|select(.id==$id)]|length')" "1"

echo "== 5) ONAYI KALDIR: Admin web'de kaldırır -> mobilde eğitmen kaybolur, randevu alınamaz =="
req PATCH "/tutor-profiles/$TUTOR/approve" "$ADMIN" '{"onayli":false}'; expect "Admin 'Onayı kaldır' (web)" 200
req GET "/tutor-profiles?q=$(echo "$HOCA_AD" | sed 's/ /%20/g')" "$OGR"
eq "öğrenci artık eğitmeni görmez (mobil)" "$(j length)" "0"
GUN3=$(date -u -d "+$((OFFSET+2)) days" +%Y-%m-%d)
req POST /availabilities "$HOCA" "{\"baslangic\":\"${GUN3}T09:00:00.000Z\",\"bitis\":\"${GUN3}T13:00:00.000Z\"}"; AV3=$(j .id)
req POST /bookings "$OGR2" "{\"tutorId\":\"$TUTOR\",\"baslangic\":\"${GUN3}T10:00:00.000Z\",\"bitis\":\"${GUN3}T11:00:00.000Z\"}"; expect "onayı kalkan eğitmene randevu alınamaz" 409

echo "== Temizlik (test verisi silinir; hata verirse önemsenmez) =="
for id in "$B1" "$B2" "$B3"; do
  req DELETE "/bookings/$id" "$ADMIN"; req DELETE "/bookings/$id/hard" "$ADMIN"
done
for id in "$AV" "$AV2" "$AV3"; do req DELETE "/availabilities/$id" "$ADMIN"; req DELETE "/availabilities/$id/hard" "$ADMIN"; done
for id in "$OGR_USER" "$OGR2_USER" "$HOCA_USER"; do req DELETE "/users/$id" "$ADMIN"; req DELETE "/users/$id/hard" "$ADMIN"; done
req GET "/users?q=$SUF" "$ADMIN"; eq "test kullanıcıları temizlendi" "$(j length)" "0"

echo; echo "Sonuç: $PASS geçti, $FAIL kaldı"
[ "$FAIL" = "0" ]
