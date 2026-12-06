# Öğrenci / Özel Ders (Tutoring) Platformu

Öğrencileri eğitmenlerle buluşturan, **randevu tabanlı** özel ders platformu: eğitmen müsaitliği, randevu, ders paketi (kalan ders hakkı), ödeme (simülasyon) ve ders sonrası yorum.

Üç parça vardır:

| Klasör | Ne | Teknoloji |
|---|---|---|
| `backend/` | REST API | NestJS 12, Prisma 7.10, PostgreSQL, JWT, Swagger |
| `mobile/` | Öğrenci / Eğitmen / Veli uygulaması | Expo (SDK 58) + expo-router + TypeScript, axios, React Query |
| `admin-web/` | Admin paneli | Next.js 16 + Tailwind 4, cookie oturumu |
| `docs/` | ERD (DBML), adım adım anlatım, wireframe, deploy ve EAS rehberleri | |
| `deploy/`, `.github/` | Nginx ters vekil ayarı, GitHub Actions CI | |

> Adım adım, sade anlatım için: [`docs/ADIM_ADIM_ANLATIM.md`](docs/ADIM_ADIM_ANLATIM.md) · Veritabanı şeması: [`docs/ERD.dbml`](docs/ERD.dbml) · Ekran taslakları: [`docs/WIREFRAME.md`](docs/WIREFRAME.md) · Yayına alma: [`docs/DEPLOY_REHBERI.md`](docs/DEPLOY_REHBERI.md) · Mobil mağaza derlemesi: [`docs/EAS_BUILD_ADIM_ADIM.md`](docs/EAS_BUILD_ADIM_ADIM.md)

---

## Roller

| Rol | Ne yapar |
|---|---|
| **Öğrenci** | Eğitmen arar, müsait saatten randevu alır, paket satın alıp öder, tamamlanan derse yorum yazar |
| **Eğitmen** | Profilini ve müsaitliğini yönetir, gelen randevuyu onaylar / iptal eder / tamamlar. Admin onayından sonra öğrencilere görünür |
| **Veli** | Çocuğunu **veli kodu** ile hesabına bağlar; çocuğunun randevularını görür/iptal eder, paket ödemesi yapar |
| **Admin** | Tüm kayıtları yönetir: kullanıcılar ve roller, eğitmen onayı, randevular, silinenleri geri alma / kalıcı silme, istatistik |

### Rol matrisi (özet)

`✔` = izinli, `kendi` = sadece kendi kaydı, `çocuk` = bağlı çocuğunun kaydı

| İşlem | Öğrenci | Eğitmen | Veli | Admin |
|---|:-:|:-:|:-:|:-:|
| Kayıt / giriş / refresh / çıkış | ✔ | ✔ | ✔ | giriş |
| Kullanıcı listesi, rol değiştirme, silme | – | – | – | ✔ |
| Ders (Subject) listele | ✔ | ✔ | ✔ | ✔ |
| Ders ekle / düzenle / sil | – | – | – | ✔ |
| Eğitmen ara (sadece **onaylı** görünür) | ✔ | ✔ | ✔ | ✔ (hepsi) |
| Eğitmen profilini düzenle | – | kendi | – | ✔ |
| Eğitmeni onayla / onayı kaldır | – | – | – | ✔ |
| Müsaitlik ekle / düzenle / sil | – | kendi | – | ✔ |
| Müsaitlik gör (eğitmen bazında) | ✔ | ✔ | ✔ | ✔ |
| Öğrenci profili düzenle | kendi | – | – | ✔ |
| Çocuğu veli koduyla bağla / bağı kaldır | – | – | ✔ | bağ kaldır |
| Randevu al | kendi | – | çocuk | ✔ |
| Randevu gör | kendi | kendi | çocuk | hepsi |
| Randevu onayla / tamamla | – | kendi | – | ✔ |
| Randevu iptal | kendi | kendi | çocuk | ✔ |
| Paket kataloğu gör | ✔ | ✔ | ✔ | ✔ |
| Paket ekle / düzenle / sil | – | – | – | ✔ |
| Paket satın al, ödeme yap | kendi | – | çocuk | ✔ |
| Ödeme gör | kendi | – | kendi + çocuk | hepsi |
| Ödeme iade | – | – | – | ✔ |
| Yorum yaz (sadece tamamlanmış randevu) | kendi | – | çocuk | – |
| Yorum sil (soft) | kendi yorumu | – | kendi yorumu | ✔ |
| Silinenleri listele / geri al / **kalıcı sil** | – | – | – | ✔ |
| Push token kaydet, depolama (presign) | ✔ | ✔ | ✔ | ✔ |
| İstatistik (`/stats`) | – | – | – | ✔ |

