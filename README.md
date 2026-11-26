# Öğrenci / Özel Ders (Tutoring) Platformu

Öğrencileri eğitmenlerle buluşturan, **randevu tabanlı** özel ders platformu: eğitmen müsaitliği, randevu, ders paketi (kalan ders hakkı), ödeme (simülasyon) ve ders sonrası yorum.

Üç parça vardır:

| Klasör | Ne | Teknoloji |
|---|---|---|
| `backend/` | REST API | NestJS 12, Prisma 7.10, PostgreSQL, JWT, Swagger |
| `mobile/` | Öğrenci / Eğitmen / Veli uygulaması | Expo (SDK 58) + expo-router + TypeScript, axios, React Query |
| `admin-web/` | Admin paneli | Next.js 16 + Tailwind 4, cookie oturumu |
| `docs/` | ERD (DBML) ve adım adım anlatım | |

> Adım adım, sade anlatım için: [`docs/ADIM_ADIM_ANLATIM.md`](docs/ADIM_ADIM_ANLATIM.md) · Veritabanı şeması: [`docs/ERD.dbml`](docs/ERD.dbml)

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
- **Randevu kuralları:** müsaitlik aralığı içinde olmalı · eğitmenin başka randevusuyla çakışamaz · öğrencinin başka randevusuyla çakışamaz · onaylı eğitmen · süre 30-180 dk · gelecekte olmalı. Çakışma kontrolü veritabanında eğitmen bazlı kilitle (`pg_advisory_xact_lock`) tekrar yapılır; iki istek aynı saati alamaz.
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
npm test            # birim testleri (84 test, 11 dosya): auth, booking çakışma/durum, paket kalanDers, ödeme, filtre, guard, storage
npm run test:e2e    # gerçek veritabanıyla e2e duman testi (10 test). DATABASE_URL gerekir
npm run build
bash scripts/smoke.sh   # çalışan sunucuya karşı curl akışı (86 kontrol). jq gerekir
```
Smoke testi için sunucuyu `AUTH_THROTTLE_LIMIT=1000` ile başlatın (giriş hız sınırına takılmamak için).

### Neler test edildi, neler edilemedi (dürüst özet)

| Alan | Durum |
|---|---|
| Backend birim testleri, e2e, build, curl akışı (3002 portunda gerçek PostgreSQL) | ✅ çalıştırıldı ve geçti |
| Admin web | ✅ `npm run build` geçti; üretim sunucusunda giriş, proxy, token yenileme ve Admin dışı rolün reddi `curl` ile denendi. Tarayıcıda gözle (görsel) kontrol **yapılmadı** |
| Mobil | ⚠️ `npx tsc --noEmit` temiz, `npx expo export` (android + ios + web paketleri) başarılı. **Gerçek cihazda / emülatörde ÇALIŞTIRILMADI**; kamera, konum, biyometrik, push ve SecureStore davranışı cihazda doğrulanmadı |
| Docker | ⚠️ `Dockerfile`'lar ve `docker-compose.yml` yazıldı ama bu ortamda Docker daemon olmadığından **imajlar build edilmedi, compose çalıştırılmadı** |
| S3 depolama | ⚠️ Gerçek bucket ile denenmedi; sadece "kapalıyken 503" ve presigned URL üretimi birim testle doğrulandı |
| Push bildirimi | ⚠️ Sadece token kaydı (iskelet). Gerçek bildirim gönderimi yok |
| Prisma migration | ⚠️ Bu ortamda Prisma motor indirmesi engelliydi; migration SQL'leri `schema.prisma`'ya bakılarak elle yazıldı, veritabanına uygulanıp ayrıca sorgularla doğrulandı. Kendi makinenizde `npx prisma migrate dev` çalıştırıp "drift yok" görmeniz önerilir |

---

## Bilinen sınırlar

- Her kullanıcının **tek** geçerli refresh token'ı vardır (başka cihazdan giriş eskisini düşürür).
- Access token 15 dk geçerlidir; kullanıcı silinse/rolü değişse bile bu süre dolana kadar eski token çalışır (refresh ise hemen engellenir).
- Tekrarlayan (haftalık) müsaitlik yoktur; müsaitlik tarih-saat aralığı olarak girilir.
- Ödeme simülasyondur; fatura/komisyon/eğitmene ödeme akışı yoktur.
- Mobilde Admin ekranı yoktur (web panel kullanılır). Expo Go'da (SDK 53+) uzaktan push çalışmaz; development build gerekir.
