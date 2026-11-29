# Deploy Rehberi: Öğrenci / Özel Ders (Tutoring) Platformu

Bu rehber, projeyi **internete açmayı** hiç bilmeyen biri için, **çok basit** anlatılmıştır. Her adımda iki şey yazar:

- **NE yapıyoruz?**
- **NEDEN yapıyoruz?**

> **DÜRÜST NOT (lütfen önce okuyun):** Bu rehber **yazıldı ama uçtan uca uygulanmadı.** Gerçek bir sunucu, alan adı, Vercel/Render/Neon
> hesabı olmadığı için bu adımlar canlıda denenemedi. Uygulanan ve denenen kısımlar şunlardır: Nginx ayarının `nginx -t` ile söz
> dizimi ve yerel vekil denemesi, CI dosyasının YAML kontrolü, uygulamanın yerelde derlenip çalışması. Komutlar yaygın ve resmi
> yöntemlerle yazıldı; ilk denemede küçük farklar çıkabilir, hata mesajını okuyup ilerleyin.
>
> **Hiçbir gerçek hesap, parola, anahtar ya da alan adı yazılı değildir.** `ORNEK-ALAN-ADI.com`, `YER_TUTUCU`, `UZUN_RASTGELE_DEGER` gibi
> yazılar **sizin dolduracağınız yerlerdir**. Gerçek sırları (şifre, JWT anahtarı, veritabanı adresi) **asla Git'e (GitHub'a) yüklemeyin.**

---

## 0. Büyük resim: hangi parça nerede çalışacak?

```
 Telefon (mobil uygulama) ──► https://api.ORNEK-ALAN-ADI.com ─┐
                                                              ├─► Backend (NestJS, Docker) ─► Veritabanı (PostgreSQL)
 Tarayıcı ► Admin web (Vercel ya da kendi sunucun) ───────────┘
```

| Parça | Nereye kurulur? | Hangi bölüm? |
|---|---|---|
| **Backend** (API) | VPS (kiralık sunucu) **veya** Render, Docker ile | Bölüm A |
| **Veritabanı** | Aynı sunucuda Docker'da **veya** yönetilen servis (Neon, Supabase, Render, Railway) | Bölüm B |
| **Admin web** | Vercel (kolay) **veya** aynı sunucuda Docker + Nginx | Bölüm C |
| **Mobil uygulama** | Mağazalara EAS Build ile | `docs/EAS_BUILD_ADIM_ADIM.md` |

**İki yoldan birini seçin (başlangıç için Yol 1 daha az parça demektir):**