### Soft delete / hard delete kuralı (her modülde aynı)

- `DELETE /x/:id` → **soft delete**: kayıt silinmez, `deletedAt` dolar; listelerde görünmez.
- `GET /x/deleted` → silinenler (Admin). Bu rota `:id` rotasından **önce** tanımlıdır.
- `PATCH /x/:id/restore` → geri alır (Admin).
- `DELETE /x/:id/hard` → **kalıcı** siler (sadece Admin). Bağlı kayıt varsa `409` döner.

---

## Hızlı kurulum

Gereksinimler: **Node.js 24** (Nest 12 için; Node 22'de `npm test` de çalışacak şekilde ayarlandı), PostgreSQL 16, npm.

### 1) Backend

```bash
cd backend
cp .env.example .env           # DATABASE_URL, JWT sırları, PORT ... düzenleyin (.env commit edilmez)
npm ci
npx prisma generate            # Prisma client -> src/generated/prisma
npx prisma migrate deploy      # tabloları oluşturur (4 migration)
npm run seed                   # 4 rol + örnek veri
npm run build
npm run start:prod             # PORT yoksa 3000
```

- Swagger: `http://localhost:<PORT>/api`
- Prisma komutları **backend klasöründen** çalıştırılır (`prisma7.config.ts` otomatik okunur; `DATABASE_URL` oradan gelir).
- Seed hesapları (hepsinin şifresi `Test1234!`): `admin@`, `ogrenci@`, `ogrenci2@`, `egitmen@`, `egitmen2@`, `egitmen3@` (onay bekliyor), `veli@` → `...@tutoring.test`
- Geliştirmede: `npm run start:dev`

### 2) Admin web (port 3200)

```bash
cd admin-web
cp .env.example .env.local     # API_URL=http://localhost:3000 (backend adresiniz)
npm ci
npm run dev                    # http://localhost:3200   (üretim: npm run build && npm start)
```
Giriş: `admin@tutoring.test` / `Test1234!` (sadece Admin rolü girebilir).

### 3) Mobil (Expo)

```bash
cd mobile
cp .env.example .env           # EXPO_PUBLIC_API_URL=http://<bilgisayarınızın IP'si>:3000
npm ci
npx expo start                 # QR ile telefonda (Expo Go / development build) açın
```
Android emülatörde bilgisayara `http://10.0.2.2:3000` ile erişilir.

### Docker ile

```bash
docker compose up --build      # db + backend (migration otomatik) + admin-web
docker compose run --rm backend npm run seed   # örnek veri
```
API `:3000`, Admin web `:3200`. Sırlar için kökteki `.env.example`'a bakın.

---

## Ortam değişkenleri

**backend/.env** (`backend/.env.example`)

| Değişken | Anlamı |
|---|---|
| `DATABASE_URL` | PostgreSQL bağlantısı |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Access (15 dk) ve refresh (7 gün) token imza anahtarları |
| `PORT` | Sunucu portu (yoksa 3000). Yerel testlerde 3002 kullanıldı |
| `CORS_ORIGIN` | İzinli web adresleri (virgülle) |
| `THROTTLE_LIMIT`, `AUTH_THROTTLE_LIMIT` | İstek sınırı / dakika / IP (genel 120, giriş-kayıt 10) |
| `S3_*` | **Opsiyonel** S3 uyumlu depolama. Boşsa devre dışıdır, uygulama yine çalışır |
| `TRUST_PROXY` | Nginx/Render gibi bir vekilin arkasındaysanız `1`; gerçek IP `X-Forwarded-For`'dan okunur (hız sınırı için şart). Vekil yoksa açmayın |
| `SENTRY_DSN` | **Opsiyonel** hata izleme. Boşsa Sentry tamamen kapalıdır |

**admin-web** (`.env.local`): `API_URL` (backend adresi), `COOKIE_SECURE` (https'te `true`), `SENTRY_DSN` ve `NEXT_PUBLIC_SENTRY_DSN` (opsiyonel).
**mobile** (`.env`): `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SENTRY_DSN` (opsiyonel; derlemede uygulamaya gömülür, sır koymayın).

---

## Mimari

```
Controller  →  Service  →  Repository (Prisma)  →  PostgreSQL
   │              │              │
   DTO + guard    iş kuralları   sadece veri erişimi
```

- **Package by Feature:** her özellik kendi klasöründe (`bookings/`, `packages/`, `payments/` …) controller + service + repository + dto içerir.
- **Guard'lar:** `JwtAuthGuard` (token doğrular) + `RolesGuard` + `@Roles('Admin')`.
- **Global:** `{ error, code }` biçiminde hata filtresi, `ValidationPipe({ whitelist })`, CORS, hız sınırı (throttler), Swagger.
- **Güvenlik:** şifre bcrypt; refresh token **rotation** (her yenilemede eskisi geçersiz, eski token tekrar kullanılırsa oturum kapanır); sunucuda sadece refresh token'ın SHA-256 özeti tutulur.
- **Randevu kuralları:** müsaitlik aralığı içinde olmalı · eğitmenin başka randevusuyla çakışamaz · öğrencinin başka randevusuyla çakışamaz · onaylı eğitmen · süre 30-180 dk · gelecekte olmalı. Çakışma kontrolü, işlem içinde eğitmen satırı kilitlenerek (Prisma ile satır güncelleme) tekrar yapılır; iki istek aynı saati alamaz.
- **Durum akışı:** `pending → confirmed → completed`, `pending/confirmed → cancelled`.
- **Paket:** satın alınca `aktif=false` (ödeme bekliyor); ödeme başarılıysa `aktif=true`. Her paketli randevuda `kalanDers` atomik olarak 1 azalır, iptalde iade edilir.
- **Ödeme:** **simülasyon**; gerçek ödeme sağlayıcı yoktur. `0000` ile biten kart reddedilir (`402 PAYMENT_FAILED`).

### Hata biçimi

```json
{ "error": "Bu saat aralığı dolu.", "code": "BOOKING_OVERLAP" }
```
Sık kodlar: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `AVAILABILITY_OVERLAP`, `OUTSIDE_AVAILABILITY`, `BOOKING_OVERLAP`, `NO_PACKAGE_LESSONS`, `INVALID_TRANSITION`, `BOOKING_NOT_COMPLETED`, `REVIEW_EXISTS`, `PAYMENT_FAILED`, `STORAGE_DISABLED`, `TOO_MANY_REQUESTS`.

---

## API listesi

Tüm uçlar (Swagger'daki tamamı: `/api`). Ayrıntılı rol kuralları yukarıdaki matriste.

| Grup | Uçlar |
|---|---|
| **Sağlık** | `GET /` |
| **Auth** | `POST /auth/register` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` · `GET /auth/me` · `GET /auth/admin-test` |
| **Users (Admin)** | `GET /users?role=&q=` · `GET /users/deleted` · `GET /users/:id` · `PATCH /users/:id/role` · `PATCH /users/:id/restore` · `DELETE /users/:id` · `DELETE /users/:id/hard` |
| **Subjects** | `POST /subjects` · `GET /subjects` · `GET /subjects/deleted` · `GET /subjects/:id` · `PATCH /subjects/:id` · `PATCH /subjects/:id/restore` · `DELETE /subjects/:id` · `DELETE /subjects/:id/hard` |
| **Tutor profiles** | `GET /tutor-profiles?q=&subjectId=&maxUcret=&onayli=` · `GET /tutor-profiles/me` · `GET /tutor-profiles/deleted` · `GET /tutor-profiles/:id` · `PATCH /tutor-profiles/me` · `PATCH /tutor-profiles/:id` · `PATCH /tutor-profiles/:id/approve` · `PATCH /tutor-profiles/:id/restore` · `DELETE /tutor-profiles/:id` · `DELETE /tutor-profiles/:id/hard` |
| **Student profiles** | `GET /student-profiles` · `GET /student-profiles/me` · `GET /student-profiles/children` · `GET /student-profiles/deleted` · `POST /student-profiles/link-child` · `PATCH /student-profiles/me` · `GET /student-profiles/:id` · `PATCH /student-profiles/:id` · `PATCH /student-profiles/:id/unlink` · `PATCH /student-profiles/:id/restore` · `DELETE /student-profiles/:id` · `DELETE /student-profiles/:id/hard` |
| **Availabilities** | `POST /availabilities` · `GET /availabilities?tutorId=&from=&to=` · `GET /availabilities/mine` · `GET /availabilities/deleted` · `GET /availabilities/:id` · `PATCH /availabilities/:id` · `PATCH /availabilities/:id/restore` · `DELETE /availabilities/:id` · `DELETE /availabilities/:id/hard` |
| **Bookings** | `POST /bookings` · `GET /bookings?durum=&tutorId=&studentId=&from=&to=` · `GET /bookings/deleted` · `GET /bookings/:id` · `PATCH /bookings/:id/status` · `PATCH /bookings/:id/restore` · `DELETE /bookings/:id` · `DELETE /bookings/:id/hard` |
| **Packages** | `POST /packages` · `GET /packages` · `GET /packages/deleted` · `GET /packages/:id` · `POST /packages/:id/purchase` · `PATCH /packages/:id` · `PATCH /packages/:id/restore` · `DELETE /packages/:id` · `DELETE /packages/:id/hard` |
| **Student packages** | `GET /student-packages?studentId=` · `GET /student-packages/:id` |
| **Payments (simülasyon)** | `POST /payments` · `GET /payments` · `GET /payments/:id` · `PATCH /payments/:id/refund` |
| **Reviews** | `POST /reviews` · `GET /reviews?tutorId=` · `GET /reviews/mine` · `GET /reviews/deleted` · `GET /reviews/:id` · `PATCH /reviews/:id` · `PATCH /reviews/:id/restore` · `DELETE /reviews/:id` · `DELETE /reviews/:id/hard` |
| **Storage (opsiyonel)** | `GET /storage/status` · `POST /storage/presign-upload` · `GET /storage/presign-download?key=` |
| **Push token (iskelet)** | `POST /push-tokens` · `GET /push-tokens/mine` · `DELETE /push-tokens` |
| **Stats (Admin)** | `GET /stats` |

---

## Test

```bash
cd backend
npm test            # birim testleri (85 test, 11 dosya): auth, booking çakışma/durum, paket kalanDers, ödeme, filtre, guard, storage
npm run test:e2e    # gerçek veritabanıyla e2e duman testi (10 test). DATABASE_URL gerekir
npm run build
bash scripts/smoke.sh   # çalışan sunucuya karşı curl akışı (86 kontrol). jq gerekir
```
Smoke testi için sunucuyu `AUTH_THROTTLE_LIMIT=1000` ile başlatın (giriş hız sınırına takılmamak için).

### Neler test edildi, neler edilemedi (dürüst özet)

| Alan | Durum |
|---|---|
| Backend birim testleri, e2e, build, curl akışı (3002 portunda gerçek PostgreSQL) | ✅ çalıştırıldı ve geçti |
| Admin web | ✅ `npm run lint` ve `npm run build` geçti; üretim sunucusunda giriş, proxy, token yenileme ve Admin dışı rolün reddi `curl` ile denendi; **Playwright E2E 12/12 geçti** (gerçek Chrome, 3200'de). Ekranlar gözle (görsel olarak) incelenmedi, sadece otomatik testlerle denendi |
| Çapraz platform (web ↔ mobil uçları) | ✅ `backend/scripts/cross-platform.sh` 40/40 geçti (API katmanı). Mobil **ekran** cihazda denenmedi |
| Nginx | ✅ `nginx -t` + yerel nginx ile iki alan adı (admin/api) vekilleme denendi. ⚠️ Gerçek alan adı/SSL ile denenmedi |
| CI (GitHub Actions) | ⚠️ YAML doğrulandı, `npm ci --dry-run` ile kilit dosyaları uyumlu; GitHub üzerinde **çalıştırılmadı** |
| Sentry | ⚠️ Kapalı (DSN'siz) ve sahte DSN'li açılış denendi (backend, admin web); gerçek hesapla olay gönderilmedi |
| Mobil | ⚠️ `npx tsc --noEmit` temiz, `npx expo export` (android + ios + web paketleri) başarılı. **Gerçek cihazda / emülatörde ÇALIŞTIRILMADI**; kamera, konum, biyometrik, push ve SecureStore davranışı cihazda doğrulanmadı. Sentry eklendikten sonra `tsc` ve `expo export` (android) yeniden denendi, geçti. Maestro akışları (`.maestro/`) ve EAS derlemesi **çalıştırılamadı** |
| Docker | ⚠️ `Dockerfile`'lar ve `docker-compose.yml` yazıldı ama bu ortamda Docker daemon olmadığından **imajlar build edilmedi, compose çalıştırılmadı** |
| S3 depolama | ⚠️ Gerçek bucket ile denenmedi; sadece "kapalıyken 503" ve presigned URL üretimi birim testle doğrulandı |
| Push bildirimi | ⚠️ Sadece token kaydı (iskelet). Gerçek bildirim gönderimi yok |
| Prisma migration | ⚠️ Bu ortamda Prisma motor indirmesi engelliydi; migration SQL'leri `schema.prisma`'ya bakılarak elle yazıldı, veritabanına uygulanıp ayrıca sorgularla doğrulandı. Kendi makinenizde `npx prisma migrate dev` çalıştırıp "drift yok" görmeniz önerilir |

---

## E2E ve çapraz platform testleri

### Playwright (Admin web, `admin-web/e2e/`)

E2E = "uçtan uca": gerçek bir Chrome açılır, sanki bir insan gibi sayfada yazılır ve tıklanır.

**Senaryolar (12 test):**
1. Admin girişi → İstatistikler paneli, çıkış; yanlış şifre; girişsiz kullanıcının her sayfadan `/login`'e yönlenmesi
2. **Admin dışı rolün reddi:** Öğrenci ve Eğitmen doğru şifreyle bile "Bu panel sadece Admin rolü içindir." alır, oturum çerezi verilmez
3. **Eğitmen onayı:** yeni kayıtlı eğitmen "Onay bekliyor" → Onayla → öğrenci token'ıyla (mobilin kullandığı uçtan) **görünür** → Onayı kaldır → görünmez
4. **Randevu:** Bekliyor → Onayla → Tamamla (öğrenci ve eğitmen token'ıyla durum her adımda kontrol edilir; tamamlanınca öğrenci yorum yazabilir); ayrıca İptal + durum filtresi
5. **Soft delete:** randevu sil → Silinenler → geri al → tekrar sil → **kalıcı sil**; kullanıcı sil (giriş yapamaz) → geri al (girebilir)

Her test kendi benzersiz adlı kullanıcısını/randevusunu üretir ve sonunda siler; seed verisi bozulmaz, tekrar çalıştırmak güvenlidir.

**Çalıştırma** (PostgreSQL açık ve `npm run seed` yapılmış olmalı):

```bash
# 1) Backend (3002). Çok giriş yapılacağı için hız sınırını gevşetiyoruz (sadece test için)
cd backend && npm run build
PORT=3002 AUTH_THROTTLE_LIMIT=1000 THROTTLE_LIMIT=10000 node dist/main

# 2) Admin web (3200), backend'e 3002'den bağlanır
cd admin-web && npm run build
API_URL=http://localhost:3002 npx next start -p 3200

# 3) Testler
cd admin-web
npm ci                         # ilk seferde (Playwright da kurulur)
npm run test:e2e
```

- **`npx playwright install` gerekmez.** Testler bilgisayarınızdaki Google Chrome'u kullanır. Chrome başka yerdeyse
  `CHROME_PATH` verin: `CHROME_PATH="/usr/bin/google-chrome" npm run test:e2e`
  (Windows: `set CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe`).
- Root kullanıcı / konteynerde Chrome sandbox hatası verirse `E2E_NO_SANDBOX=1` ekleyin.
- Başka adreslerde çalışıyorsa: `E2E_BASE_URL=http://localhost:3200`, `E2E_API_URL=http://localhost:3002`.
- Hata olursa ekran görüntüsü ve iz (trace) `admin-web/test-results/` içine yazılır (git'e girmez).

### Çapraz platform testi (web'de yapılan değişiklik mobilde görünüyor mu?)

Hocanın yol haritası: *"Web'de yapılan bir değişikliğin mobilde anında yansıdığının doğrulanması."*
`backend/scripts/cross-platform.sh`, **Admin web'in kullandığı uçlarla** (Admin token'ı) bir değişiklik yapar ve **hemen ardından**
(bekleme yok) **mobilin kullandığı uçtan** (öğrenci / eğitmen token'ı) okur; tersini de dener:

| Web (Admin) | Mobil (Öğrenci / Eğitmen) |
|---|---|
| Eğitmeni **onayla** / onayı kaldır | Öğrencinin "Eğitmen ara" listesinde belirir / kaybolur; onaysızken randevu 409 |
| Randevuyu **onayla** / **tamamla** | Öğrenci ve eğitmen "Randevularım"da yeni durumu görür; tamamlanınca yorum yazılabilir |
| Randevuyu **sil** (soft) / **geri al** | Öğrencinin listesinden kaybolur / geri gelir |
| ← (ters yön) Eğitmen mobilde onaylar, öğrenci iptal eder | Admin "Randevular" filtrelerinde hemen görür |

```bash
cd backend
BASE=http://localhost:3002 bash scripts/cross-platform.sh     # curl + jq gerekir; 40 kontrol
```
Kendi geçici eğitmen/öğrencisini üretir ve siler. Playwright testleri de aynı kontrolleri **gerçek tarayıcıda** yapar (3. ve 4. senaryo).

> **Dürüst not:** Bu testler API katmanını ve Admin ekranını doğrular. Mobil **ekranın** kendisi cihazda denenmedi: React Query önbelleği
> 30 sn "taze" saydığı için ekran, yeniden açılınca / çekip yenileyince (pull-to-refresh) güncellenir; "anında" ifadesi API için geçerlidir.

### Maestro (mobil E2E akışları, `mobile/.maestro/`)

| Dosya | Akış |
|---|---|
| `login.yaml` | Yanlış şifre → hata; doğru şifre → öğrenci sekmeleri |
| `randevu-al.yaml` | Öğrenci: eğitmen ara → eğitmen detayı → müsait saat → randevu al → Randevularım |
| `egitmen-musaitlik.yaml` | Eğitmen: müsaitlik ekle → listede gör → çakışma hatası → sil |

```bash
# Maestro CLI kurulu, emülatör/cihazda uygulama (development build) açık ve backend çalışıyor olmalı
maestro test mobile/.maestro/            # hepsi
maestro test mobile/.maestro/login.yaml  # tek akış
```
> **DÜRÜST NOT: Maestro bu ortamda ÇALIŞTIRILAMADI** (Maestro CLI, Android emülatör / iOS simülatör ve cihaz yok). Dosyalar yazıldı ve
> YAML olarak ayrıştırıldı; seçiciler (ekrandaki metinler) kaynak koddan okunarak yazıldı, **cihazda denenmedi**. İlk çalıştırmada küçük ayar gerekebilir.

---

## CI (GitHub Actions)

`.github/workflows/ci.yml` her push / pull request'te şunları çalıştırır:

| İş | Ne yapar |
| --- | --- |
| `backend` | PostgreSQL servisi kurar → `prisma generate` + `migrate deploy` → `build` → `lint` → `npm test` → `npm run test:e2e` |
| `admin-web` | `lint` + `build` |
| `mobile` | `npm run typecheck` (`tsc --noEmit`); cihaz gerektiren test CI'da yok |
| `playwright` (ayrı, opsiyonel) | Backend + admin web'i ayağa kaldırır, çapraz platform betiğini ve `npm run test:e2e`'yi çalıştırır. Yalnızca push'ta / elle başlatınca çalışır; `continue-on-error` olduğundan kırmızı olsa bile diğer işleri bozmaz |

**Dürüst not:** Bu iş akışı GitHub'a push edildiğinde çalışır; yazıldığı ortamda GitHub Actions çalıştırılamadığı için akış **henüz GitHub üzerinde denenmedi**.
YAML söz dizimi doğrulandı, `package-lock.json` dosyalarının `npm ci` ile uyumlu olduğu (`npm ci --dry-run`) ve komutların yerelde çalıştığı denendi.

## Nginx ve üretim örneği

- `deploy/nginx/default.conf`: Nginx ters vekil. **İki alan adı:** `admin.ORNEK-ALAN-ADI.com` → admin web (3200), `api.ORNEK-ALAN-ADI.com` → backend (mobil uygulamanın adresi).
  Yorum satırında **Let's Encrypt / SSL** örneği vardır.
- `docker-compose.prod.yml`: üretim örneği. Dışarıya **sadece nginx** (80/443) açılır; postgres, backend ve admin web iç ağda kalır. `TRUST_PROXY=1` ayarlıdır.

```bash
POSTGRES_PASSWORD=... JWT_SECRET=... JWT_REFRESH_SECRET=... ADMIN_URL=http://localhost \
  docker compose -f docker-compose.prod.yml up --build -d
```

> **`TRUST_PROXY=1` neden şart?** Nginx arkasında backend herkesi nginx'in IP'si sanar; hız sınırı tüm kullanıcıları tek kişi sayıp herkesi
> engelleyebilir. Nginx dışında bir vekil yoksa **açmayın** (başlık sahte yazılabilir).
> **Not:** Admin web'in `/api/...` yolları Next.js'in kendi uçlarıdır (giriş, proxy); bu yüzden admin adresindeki `/api` backend'e DEĞİL admin web'e gider. Backend'e mobilin kullandığı `api.` adresinden erişilir.

**Doğrulama:** `nginx -t` ile söz dizimi denendi ve yerel nginx ile admin tarafında `/login`, `/api/auth/login` ve api tarafında `/`, `/auth/login`, `/api` (Swagger)
istekleri gerçekten vekillendi. Docker olmadığı için `docker-compose.prod.yml` **çalıştırılamadı** (YAML olarak parse edildi); SSL bloğu gerçek alan adıyla denenmedi.

## Sentry (hata izleme) - isteğe bağlı

Sentry, uygulamada beklenmeyen bir hata olunca bunu bir panelde toplayan hizmettir. **Varsayılan olarak tamamen KAPALIDIR**:
DSN verilmezse Sentry kodu yüklenmez, hiçbir veri gönderilmez. Üç parçada da aynı mantık:

| Parça | Paket | Değişken | Dosya |
|---|---|---|---|
| backend | `@sentry/node` | `SENTRY_DSN` | `backend/src/shared/sentry.ts` (sadece 5xx hatalar gönderilir) |
| admin web | `@sentry/nextjs` | `SENTRY_DSN` (sunucu), `NEXT_PUBLIC_SENTRY_DSN` (tarayıcı; build'den önce) | `admin-web/src/instrumentation*.ts` |
| mobil | `@sentry/react-native` | `EXPO_PUBLIC_SENTRY_DSN` (derlemede gömülür) | `mobile/src/lib/sentry.ts` |

**Açmak için:** [sentry.io](https://sentry.io)'da (ücretsiz plan var) her parça için proje açıp **DSN** adresini kopyalayın, yukarıdaki değişkene yazın ve yeniden başlatın/derleyin.

**Dürüst not:** Sentry'ye gerçek bir hesapla olay gönderilmedi. Denenenler: DSN'siz (kapalı) ve sahte DSN'li açılış (backend ve admin web sorunsuz açılıyor);
mobilde `tsc` temiz. Mobilde sahte DSN ile **cihazda** açılış denenmedi; kaynak haritası (sourcemap) yükleme kurulmadı.

## Mobil dağıtım hazırlığı (EAS Build)

`mobile/eas.json` (3 profil: `development`, `preview` → `.apk`, `production` → Android **`.aab`**) ve `app.json` alanları (`buildNumber`, `versionCode`, izin metinleri) hazırlandı.
Hesap açma, `eas login`, `eas build`, TestFlight ve Play Console notları: [`docs/EAS_BUILD_ADIM_ADIM.md`](docs/EAS_BUILD_ADIM_ADIM.md).
**Dürüst not:** EAS hesabı olmadığı için hiçbir derleme **çalıştırılmadı**; `eas.json` ve `app.json` yalnızca JSON olarak doğrulandı. `com.example.tutoring` paket kimliğini yayından önce değiştirmelisiniz.

---

## Hocanın 7 başlığı ile eşleme

| # | Başlık | Bu projede | Nerede? |
| --- | --- | --- | --- |
| 1 | **Discovery** | Problem, kullanıcılar, **web vs mobil persona farkı** (Proje 1 = web, Proje 2 = mobil + admin web, şartname gereği), kritik özelliklerin fizibilitesi (push, konum, kamera, biyometrik) | `docs/ADIM_ADIM_ANLATIM.md` Bölüm 4, `docs/WIREFRAME.md` |
| 2 | **PRD** (+ wireframe) | Roller ve rol matrisi, özellik/kural listesi; **8 SVG wireframe** (5 mobil + 3 admin web) + kullanıcı akışı (mermaid). Figma yerine elle çizilmiş SVG | Bu README, `docs/WIREFRAME.md`, `docs/wireframes/` |
| 3 | **DB / Mimari** (+ S3) | PostgreSQL + Prisma 7, ERD, indeksler, katmanlı mimari; **S3 uyumlu depolama (presigned URL, opsiyonel)** | `docs/ERD.dbml`, `backend/prisma/`, `backend/src/storage/` |
| 4 | **Backend** | NestJS, JWT access/refresh (rotation), roller, throttler, CORS, Swagger, `{error, code}` hata biçimi, 84 birim + 10 e2e + curl testi; Sentry iskeleti | `backend/` |
| 5 | **Client** (web + mobil) | **Mobil:** Expo (SecureStore, kamera/galeri, konum, biyometrik, push iskeleti, offline önbellek). **Web:** Next.js admin paneli (Tailwind, httpOnly cookie). HeroUI **yapılmadı** (aşağıda) | `mobile/`, `admin-web/` |
| 6 | **Entegrasyon / E2E / çapraz platform** | **Playwright** (admin web, 12 senaryo), **çapraz platform betiği** (40 kontrol), **Maestro** akış dosyaları (çalıştırılamadı), rate limit + CORS | `admin-web/e2e/`, `backend/scripts/`, `mobile/.maestro/` |
| 7 | **Deploy** | Dockerfile'lar, compose, **Nginx + SSL örneği**, `docker-compose.prod.yml`, **GitHub Actions CI**, **Sentry** (3 parça), **EAS Build hazırlığı** (`eas.json`), **rehberler** (VPS/Render, yönetilen DB + yedek, Vercel CI/CD, `.env` listesi, duman testi) | `deploy/`, `.github/`, `mobile/eas.json`, `docs/DEPLOY_REHBERI.md`, `docs/EAS_BUILD_ADIM_ADIM.md` |

## Yapılmayanlar (dürüst liste)

| Konu | Durum | Neden |
| --- | --- | --- |
| Yönetilen veritabanı (Neon, Supabase, Render, Railway) | Yapılmadı (fiilen kurulmadı) | Hesap/ücret/dış hizmet gerektirir ve bu ortamda bağlanılamaz. Uygulama yalnızca `DATABASE_URL` ister. Kurulum ve `pg_dump` yedek adımları rehberde **yazıldı, uygulanmadı** |
| Vercel CI/CD (admin web) | Yapılmadı (hesap açılmadı) | Vercel hesabı gerekir. Adımlar `docs/DEPLOY_REHBERI.md` Bölüm C'de; denenebilen kısım olarak GitHub Actions CI ve Docker/Nginx örneği hazırlandı |
| EAS Build / TestFlight / Play Console | Yapılmadı (hesap yok) | Expo, Apple Developer ve Google Play hesapları gerekir. `eas.json` ve adım adım rehber hazır; hiçbir derleme alınmadı |
| Gerçek yayın (canlı sunucu, alan adı, SSL) | Yapılmadı | Kiralık sunucu, alan adı ve hesap gerekir. Nginx ayarı `nginx -t` ve yerel vekille denendi, canlıda denenmedi |
| Maestro akışlarının çalıştırılması | Yapılmadı | Emülatör/cihaz ve Maestro CLI yok; akış dosyaları yazıldı |
| HeroUI | Yapılmadı | Admin web Tailwind CSS 4 ve kendi küçük bileşenleriyle (`admin-web/src/components/ui.tsx`) yazıldı; ek kütüphane gerekmedi. Mobilde de kendi bileşenlerimiz var |
| Gerçek push bildirimi gönderimi, gerçek ödeme sağlayıcısı | Yapılmadı | Push yalnızca token kaydı iskeleti; ödeme simülasyon (kapsam dışı, bkz. "Bilinen sınırlar") |

---

## Bilinen sınırlar

- Her kullanıcının **tek** geçerli refresh token'ı vardır (başka cihazdan giriş eskisini düşürür).
- Access token 15 dk geçerlidir; kullanıcı silinse/rolü değişse bile bu süre dolana kadar eski token çalışır (refresh ise hemen engellenir).
- Tekrarlayan (haftalık) müsaitlik yoktur; müsaitlik tarih-saat aralığı olarak girilir.
- Ödeme simülasyondur; fatura/komisyon/eğitmene ödeme akışı yoktur.
- Mobilde Admin ekranı yoktur (web panel kullanılır). Expo Go'da (SDK 53+) uzaktan push çalışmaz; development build gerekir.

## Hocanın şartnamesine uyum notları (son düzeltmeler)

- **Ham SQL yok:** Migration dışında `$queryRaw` / `$executeRaw` kullanılmaz. Randevu çakışma kilidi (eğitmen satırı güncellenerek) ve paket ders düşürme/iadesi Prisma ile yapılır (`updateMany` ile atomik azaltma).
- **Tablo / Kart (Dual View):** Admin web (`admin-web/src/components/ui/index.tsx` > `DataView`) ve mobil (`mobile/src/components/ui/index.tsx` > `DataView`) liste ekranlarında geniş ekranda tablo, dar ekranda kart; **Tablo / Kart** düğmesiyle elle değiştirilir. E2E: `admin-web/e2e/gorunum.spec.ts`.
- **Frontend "Package by Feature":** `admin-web/src/features/<modül>/{components,hooks,services,types}` ve `mobile/src/features/<modül>/screens`. Route dosyaları (`app/...`) sadece yönlendirme yapar.