| | Yol 1: "Hepsi tek sunucuda" | Yol 2: "Parça parça" |
|---|---|---|
| Ne? | Tek VPS'te `docker-compose.prod.yml`: veritabanı + backend + Admin web + Nginx | Backend: VPS/Render. Veritabanı: Neon/Supabase. Admin web: Vercel |
| Artı | Tek yerde, tek komut, ucuz | Veritabanı yedeği ve web yayını hazır hizmetlerde; Admin web her push'ta otomatik yayınlanır (CI/CD) |
| Eksi | Sunucuyu, güncellemeyi, yedeği **siz** yönetirsiniz | Birden çok hesap ve ayar |
| Hangi bölümler? | A + (B'deki yedek bölümü) + D + E | A + B + C + D + E |

**Neden ayrı hesaplar?** Her hizmetin tek bir işi vardır (veritabanı, web sitesi, API). Biri bozulunca diğerleri etkilenmez ve çoğunun ücretsiz planı vardır.

---

## A) Backend'i sunucuya kurma (Docker + Nginx + SSL)

**Docker nedir?** Programı ve ihtiyaç duyduğu her şeyi bir "kutuya" koyar; kutu her bilgisayarda aynı çalışır. Bu repodaki `backend/Dockerfile` bu kutuyu tarif eder.
**Nginx nedir?** İnternetten gelen isteği karşılayıp doğru programa ileten "kapıdaki görevli"dir (ters vekil / reverse proxy).
**SSL (https) nedir?** Tarayıcı ile sunucu arasındaki konuşmayı şifreler (adres çubuğundaki kilit). Şifre ve token'lar düz yazıyla internette dolaşmasın diye şarttır.

### A1) Kolay yol: Render ile (sunucu yönetmeden)

> Render'ın SSL'i hazır gelir; Nginx kurmanız gerekmez. Ücretsiz planda uygulama bir süre istek gelmezse uyur ve ilk istek yavaş olur.

1. **Hesap:** render.com'da hesap açın, GitHub hesabınızı bağlayın. *(NE: Render kodu GitHub'dan çeker. NEDEN: Her push'ta yeniden yayınlanabilsin.)*
2. **Yeni servis:** *New +* > *Web Service* > GitHub reponuzu seçin.
3. **Ayarlar:**
   - *Language / Runtime:* **Docker**
   - *Root Directory:* **`backend`** *(NEDEN: Dockerfile bu klasörde)*
   - *Branch:* yayınlanacak dal (örn. `tamamlandi`)
   - *Health Check Path:* **`/`** *(NE: Render bu adrese bakıp uygulamanın ayakta olduğunu anlar)*
4. **Environment (ortam değişkenleri):** Bölüm D'deki tabloya göre girin (`DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`, `TRUST_PROXY=1` ...). `PORT`'u **girmeyin**; Render kendisi verir ve uygulama `PORT`'u okur.
   *(NEDEN `TRUST_PROXY=1`: Render'ın ön tarafında bir vekil var; yoksa backend herkesi aynı IP sanır ve hız sınırı herkesi birden engelleyebilir.)*
5. **Deploy** deyin. Backend kutusu açılırken `prisma migrate deploy` çalışır ve **tabloları kendisi kurar** (`backend/Dockerfile` son satır).
6. Render size `https://....onrender.com` adresi verir. Bölüm E'deki duman testini bu adresle yapın.
7. (İsteğe bağlı) *Settings > Custom Domains* ile kendi alan adınızı bağlayın; Render SSL sertifikasını otomatik alır.

### A2) VPS yolu: kiralık sunucuda Docker + Nginx + Let's Encrypt

**Adım 1 - Sunucu kirala.** Herhangi bir VPS sağlayıcısından (Hetzner, DigitalOcean, Contabo, Hostinger...) **Ubuntu 24.04 LTS**, en az **2 GB RAM** bir sunucu alın. Size bir **IP adresi** (`203.0.113.10` gibi) verilir.
*NEDEN:* Docker imajı derlemek biraz bellek ister; 1 GB'da derleme takılabilir.

**Adım 2 - Sunucuya bağlan ve temel güvenlik.**
```bash
ssh root@SUNUCU_IP
adduser deploy && usermod -aG sudo deploy      # günlük iş için root olmayan kullanıcı
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
```
*NE:* Güvenlik duvarı sadece SSH (22), http (80), https (443) portlarını açar.
*NEDEN:* Veritabanı portu (5432) gibi şeyler internete **kapalı** kalmalı. (`docker-compose.prod.yml` zaten sadece Nginx'i dışarı açar.)

**Adım 3 - Docker kur.**
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker deploy                  # sonra çıkıp tekrar girin
docker --version && docker compose version
```
*NEDEN:* Programı çalıştıracak "kutu motoru".

**Adım 4 - Alan adını sunucuya yönlendir (DNS).** Alan adı sağlayıcınızın panelinde **A kaydı** ekleyin:

| Ad | Tür | Değer |
|---|---|---|
| `admin.ORNEK-ALAN-ADI.com` | A | `SUNUCU_IP` (Yol 2'de Admin web Vercel'deyse bu satır yerine Vercel'in söylediği kaydı kullanın, Bölüm C) |
| `api.ORNEK-ALAN-ADI.com` | A | `SUNUCU_IP` |
*NEDEN:* İnsanlar IP yerine ad yazar. Let's Encrypt de sertifikayı ancak adın sunucunuza gittiğini görürse verir. DNS yayılması birkaç dakikadan birkaç saate kadar sürebilir.

**Adım 5 - Kodu sunucuya al.**
```bash
git clone https://github.com/KULLANICI_ADINIZ/proje2-tutoring.git
cd proje2-tutoring
git checkout tamamlandi
```
*NEDEN:* Sunucuda kodun kendisi olmalı ki Docker imajı oradan derlensin. (Özel repo ise GitHub'da bir *deploy key* ya da *token* gerekir; token'ı komut geçmişine yazmamaya dikkat edin.)

**Adım 6 - Sırları (.env) üret ve yaz.** Repo kök klasöründe `.env` dosyası oluşturun (**bu dosya Git'e girmez**, `.gitignore`'da var):
```bash
openssl rand -base64 48      # bunu 3 kez çalıştırıp 3 farklı değer üretin
nano .env
```
```env
POSTGRES_PASSWORD=UZUN_RASTGELE_DEGER_1
JWT_SECRET=UZUN_RASTGELE_DEGER_2
JWT_REFRESH_SECRET=UZUN_RASTGELE_DEGER_3
ADMIN_URL=https://admin.ORNEK-ALAN-ADI.com
COOKIE_SECURE=true
# SENTRY_DSN=
```
*NEDEN:* JWT anahtarları giriş biletlerini imzalar; tahmin edilebilir olursa herkes kendine sahte bilet üretebilir. İki JWT anahtarı **birbirinden farklı** olmalı. (Ayrıntı: Bölüm D.)
`COOKIE_SECURE=true` yalnızca https kuracağımız için; SSL'i henüz kurmadıysanız ilk denemede `false` yapın.

**Adım 7 - Nginx ayarını kendi alan adınıza uyarla.** `deploy/nginx/default.conf` dosyasında iki `server_name` satırındaki `ORNEK-ALAN-ADI.com` kısmını kendi alan adınızla değiştirin.
*NEDEN:* Nginx, gelen isteğin hangi alan adına geldiğine bakıp doğru programa yollar.

**Adım 8 - Kutuları ayağa kaldır.**
```bash
docker compose -f docker-compose.prod.yml up --build -d
docker compose -f docker-compose.prod.yml ps          # hepsi "running/healthy" olmalı
docker compose -f docker-compose.prod.yml logs -f backend
```
*NE:* Veritabanı, backend, admin web ve Nginx kutuları başlar. Backend açılırken **tabloları kendisi kurar** (`prisma migrate deploy`).
*NEDEN `-d`:* Arka planda çalışsın, terminali kapatınca durmasın. `restart: unless-stopped` sayesinde sunucu yeniden başlasa da kutular geri gelir.
Bu noktada `http://ALAN_ADINIZ` ile (SSL'siz) açılmalı. Bölüm E'nin ilk maddelerini deneyin.

**Adım 9 - SSL (Let's Encrypt) kur.** Let's Encrypt ücretsiz sertifika verir (90 gün geçerli; yenilemeyi otomatikleştireceğiz).

1. `docker-compose.prod.yml` içindeki `nginx` servisinde **şu iki satırın** başındaki `#` işaretini kaldırın:
   ```yaml
   - ./deploy/certbot/conf:/etc/letsencrypt:ro
   - ./deploy/certbot/www:/var/www/certbot:ro
   ```
   ```bash
   mkdir -p deploy/certbot/conf deploy/certbot/www
   docker compose -f docker-compose.prod.yml up -d nginx
   ```
   *NEDEN:* Let's Encrypt, alan adının gerçekten sizin olduğunu `/.well-known/acme-challenge/` adresine bir dosya koyup kontrol ederek anlar; Nginx bu klasörü dışarı sunar.
2. Sertifikayı alın:
   ```bash
   docker run --rm \
     -v "$PWD/deploy/certbot/conf:/etc/letsencrypt" \
     -v "$PWD/deploy/certbot/www:/var/www/certbot" \
     certbot/certbot certonly --webroot -w /var/www/certbot \
     -d admin.ORNEK-ALAN-ADI.com -d api.ORNEK-ALAN-ADI.com --email SIZIN_E_POSTANIZ --agree-tos --no-eff-email
   ```
   *NEDEN:* Sertifika dosyaları `deploy/certbot/conf/live/...` altına yazılır. Önce `--dry-run` ekleyip deneyebilirsiniz (Let's Encrypt'in deneme sayısı sınırlıdır).
3. `deploy/nginx/default.conf` içindeki **HTTPS (443) blok(lar)ının yorumunu kaldırın**, alan adlarını yazın. 80 portlu blokta `location /` yerine `return 301 https://$host$request_uri;` koyun (dosyadaki yorumlar adım adım söyler).
4. Nginx'i yeniden yükleyin:
   ```bash
   docker compose -f docker-compose.prod.yml exec nginx nginx -t           # söz dizimi doğru mu?
   docker compose -f docker-compose.prod.yml exec nginx nginx -s reload
   ```
5. `.env` içinde `COOKIE_SECURE=true` olduğundan emin olun ve admin web'i yeniden başlatın: `docker compose -f docker-compose.prod.yml up -d`.
6. **Otomatik yenileme** (90 günde bir elle yapmayın): `crontab -e` ile şu satırı ekleyin (her gün 03:30'da dener, süresi yaklaşmışsa yeniler):
   ```cron
   30 3 * * * cd /home/deploy/proje2-tutoring && docker run --rm -v "$PWD/deploy/certbot/conf:/etc/letsencrypt" -v "$PWD/deploy/certbot/www:/var/www/certbot" certbot/certbot renew --quiet && docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload
   ```
   *NEDEN:* Sertifika yenilenmezse 90. günde site "güvenli değil" uyarısı verir.

**Adım 10 - İlk yönetici hesabı.** Üretimde `npm run seed` ile gelen demo hesapların şifreleri herkesçe bilinir (README'de yazıyor); **onları üretimde bırakmayın.**
Önerilen yol: seed çalıştırmayın. Önce normal bir hesap açın (Swagger `https://api.ORNEK-ALAN-ADI.com/api` > `POST /auth/register`, rol: `Öğrenci`), sonra o hesabı Admin yapın:
```bash
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U postgres -d tutoring_db -c "UPDATE \"User\" SET role='Admin' WHERE email='SIZIN_E_POSTANIZ';"
```
*NEDEN SQL?* Güvenlik için dışarıdan "Admin olarak kayıt ol" **kapalıdır** (`role: Admin` 400 verir). İlk yönetici sunucu içinden yapılır; sonraki rol işlerini Admin panelinden yaparsınız.
*(Dersler ve paket kataloğunu Admin panelinden/Swagger'dan kendiniz ekleyin; demo veri isterseniz `docker compose -f docker-compose.prod.yml exec backend npm run seed` çalıştırıp sonra demo kullanıcıları Admin panelinden **kalıcı silin**.)*
**Adım 11 - Güncelleme nasıl yapılır?**
```bash
cd proje2-tutoring && git pull
docker compose -f docker-compose.prod.yml up --build -d
```
*NEDEN:* Yeni kod gelir, imaj yeniden derlenir, bekleyen veritabanı değişiklikleri (migration) açılışta uygulanır. Güncellemeden **önce yedek alın** (Bölüm B3).

---

## B) Yönetilen (managed) PostgreSQL ve yedekleme

**Yönetilen veritabanı nedir?** Veritabanını sizin yerinize başkasının çalıştırdığı, yedek ve güncellemesini yaptığı servistir. Docker'daki `postgres` kutusuna göre daha güvenlidir: sunucunuz bozulsa bile veriniz durur.

### B1) Seçenekler

| Servis | Kısaca | Not (planlar sık değişir, güncelini kontrol edin) |
|---|---|---|
| **Neon** | Sunucusuz PostgreSQL, ücretsiz plan var | Kullanılmayınca uyur; ilk bağlantı yavaş olabilir. İki adres verir: **pooled** (`-pooler` yazar) ve **direct**. Migration için **direct** adresi kullanın |
| **Supabase** | PostgreSQL + ek özellikler, ücretsiz plan var | **Direct connection** (5432) ya da **session pooler** kullanın. *Transaction pooler* (6543) migration'da sorun çıkarabilir |
| **Render PostgreSQL** | Render'daki backend ile aynı yerde | Ücretsiz planlar süreli olabilir; süre dolunca silinebilir, **plan kurallarını kontrol edin**. Render içinden *Internal Database URL* kullanın (daha hızlı ve dışarı kapalı) |
| **Railway** | Tek tıkla PostgreSQL | Kullanıma göre ücretlenir |

**Hangisi?** Okul projesi için Neon veya Supabase ücretsiz planı yeterlidir. Hepsinde mantık aynıdır: size bir **bağlantı adresi (URL)** verirler.

### B2) `DATABASE_URL` değiştirme

1. Serviste bir PostgreSQL oluşturun ve **connection string**'i kopyalayın. Şuna benzer (yer tutucu):
   ```
   postgresql://KULLANICI:SIFRE@HOST.ornek-saglayici.com:5432/tutoring_db?sslmode=require
   ```
   *NEDEN `sslmode=require`:* İnternet üzerinden giden veritabanı bağlantısı şifreli olmalı. Servisin verdiği adresi **olduğu gibi** yapıştırın; çoğunda zaten vardır.
2. Backend'in ortam değişkenlerinde (Render > Environment / VPS'te `.env` ve compose) **`DATABASE_URL`**'i bu adresle değiştirin.
   - VPS + compose kullanıyorsanız: `docker-compose.prod.yml` içinde `postgres` servisini silin, `backend.depends_on.postgres` bölümünü kaldırın ve `DATABASE_URL`'i `${DATABASE_URL}` yapıp `.env`'ye gerçek adresi yazın.
3. Backend'i yeniden başlatın. Açılışta `prisma migrate deploy` **tabloları yeni veritabanında kurar** (veritabanı boştur, bu beklenen şeydir).
4. Eski veritabanındaki veriyi taşımak isterseniz: eskisinden `pg_dump` alıp yenisine `pg_restore` yapın (B3'teki komutlar).
5. Bölüm E'deki duman testini yapın.

*NEDEN yalnızca `DATABASE_URL`?* Uygulama hangi veritabanına bağlanacağını tek bu adresten öğrenir; kodu değiştirmeye gerek yoktur.
**Dikkat:** Bu adres **şifre içerir**. Sadece ortam değişkeni olarak girin; GitHub'a, ekran görüntüsüne, sohbete yazmayın. Sızarsa serviste şifreyi hemen yenileyin.

### B3) Düzenli yedek (pg_dump + cron)

**NE:** `pg_dump`, veritabanının tam kopyasını tek dosyaya yazar. `cron`, bunu her gece kendiliğinden çalıştırır.
**NEDEN:** Yanlışlıkla silme, bozuk güncelleme ya da sunucu arızasında verinizi geri getirebilmenin **tek** yolu yedektir. (Soft delete bile veritabanı gidince kurtarmaz.)

Yöntem 1: **Docker'daki** veritabanı için (`/home/deploy/yedekler` klasörünü bir kere oluşturun: `mkdir -p ~/yedekler`):
```bash
# ~/yedekle.sh  (chmod +x ~/yedekle.sh)
#!/usr/bin/env bash
set -euo pipefail
cd /home/deploy/proje2-tutoring
DOSYA=~/yedekler/tutoring_db_$(date +%F).dump
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U postgres -Fc tutoring_db > "$DOSYA"
find ~/yedekler -name '*.dump' -mtime +14 -delete      # 14 günden eski yedekleri sil
```
Yöntem 2: **yönetilen** veritabanı için (sunucuda `postgresql-client` kurulu olmalı: `sudo apt install postgresql-client`):
```bash
pg_dump "$DATABASE_URL" -Fc -f ~/yedekler/tutoring_db_$(date +%F).dump
```
Cron'a ekleyin (`crontab -e`) — her gece 02:15:
```cron
15 2 * * * /home/deploy/yedekle.sh >> /home/deploy/yedekler/yedek.log 2>&1
```
**Geri yükleme** (yedeğin işe yaradığını **ayda bir deneyin**, denenmemiş yedek yedek sayılmaz):
```bash
# boş bir veritabanına geri yükle
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_restore -U postgres -d tutoring_db --clean --if-exists < ~/yedekler/tutoring_db_2026-01-01.dump
```
**İpuçları:** Yedekleri **başka bir yere de** kopyalayın (`rsync`/`scp` ya da bir bulut depo); yedek aynı sunucuda durursa sunucu gidince o da gider. Neon/Supabase/Render'ın kendi otomatik yedeği de vardır (plana göre değişir); yine de kendi `pg_dump`'ınızı almak iyi bir alışkanlıktır.

---

## C) Admin web'i Vercel'e kurma (GitHub ile otomatik CI/CD)

**Vercel nedir?** Next.js'i yapan şirketin barındırma hizmetidir. **CI/CD**, "kodu GitHub'a gönder, gerisi kendiliğinden olsun" demektir: Vercel her push'ta siteyi yeniden derler ve yayınlar. Bu, yol haritasındaki *"Web dağıtımı: Vercel ... üzerinde CI/CD ile otomatik deploy"* maddesidir.

> **Önkoşul:** Backend internette, **https** adresiyle çalışıyor olmalı (Bölüm A). Admin web'in sunucu kısmı backend'e bu adresten bağlanır; Docker'ın iç ağı (`http://backend:3000`) Vercel'den görünmez.

1. **Hesap:** vercel.com'da GitHub ile giriş yapın. *(NEDEN: Vercel repoya erişip her push'u görebilsin.)*
2. **Proje ekle:** *Add New > Project* > GitHub reponuzu **Import** edin.
3. **Root Directory:** **`admin-web`** seçin. *(NEDEN: Repoda birden çok klasör var; Vercel'e hangisinin Next.js uygulaması olduğunu söylüyoruz.)* Framework Preset otomatik **Next.js** olur; Build/Output ayarlarına dokunmayın.
4. **Environment Variables** (*Settings > Environment Variables*, Production için):

   | Değişken | Değer | Neden |
   |---|---|---|
   | `API_URL` | `https://api.ORNEK-ALAN-ADI.com` | Admin web'in sunucu kısmı backend'i bu adresten çağırır (sonunda `/` olmasın) |
   | `COOKIE_SECURE` | `true` | Oturum çerezleri sadece https'te gitsin (Vercel zaten https) |
   | `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | (isteğe bağlı) | Hata izleme; boşsa kapalı. `NEXT_PUBLIC_` olanı **derlemeden önce** girin |
   *NEDEN panele yazıyoruz?* Bu değerler gizlidir/ortama özeldir; repoya yazılmaz. Değeri değiştirince Vercel'de **Redeploy** gerekir.
5. **Deploy** deyin. Birkaç dakika sonra `https://PROJE_ADI.vercel.app` adresi hazır olur.
6. **Otomatik yayın (CI/CD) nasıl işler?**
   - **Production Branch:** *Settings > Git* içinde varsayılan `main`'dir. Bu proje `tamamlandi` dalında olduğu için ya `main`'e birleştirin ya da Production Branch'i `tamamlandi` yapın. Bu dalda her push = canlı site güncellenir.
   - Diğer dallar ve pull request'ler için Vercel **önizleme (preview) adresi** üretir; canlıyı bozmadan deneme yapabilirsiniz.
   - Bozuk kod gelirse derleme kırmızı olur ve **canlı site değişmez** (eski çalışan sürüm kalır).
   - Bu repodaki GitHub Actions CI (`.github/workflows/ci.yml`) testleri çalıştırır; Vercel ise yayını yapar. İkisi birbirinden bağımsızdır. İsterseniz *Settings > Git > Protected Branch* ile "CI geçmeden birleştirme" kuralı koyabilirsiniz.
7. **Kendi alan adı:** *Settings > Domains* > alan adını ekleyin; Vercel size hangi DNS kaydını gireceğinizi söyler. SSL otomatik.
8. **Backend tarafında** `CORS_ORIGIN` değerini Admin web'in gerçek adresiyle (ör. `https://PROJE_ADI.vercel.app`) güncelleyin. (Admin web, backend'e tarayıcıdan değil kendi sunucusundan bağlandığı için CORS burada kritik değildir; yine de boş/gevşek bırakmayın. **Mobil uygulama tarayıcı olmadığı için CORS'a takılmaz.**)

> **Not:** `admin-web/next.config.ts` içinde Docker için `output: 'standalone'` açıktır. Vercel bu ayarı genelde sorunsuz yok sayar; derlemede sorun çıkarsa bu satırı `process.env.NEXT_STANDALONE === '1' ? 'standalone' : undefined` biçimine çevirin ve Dockerfile'a `ENV NEXT_STANDALONE=1` ekleyin (Proje 1'deki gibi). Bu, Vercel'de **denenmedi**.

---

## D) Üretim `.env` değerleri kontrol listesi

Yayına almadan önce **tek tek** işaretleyin. Değerler yer tutucudur.

### Backend

| Değişken | Üretim değeri | Neden / nasıl? |
|---|---|---|
| `DATABASE_URL` | Yönetilen servisin adresi veya compose'daki `postgres` adresi | Şifre **güçlü** olmalı; `postgres/postgres` gibi varsayılan kalmasın |
| `JWT_SECRET` | `openssl rand -base64 48` çıktısı | Access token imzası. Kod/README'deki `degistir-access-secret` **kalmasın**; kalırsa herkes sahte bilet üretebilir |
| `JWT_REFRESH_SECRET` | **Başka** bir `openssl rand -base64 48` çıktısı | Refresh token imzası. `JWT_SECRET` ile **aynı olmasın** |
| `CORS_ORIGIN` | Admin web adresi: `https://admin.ORNEK-ALAN-ADI.com` (Vercel'deyse Vercel/özel alan adınız) | Tarayıcıdan hangi sitelerin API'ye erişebileceği. **Boş bırakmayın / `*` yapmayın**; sonunda `/` olmasın; virgülle birden çok adres yazılır; `https://` ile |
| `TRUST_PROXY` | `1` (Nginx/Render arkasında) | Gerçek istemci IP'sini `X-Forwarded-For`'dan okutur; yoksa hız sınırı herkesi tek kişi sayar. Önünde vekil **yoksa açmayın** (başlık sahte yazılabilir) |
| `PORT` | `3000` (Render'da boş bırakın) | Sunucu portu |
| `THROTTLE_LIMIT` / `AUTH_THROTTLE_LIMIT` | Varsayılanlar: `120` (genel), `10` (giriş/kayıt) | Dakikada IP başına istek sınırı. Test için büyütülmüş değerleri **üretime taşımayın** |
| `SENTRY_DSN` | (isteğe bağlı) | Boşsa Sentry tamamen kapalı |
| `S3_*` | (isteğe bağlı) | Boşsa dosya depolama kapalı, uygulama yine çalışır. Doluysa bucket'ı **herkese açık yapmayın** (presigned adres kullanılır) |

### Admin web

| Değişken | Üretim değeri | Neden |
|---|---|---|
| `API_URL` | `https://api.ORNEK-ALAN-ADI.com` (compose içinde: `http://backend:3000`) | Web sunucusunun backend adresi (sunucu tarafında kullanılır, tarayıcıya gitmez) |
| `COOKIE_SECURE` | `true` | https'te çerezler yalnızca güvenli bağlantıda gider. `false` kalırsa çerez güvenliği zayıflar; `true` iken **http** üzerinden giriş **çalışmaz** (bu beklenen davranıştır) |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | (isteğe bağlı) | Boşsa kapalı |

### Mobil (derlemede gömülür, sır değildir)

| Değişken | Üretim değeri | Neden |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | `https://api.ORNEK-ALAN-ADI.com` | Telefonun backend adresi; `eas.json` içindeki profillerde. **Sır koymayın**, uygulamanın içine gömülür |
| `EXPO_PUBLIC_SENTRY_DSN` | (isteğe bağlı) | Boşsa kapalı |


### Genel güvenlik

- [ ] `.env` dosyaları Git'te **yok** (`git ls-files | grep -E "(^|/)\.env($|\.)"` komutu sadece `.env.example` göstermeli).
- [ ] Demo hesaplar (seed) üretimde **yok** ya da şifreleri değiştirildi / silindi.
- [ ] Veritabanı portu (5432) internete **açık değil**; sadece Nginx (80/443) dışarıda.
- [ ] Swagger (`/api`) üretimde herkese açık olmak zorunda değil; istemezseniz Nginx'te kısıtlayın.
- [ ] Yedek cron'u çalışıyor ve geri yükleme **en az bir kez denendi**.
- [ ] https açık ve http, https'e yönleniyor.
- [ ] Hata izleme (Sentry) istiyorsanız DSN girildi; istemiyorsanız boş.

---

## E) Deploy sonrası duman (smoke) testi

**Duman testi nedir?** "Cihazı açtım, duman çıkmıyor mu?" gibi, en temel şeylerin çalıştığını **hızlıca** denemek. Hepsi geçerse yayın büyük olasılıkla sağlıklıdır. `API` = backend adresiniz (`https://api.ORNEK-ALAN-ADI.com`), `WEB` = admin web adresiniz.

| # | Kontrol | Nasıl? | Beklenen |
|---|---|---|---|
| 1 | Backend ayakta | `curl -i API/` | `200` ve `{"status":"ok"...}` |
| 2 | https çalışıyor | Tarayıcıda `WEB` adresini aç | Kilit simgesi var, sertifika uyarısı yok |
| 3 | http -> https yönlendirme | `curl -I http://ALAN_ADI` | `301` ve `Location: https://...` |
| 4 | Swagger açılıyor (istiyorsanız) | `API/api` | Dokümantasyon sayfası |
| 5 | Veritabanına bağlanıyor | Bir giriş dene (madde 6) | Hata yok (veritabanı yoksa giriş 500 verir) |
| 6 | Giriş (backend) | `curl -s -X POST API/auth/login -H 'Content-Type: application/json' -d '{"email":"SIZIN_E_POSTANIZ","sifre":"SIFRENIZ"}'` | `accessToken` içeren JSON |
| 7 | Yanlış şifre | Aynısını yanlış şifreyle | `401` ve `{"error":..., "code":"UNAUTHORIZED"}` |
| 8 | Yetkisiz istek | `curl -i API/users` (token yok) | `401` |
| 9 | Web girişi | `WEB/login` aç, giriş yap | Panel açılır |
| 10 | Yetki | Öğrenci hesabıyla **Admin web**'e girmeyi dene | Reddedilir / sadece yetkili sayfalar görünür |
| 11 | Bir kayıt oluştur ve sil | Admin web > Randevular veya Kullanıcılar > Sil | Soft delete > Silinenler > geri al çalışır |
| 12 | Çerez güvenliği | Tarayıcı Geliştirici Araçları > Application > Cookies | Oturum çerezlerinde **Secure** ve **HttpOnly** işaretli |
| 13 | Hız sınırı çalışıyor | Yanlış şifreyle art arda 12+ giriş dene | Bir süre sonra `429` ("Çok fazla istek...") ve **başka bir kullanıcı/IP etkilenmiyor** (TRUST_PROXY doğru mu kontrolü) |
| 14 | Yedek | `ls -la ~/yedekler` (ertesi gün) | Yeni `.dump` dosyası |
| 15 | Yeniden başlatma | `docker compose -f docker-compose.prod.yml restart` ya da sunucuyu yeniden başlat | Uygulama kendiliğinden geri gelir, veri duruyor |
| 16 | **Mobil bağlantısı** | `EXPO_PUBLIC_API_URL` bu API adresiyle derlenmiş uygulamada giriş yap | Eğitmen listesi gelir |
| 17 | **Çapraz platform** | `BASE=https://api.ORNEK-ALAN-ADI.com bash backend/scripts/cross-platform.sh` (**dikkat:** demo hesaplara bağlıdır; sadece seed yapılmış bir **test** ortamında çalıştırın, gerçek veride değil) | `0 kaldı` |

Bir madde başarısız olursa önce **log**'a bakın: `docker compose -f docker-compose.prod.yml logs --tail=100 backend` (Render/Vercel'de panelin *Logs* sekmesi).

### Sık karşılaşılan sorunlar

| Belirti | Olası neden | Çözüm |
|---|---|---|
| Backend açılmıyor, logda veritabanı hatası | `DATABASE_URL` yanlış / veritabanı erişilemiyor / `sslmode` eksik | Adresi servisten tekrar kopyalayın; sunucunun IP'sine izin gerekiyorsa servis panelinden ekleyin |
| Giriş yapınca hemen çıkıyorum | `COOKIE_SECURE=true` ama siteyi **http**'den açıyorsunuz | https'ten açın |
| Herkes birden `429` alıyor | `TRUST_PROXY` yok | `TRUST_PROXY=1` yapın |
| Web "Backend'e ulaşılamadı" diyor | `API_URL` yanlış ya da backend kapalı | Adresi `curl` ile deneyin |
| Tarayıcıda CORS hatası | `CORS_ORIGIN` web adresinizle birebir aynı değil (`https`, sonda `/`) | Düzeltin, backend'i yeniden başlatın |
| Sertifika alınamıyor | DNS henüz yayılmadı / 80 portu kapalı | `dig ALAN_ADI` ile IP'yi kontrol edin; `ufw status` |
