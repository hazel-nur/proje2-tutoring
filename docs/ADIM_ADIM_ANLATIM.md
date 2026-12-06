# Adım Adım Anlatım: Özel Ders (Tutoring) Platformu

Bu belge, projeyi **hiç kod okumadan** anlamak isteyenler içindir. Her adımda iki şey yazar:

- **NE yaptık?**
- **NEDEN yaptık?**

Sonda terim sözlüğü ve video çekimi için akış vardır. (Sonradan eklenen testler, CI, Nginx, wireframe, Sentry, EAS ve deploy rehberi: Bölüm 11.)

---

## 1. Proje bir cümleyle

> Öğrenci, eğitmenin boş saatlerinden birini seçip **randevu** alır; istersen **ders paketi** satın alır, **öder**, dersten sonra eğitmene **yorum** yazar. Veli çocuğunu takip eder. Admin her şeyi yönetir.

Üç ekranımız (uygulamamız) var:

1. **Mobil uygulama**: öğrenci, eğitmen ve veli bunu telefonda kullanır.
2. **Admin web paneli**: admin bunu bilgisayarda kullanır.
3. **Backend (API)**: ikisinin de konuştuğu "beyin". Veriyi veritabanında saklar, kuralları uygular.

```
 Telefon (mobil)  ─┐
                   ├──►  Backend (API)  ──►  PostgreSQL (veritabanı)
 Admin web paneli ─┘
```

---

## 2. Hocanın 7 başlığı ile eşleme

| # | Başlık | Bu projede nerede? |
|---|---|---|
| 1 | **Discovery** (ihtiyacı keşfet) | Bölüm 4: problem, kullanıcılar, ihtiyaçlar. **Yeni:** web vs mobil persona farkı ve neden Proje 1 = web, Proje 2 = mobil + admin web |
| 2 | **PRD** (ne yapılacak belgesi) (+ wireframe) | Bölüm 5: özellik listesi, roller, kurallar. **Yeni:** 8 ekranlık SVG wireframe + kullanıcı akışı: `docs/WIREFRAME.md`, `docs/wireframes/` |
| 3 | **DB / Mimari** (+ S3) | Bölüm 6: tablolar, katmanlar. Dosya: `docs/ERD.dbml`, `backend/prisma/schema.prisma`. S3: `backend/src/storage/` (opsiyonel) |
| 4 | **Backend** | Bölüm 7: API'nin adım adım yazılışı. Klasör: `backend/`. **Yeni:** isteğe bağlı Sentry (`@sentry/node`, varsayılan kapalı), `TRUST_PROXY` desteği |
| 5 | **Client** (istemci: web + mobil) | Bölüm 8: mobil (`mobile/`) ve admin web (`admin-web/`). **Yeni:** admin web'e lint + Sentry iskeleti, mobilde Sentry iskeleti |
| 6 | **Integration** (bağlama) / E2E / çapraz platform | Bölüm 9: parçaların birbirine bağlanması ve testler. **Yeni (Bölüm 11):** Playwright E2E, çapraz platform betiği, Maestro akış dosyaları (çalıştırılamadı) |
| 7 | **Deploy** (yayına alma) | Bölüm 10: Docker, ortam değişkenleri. **Yeni (Bölüm 11):** GitHub Actions CI, Nginx + SSL örneği, `docker-compose.prod.yml`, Sentry, `mobile/eas.json` (EAS Build), `docs/DEPLOY_REHBERI.md`, `docs/EAS_BUILD_ADIM_ADIM.md` |

### Hocanın yol haritasında yapılmayanlar (dürüstçe)

| Konu | Durum | Neden (basitçe) |
|---|---|---|
| Yönetilen veritabanının (Neon, Supabase, Render, Railway) **fiilen kurulması** | **Yapılmadı** | Dış hizmet, hesap ve gerekirse ücret ister; burada bağlanılamaz. Program sadece `DATABASE_URL` adresi ister; kurulum ve yedek adımları `docs/DEPLOY_REHBERI.md`'de **yazıldı** |
| Vercel hesabı ve CI/CD ile web yayını | **Yapılmadı** | Vercel hesabı gerekir. Adımlar rehberde yazılı; yerine denenebilen GitHub Actions CI ve Docker + Nginx örneği hazırlandı |
| EAS hesabı ve gerçek mobil derleme (`.aab`, TestFlight) | **Yapılmadı** | Expo, Apple Developer ve Google Play hesabı gerekir. `eas.json` ve rehber hazır, derleme alınmadı |
| Gerçek yayın (canlı sunucu, alan adı, SSL) | **Yapılmadı** | Kiralık sunucu ve alan adı gerekir; burada yok |
| Maestro testlerinin çalıştırılması | **Yapılmadı** | Emülatör/cihaz ve Maestro yok; akış dosyaları yazıldı |
| HeroUI | **Yapılmadı** | Hazır bir arayüz kütüphanesi. Biz Tailwind CSS ve kendi küçük bileşenlerimizi kullandık, ek kütüphane gerekmedi |

Ayrıca yazılıp **denenemeyenler:** Docker imajları ve `docker-compose.prod.yml` (bu ortamda Docker yok), GitHub Actions akışı (GitHub'da çalıştırılamadı), gerçek Sentry hesabı, mobilin cihazda çalışması.

---|---|---|
| 1 | **Discovery** (ihtiyacı keşfet) | Bölüm 4: problem, kullanıcılar, ihtiyaçlar |
| 2 | **PRD** (ne yapılacak belgesi) | Bölüm 5: özellik listesi, roller, kurallar |
| 3 | **DB / Mimari** | Bölüm 6: tablolar, katmanlar. Dosya: `docs/ERD.dbml`, `backend/prisma/schema.prisma` |
| 4 | **Backend** | Bölüm 7: API'nin adım adım yazılışı. Klasör: `backend/` |
| 5 | **Client** (istemci) | Bölüm 8: mobil (`mobile/`) ve admin web (`admin-web/`) |
| 6 | **Integration** (bağlama) | Bölüm 9: parçaların birbirine bağlanması ve testler |
| 7 | **Deploy** (yayına alma) | Bölüm 10: Docker, ortam değişkenleri |

---

## 3. Terim sözlüğü

| Terim | Basit anlamı |
|---|---|
| **API** | Programların birbiriyle konuştuğu kapı. Telefon "randevu listesini ver" der, API cevaplar. |
| **Backend** | Kullanıcının görmediği, sunucuda çalışan kısım. Kuralları ve veriyi yönetir. |
| **Frontend / Client** | Kullanıcının gördüğü kısım (mobil uygulama, web sayfası). |
| **Veritabanı (DB)** | Verilerin kalıcı saklandığı yer. Biz **PostgreSQL** kullandık. |
| **Tablo / Satır / Sütun** | Excel gibi düşün: tablo = sayfa, satır = bir kayıt, sütun = bir bilgi. |
| **ORM / Prisma** | Veritabanıyla Türkçe-JavaScript diliyle konuşmamızı sağlayan çevirmen. |
| **Migration** | Veritabanı yapısındaki değişikliklerin tarihli not defteri. Sırayla uygulanır. |
| **Seed** | Veritabanına örnek veri koyma (demo hesaplar, dersler vb.). |
| **Endpoint (uç)** | API'deki tek bir adres. Örn. `POST /bookings` = "randevu oluştur". |
| **GET / POST / PATCH / DELETE** | Ne yapmak istediğimiz: oku / ekle / güncelle / sil. |
| **DTO** | Gelen verinin "şekil kuralı". Örn. e-posta gerçekten e-posta mı, şifre en az 6 karakter mi? |
| **Controller** | Gelen isteği karşılayan görevli ("kapıdaki güvenlik"). |
| **Service** | İş kurallarının olduğu yer ("müdür"). Örn. "bu saat doluysa randevu verme". |
| **Repository** | Sadece veritabanıyla konuşan katman ("arşivci"). |
| **Katmanlı mimari** | Controller → Service → Repository sırası. Herkesin tek işi var; karışmaz. |
| **Package by Feature** | Kodu özelliğe göre klasörlemek: `bookings/`, `payments/`... Hepsi kendi klasöründe. |
| **JWT / Token** | Giriş yapınca verilen dijital "bilet". Her istekte gösterilir. |
| **Access token** | Kısa ömürlü bilet (**15 dakika**). |
| **Refresh token** | Uzun ömürlü (**7 gün**) yenileme bileti. Süresi dolan access token'ı yenilemek için. |
| **Rotation** | Her yenilemede eski refresh token'ı çöpe atıp yenisini vermek. Çalınırsa zarar azalır. |
| **Guard** | Kapıdaki kontrol: "bileti var mı? Yetkisi yeter mi?" |
| **RBAC / Rol** | Rol bazlı yetki. Öğrenci, Eğitmen, Veli, Admin farklı şeyler yapabilir. |
| **bcrypt / hash** | Şifreyi geri döndürülemez karıştırma. Veritabanında gerçek şifre durmaz. |
| **Soft delete** | "Sildim" deyip aslında `deletedAt` tarihini doldurmak. Kayıt durur, listede görünmez, geri alınabilir. |
| **Hard delete** | Kaydı veritabanından **tamamen** silmek. Geri dönüş yok. Sadece Admin. |
| **Restore** | Soft delete'i geri almak. |
| **Çakışma (overlap)** | İki randevunun aynı saat aralığına denk gelmesi. Engellenir. |
| **Müsaitlik (availability)** | Eğitmenin "şu saatler boşum" dediği aralıklar. |
| **Throttler / rate limit** | Çok hızlı istek atanı yavaşlatma (şifre deneme saldırılarına karşı). |
| **CORS** | Tarayıcının "hangi web siteleri API'ye ulaşabilir" kuralı. |
| **Swagger** | API'nin otomatik, tıklanabilir dokümanı (`/api` adresi). Deneme yapılabilir. |
| **Exception filter** | Hataları hep aynı şekle sokar: `{ "error": "...", "code": "..." }`. |
| **Index (indeks)** | Veritabanında kitap arkasındaki fihrist gibi; aramayı hızlandırır. |
| **ERD** | Tablolar ve aralarındaki ilişkilerin resmi (`docs/ERD.dbml`). |
| **S3 / Storage** | Fotoğraf gibi dosyaların saklandığı bulut depo. Bizde **isteğe bağlı**. |
| **Push token** | Telefonun "bana bildirim gönderebilirsin" adresi. Biz sadece kaydediyoruz. |
| **Expo** | Mobil uygulamayı tek kodla Android+iOS yapmaya yarayan araç. |
| **React Query** | Mobilde veriyi çekip hatırlayan (önbellek) kütüphane. İnternet yokken eski veriyi gösterir. |
| **SecureStore** | Telefonun kasası; token'ı güvenle saklarız. |
| **Cookie oturumu** | Web'de bileti tarayıcının çerezinde (JavaScript'in göremediği şekilde) tutmak. |
| **Docker** | Uygulamayı "kutuya" koyup her bilgisayarda aynı çalıştırma yöntemi. |
| **Birim test (unit test)** | Tek bir parçayı (örn. "çakışma kontrolü") kendi başına denemek. |
| **E2E test** | Uygulamayı gerçekten çalıştırıp baştan sona denemek. Web için Playwright, mobil için Maestro. |
| **Çapraz platform testi** | Bir istemcide (web) yapılan değişikliğin diğerinde (mobil) görünüp görünmediğini denemek. |
| **CI / CD** | Kodu gönderince otomatik derleme+test (CI) ve otomatik yayın (CD). |
| **Nginx / ters vekil** | İnternetten gelen isteği doğru programa ileten kapı görevlisi. |
| **SSL / HTTPS** | Bağlantıyı şifreleyen sertifika (adres çubuğundaki kilit). |
| **Sentry** | Çalışma anındaki hataları toplayan izleme hizmeti. |
| **EAS Build** | Expo'nun bulutta Android `.aab` / iOS `.ipa` üreten hizmeti. |

---

## 4. Discovery: ihtiyacı keşfetme (Başlık 1)

**NE yaptık?** "Kim, neyi, neden istiyor?" sorusunu cevapladık.

| Kim | Sorunu | Çözümümüz |
|---|---|---|
| Öğrenci | İyi eğitmen bulmak ve randevu almak zor, telefonla/mesajla karışıyor | Arama + boş saatlerden tek dokunuşla randevu |
| Eğitmen | Boş saatlerini yönetmek, çifte randevu | Müsaitlik girer; sistem çakışmayı engeller |
| Veli | Çocuğunun dersini ve ödemeyi takip edemiyor | Çocuğunu bağlar, randevu ve ödemeyi görür |
| Admin / Platform | Kalite kontrol, kullanıcı ve veri yönetimi | Eğitmen onayı, silinenleri geri alma, istatistik |

**NEDEN?** Önce problemi doğru anlamazsak yanlış şeyi güzel yaparız. Bu tablo her kararın "kime hizmet ediyor?" cevabıdır.

### 4.1 Web kullanıcısı ile mobil kullanıcı aynı mı? (persona farkı)

Hocanın sorusu: *"Web kullanıcısı ile mobil kullanıcının kullanım senaryoları aynı mı, ayrışıyor mu?"* Bizde **ayrışıyor**:

| | **Mobil** (Öğrenci, Eğitmen, Veli) | **Admin web** (Admin) |
|---|---|---|
| Ne zaman / nerede? | Yolda, derse girmeden önce; kısa ve sık | Masa başında; uzun oturum |
| Ne yapar? | **Hızlı tüketim:** eğitmen bul, boş saati seç, randevu al, kalan dersi gör, müsaitlik gir | **Veri girişi ve yönetim:** eğitmeni onayla, randevu durumunu yönet, rol ver, silinenleri geri al, istatistik oku |
| Ek özellik | Kamera, konum, biyometrik giriş, push bildirimi, internetsiz okuma | Yok (tarayıcı yeterli) |
| Ekran | Tek sütun, alt sekmeler; her rolün sekmesi farklı | Yan menü, tablolar, filtreler |

Yani mobil "işimi hızlıca hallet", web "sistemi yönet" ekranıdır. İkisi aynı backend'e bağlanır; bu yüzden birinde yapılan değişiklik diğerinde görünür. Ayrıntı ve çizimler: `docs/WIREFRAME.md`.

### 4.2 Neden Proje 1 = web, Proje 2 = mobil + admin web?

**Şartname gereği** iki proje farklı istemci türlerini göstermeliydi: **Proje 1 (Depo/Stok) bir web uygulamasıdır**; **Proje 2 (Tutoring) bir mobil uygulamadır** (React Native + Expo).
Proje 2'ye ek olarak bir **admin web paneli** koyduk çünkü (1) hocanın yol haritası hem web hem mobil istemcinin aynı backend ile çalıştığını (çapraz platform testi) göstermemizi istiyor, ve
(2) Admin işleri (onay, rol, silinenler, istatistik) uzun ve tablo ağırlıklı olduğu için telefondan değil bilgisayardan yapılır. Öğrenci/eğitmen/veli ise zaten mobilde olduğu için onlara ayrıca web yazılmadı.
Proje 1'de ise kullanıcılar (depo personeli, yöneticiler) masa başında çalıştığından web doğru araçtı; mobil uygulama yazılmadı.

---

## 5. PRD: ne yapılacak (Başlık 2)

**NE yaptık?** Özellikleri ve kuralları yazdık (ayrıntılı rol tablosu kök `README.md` içinde).

Ana özellikler:
1. Kayıt, giriş, çıkış, oturum yenileme (4 rol).
2. Dersler (Matematik, Fizik...) ve eğitmen profilleri (biyografi, ücret, verdiği dersler).
3. Eğitmen **Admin onayı** almadan öğrencilere görünmez.
4. Eğitmen müsaitlik ekler; **çakışan müsaitlik reddedilir**.
5. Randevu: sadece **müsaitlik içinde** ve **çakışmadan**. Durumlar: bekliyor → onaylandı → tamamlandı (veya iptal).
6. Ders paketi: satın al → öde → her randevuda **kalan ders** azalır; iptalde geri gelir.
7. Ödeme (**simülasyon**: gerçek para yok).
8. Yorum: **sadece tamamlanmış** derse, randevu başına 1 tane.
9. Veli-öğrenci bağı: öğrencideki **veli kodu** ile.
10. Admin paneli: kullanıcılar+rol, silinenler, eğitmen onayı, randevular, istatistik.
11. Opsiyonel: fotoğraf depolama (S3), push token kaydı.

**NEDEN?** "Kabul kriteri" yazmak, işin ne zaman bittiğini ve neyi test edeceğimizi baştan belirler. Örneğin "çakışan randevu reddedilir" cümlesi doğrudan bir teste dönüştü.

---

## 6. Veritabanı ve mimari (Başlık 3)

### 6.1 Tablolar

Resmi: `docs/ERD.dbml` (https://dbdiagram.io'ya yapıştırınca çizim çıkar).

| Tablo | Ne tutar |
|---|---|
| `User` | Herkes: ad, e-posta, şifre özeti, rol, refresh token özeti |
| `Subject` | Dersler |
| `TutorProfile` | Eğitmen bilgisi (bio, saatlik ücret, **onaylı mı**) |
| `TutorSubject` | Hangi eğitmen hangi dersi veriyor |
| `StudentProfile` | Öğrenci bilgisi, **veli kodu**, bağlı veli |
| `Availability` | Eğitmenin boş saat aralıkları |
| `Booking` | Randevu (eğitmen, öğrenci, saat, durum) |
| `Package` | Satılan paket tanımı (kaç ders, kaç TL) |
| `StudentPackage` | Öğrencinin aldığı paket ve **kalan ders** |
| `Payment` | Ödeme kaydı (simülasyon) |
| `Review` | Yorum ve puan (1-5) |
| `PushToken` | Cihazın bildirim adresi |

**NEDEN böyle?**
- Kullanıcı (`User`) ile profil ayrı: giriş bilgisi bir yerde, rol'e özel bilgi (eğitmen ücreti gibi) başka yerde durur.
- Her tabloda `deletedAt`: **soft delete** için. Yanlışlıkla silineni geri getirebilmek için.
- **Index'ler**: en çok aradığımız şeylere (eğitmen+saat, öğrenci+saat, durum) fihrist koyduk; sorgular hızlı kalır.

### 6.2 Katmanlar

```
İstek → Controller → Service → Repository → Veritabanı
        (kapı)       (kurallar)  (veri erişimi)
```

**NEDEN?** Herkes tek iş yapınca kod karışmaz. Örneğin çakışma kuralını değiştirmek isteyen sadece `Service`'e bakar; veritabanı sorgusunu değiştiren sadece `Repository`'e.

---

## 7. Backend adım adım (Başlık 4)

Aşağıdaki sıra, işin mantıklı ilerleyiş sırasıdır.

### Adım 1: Auth'u Repository katmanına taşımak ve refresh token
- **NE:** Giriş/kayıt kodundaki veritabanı işlerini `AuthRepository`'e aldık. Access token'ı 15 dakikaya düşürdük; 7 günlük **refresh token** ekledik. `/auth/refresh` ile yenileme, `/auth/logout` ile çıkış.
- **NEDEN:** Telefonda her seferinde şifre girmek can sıkıcı; ama uzun ömürlü tek token tehlikeli. Kısa bilet + yenileme bileti hem rahat hem güvenli. **Rotation**: her yenilemede eski refresh token geçersiz olur; eski token tekrar gelirse biri çalmış olabilir diye oturumu tamamen kapatırız.
- Not: sunucuda refresh token'ın kendisi değil, **özeti** (SHA-256) saklanır. Veritabanı sızsa bile token kullanılamaz.

### Adım 2: Kullanıcı yönetimi (Admin)
- **NE:** `/users` modülü: listele, rol değiştir, soft delete, geri al, hard delete.
- **NEDEN:** Admin panelinin temeli. Güvenlik kuralları: kendini silemez, **son Admin'i** silemez/rolünü düşüremez (yoksa kimse sistemi yönetemez).

### Adım 3: Dersler (Subject)
- **NE:** Admin ders ekler/düzenler/siler; herkes listeler.
- **NEDEN:** Arama filtresi ve paketler derslere bağlı.

### Adım 4: Eğitmen ve öğrenci profilleri
- **NE:** Kayıt olunca rolüne göre boş profil **otomatik** açılır. Eğitmen kendi profilini doldurur. Admin eğitmeni **onaylar**. Öğrencide `veliKodu` üretilir; veli bu kodla çocuğunu bağlar.
- **NEDEN:** Onay: kalite kontrol. Veli kodu: her veli istediği öğrenciyi kendine bağlayamasın, kodu öğrenci vermeli.

### Adım 5: Müsaitlik (Availability) ve çakışma kontrolü
- **NE:** Eğitmen tarih-saat aralığı ekler. Aynı eğitmenin başka müsaitliğiyle kesişen aralık **reddedilir** (`AVAILABILITY_OVERLAP`). İçinde randevu olan müsaitlik silinemez/küçültülemez.
- **NEDEN:** Karışık ve çelişkili takvimi baştan önlemek.
- **Çakışma nasıl bulunur?** İki aralık `A=[10:00-11:00)` ve `B=[10:30-11:30)` için "A başlamadan B bitmediyse ve B başlamadan A bitmediyse" çakışır. `10-11` ile `11-12` **çakışmaz** (uç uca). Bu küçük kural birim testle ayrıca doğrulandı.

### Adım 6: Randevu (Booking)
- **NE:** Randevu alırken sırayla kontrol: (1) saat geçmişte değil, süre 30-180 dk, (2) eğitmen onaylı, (3) saat eğitmenin **müsaitliği içinde**, (4) eğitmenin başka randevusuyla **çakışmıyor**, (5) öğrencinin kendi başka randevusuyla çakışmıyor, (6) paket kullanılacaksa hakkı var.
- **Durum akışı:** `pending → confirmed → completed`; `pending/confirmed → cancelled`. Eğitmen onaylar/tamamlar, taraflar iptal eder. Başlamamış ders "tamamlandı" yapılamaz (Admin hariç).
- **NEDEN çift kontrol?** İki kişi aynı anda aynı saati almaya çalışırsa ikisi de "boş" görebilir. Bu yüzden yazma anında veritabanında eğitmen bazlı **kilit** alınır ve tekrar bakılır. Sadece biri kazanır, diğeri `409 BOOKING_OVERLAP` alır.

### Adım 7: Ders paketi (Package / StudentPackage)
- **NE:** Admin paket tanımlar. Öğrenci/veli satın alır → paket "**ödeme bekliyor**". Ödeme başarılı olunca "**aktif**". Her paketli randevuda `kalanDers` **1 azalır**, iptalde **1 artar** (toplamı geçmez).
- **NEDEN:** "Kalan ders" yarışma durumunda yanlış sayılmasın diye azaltma işlemi veritabanında tek ve atomik komutla yapılır ("hakkı varsa 1 azalt"). Hak yoksa randevu hiç oluşmaz.

### Adım 8: Ödeme (simülasyon)
- **NE:** `POST /payments`: paket veya tek randevu için öde. Kart numarası `0000` ile bitiyorsa **reddedilir** (402), başarısız deneme de kayda geçer. Admin iade edebilir.
- **NEDEN:** Gerçek ödeme sağlayıcısı (iyzico, Stripe...) ayrı bir sözleşme/güvenlik konusu. Akışı (ödeme → paket aktif) gösterip sonradan gerçek sağlayıcı takılabilir. **Gerçek kart bilgisi saklanmaz.**

### Adım 9: Yorum (Review)
- **NE:** Sadece **tamamlanmış** randevu için; randevunun öğrencisi (veya velisi) yazar; randevu başına bir yorum; puan 1-5.
- **NEDEN:** Sahte/alakasız yorumu önlemek.

### Adım 10: Depolama (Storage) ve Push token
- **NE:** `S3_*` ayarları varsa fotoğraf yüklemek için **geçici yükleme adresi** üretir; ayar yoksa servis **kapalıdır** (`503 STORAGE_DISABLED`) ve uygulama yine çalışır. Push token: telefon adresini kaydeder (gerçek bildirim gönderimi yok).
- **NEDEN:** Opsiyonel özellik, zorunlu kurulum yaratmasın. Dosya sunucudan geçmediği için sunucu yorulmaz.

### Adım 11: Ortak (global) özellikler
| Özellik | NE | NEDEN |
|---|---|---|
| Hata filtresi | Hep `{ "error", "code" }` | İstemci hatayı tek biçimde işler |
| ValidationPipe (whitelist) | DTO'da olmayan alanlar atılır, geçersiz veri 400 | Kötü/fazla veri girmesin |
| CORS | Sadece izinli web adresleri | Başka siteler API'yi kullanmasın |
| Throttler | Dakikada istek sınırı; giriş/kayıt daha sıkı | Şifre deneme saldırısını yavaşlatır |
| Swagger | `/api` | Canlı, tıklanabilir doküman |
| `@@index` | Sık aranan sütunlara fihrist | Hız |

### Adım 12: Seed ve testler
- **Seed:** 4 rolden hesap, dersler, paketler, müsaitlik, tamamlanmış bir randevu + yorum. Tekrar çalıştırmak güvenli.
- **Birim testler (84):** çakışma (uç uca, kesişen), randevu kuralları, durum akışı, paket `kalanDers`, ödeme, auth (rotation, reuse), guard, hata filtresi, storage.
- **E2E (10):** uygulamayı gerçek veritabanıyla çalıştırıp temel akışlar.
- **Curl duman testi (86 kontrol):** `backend/scripts/smoke.sh`.
- **NEDEN:** Kuralları elle denemek yorucu ve unutulur; test her değişiklikte otomatik "hala çalışıyor mu?" der.

---

## 8. Client: istemciler (Başlık 5)

### 8.1 Mobil uygulama (`mobile/`)

| Rol | Sekmeler |
|---|---|
| Öğrenci | Eğitmen ara · Randevularım · Paketlerim · Yorumlarım · Daha fazla |
| Eğitmen | Müsaitlik · Randevular · Profil · Daha fazla |
| Veli | Çocuklarım · Randevular · Ödemeler · Daha fazla |
| Admin | Bilgi ekranı (admin işleri web'de) |

- **Giriş/Kayıt:** token'lar telefonun kasasında (**SecureStore**). Access token bitince **otomatik yenilenir**; kullanıcı fark etmez.
- **Offline cache:** veriler telefona kaydedilir. İnternet yokken en son bilinen liste görünür ve üstte sarı uyarı çıkar.
- **Cihaz örnekleri:** *Kamera/galeri* (expo-image-picker), *Konum* (expo-location), *Biyometrik* (expo-local-authentication). Hepsi "Daha fazla" sekmesinde.
- **Push iskeleti:** girişte izin ister, token'ı backend'e kaydeder.
- **NEDEN Expo?** Tek kodla Android ve iOS.
- **DÜRÜST NOT:** Bu ortamda telefon/emülatör yok. Kod `tsc` (tip kontrolü) ve `expo export` (paketleme) ile doğrulandı ama **cihazda çalıştırılıp denenmedi**.

### 8.2 Admin web paneli (`admin-web/`)
- **Giriş:** sadece Admin rolü girebilir. Token'lar **httpOnly çerezde**: sayfadaki JavaScript göremez (XSS'e karşı güvenli). Tarayıcı → Next.js → Backend şeklinde bir "aracı" (proxy) vardır; süre dolunca token'ı kendisi yeniler.
- **Sayfalar:** İstatistikler · Kullanıcılar (+rol değiştirme, silme) · Eğitmen Onayı · Randevular (durum değiştirme) · **Silinenler** (8 tür kaydı **geri al** / **kalıcı sil**).
- **NEDEN çerez?** Web'de token'ı `localStorage`'a koymak daha risklidir.

---

## 9. Integration: parçaları bağlamak (Başlık 6)

1. Backend `3000` (testte `3002`) portunda çalışır; Admin web `3200`.
2. Admin web, backend adresini `API_URL` ile bilir; mobil `EXPO_PUBLIC_API_URL` ile.
3. Backend `CORS_ORIGIN` ile web adresine izin verir.
4. Hepsi aynı veritabanını (backend üzerinden) kullanır: eğitmen mobilden müsaitlik girer, öğrenci görür; admin webden eğitmeni onaylar, öğrenciler görmeye başlar.

**Uçtan uca örnek akış:**
1. Eğitmen kayıt olur → Admin panelinde "Eğitmen Onayı"nda görünür → Admin onaylar.
2. Eğitmen mobilde müsaitlik ekler.
3. Öğrenci arar, saati seçer, randevu alır (durum: Bekliyor).
4. Eğitmen onaylar → Onaylandı. Ders olunca Tamamlandı.
5. Öğrenci yorum yazar.
6. Admin panelinde istatistikte görünür.

---

## 10. Deploy: yayına alma (Başlık 7)

- `backend/Dockerfile`, `admin-web/Dockerfile`, `docker-compose.yml`: tek komutla `db + backend + admin-web`.
- Açılışta backend otomatik `prisma migrate deploy` çalıştırır (tabloları kurar).
- **Ortam değişkenleri:** sırlar (JWT, veritabanı) koda değil `.env` dosyasına konur; `.env` Git'e **girmez**, `.env.example` örnek olarak girer.
- **DÜRÜST NOT:** Bu ortamda Docker çalışmadığı için imajlar **build edilmedi**. Dosyalar standart kalıplarla yazıldı; ilk çalıştırmada küçük düzeltme gerekebilir.
- Üretimde: güçlü `JWT_*` sırları, `COOKIE_SECURE=true` (https), `CORS_ORIGIN` düzeltmesi, `TRUST_PROXY=1` (Nginx arkasında).
- Nginx, SSL, yönetilen veritabanı, Vercel, EAS ve hata izleme eklentileri için **Bölüm 11** ve `docs/DEPLOY_REHBERI.md`.

---

## 11. Sonradan eklenenler (yol haritası tamamlama)

### 11.1 Playwright ile E2E testi (Admin web)
**NE?** "E2E" uçtan uca demek. Playwright gerçek bir Chrome açar, sayfaya yazar, düğmelere basar; biz de "şu yazı görünmeli" diye kontrol ederiz. Dosyalar: `admin-web/e2e/`.
**Hangi senaryolar?** (1) Admin girişi → panel, yanlış şifre, girişsiz erişim. (2) **Admin dışı rol (Öğrenci/Eğitmen) panele giremez.** (3) Eğitmen onayı. (4) Randevu: Bekliyor → Onayla → Tamamla (+ iptal). (5) Soft delete → Silinenler → geri al → kalıcı sil.
**NEDEN?** Birim testleri parçaları tek tek dener; E2E ise "ekran + backend + veritabanı birlikte çalışıyor mu?" sorusunu cevaplar.
**Nasıl çalıştırılır?** Kök README'deki "E2E ve çapraz platform testleri". `npx playwright install` gerekmez; bilgisayardaki Chrome kullanılır.

### 11.2 Çapraz platform testi
**NE?** `backend/scripts/cross-platform.sh`: Admin web'in kullandığı uçla (örn. eğitmeni onayla, randevuyu tamamla, sil) bir değişiklik yapar, **hemen ardından** mobilin kullandığı uçtan (öğrenci/eğitmen token'ı) okur ve değişikliği görür. Tersi de denenir (eğitmen mobilde onaylar → Admin web'de görünür).
**NEDEN?** Yol haritası "Web'de yapılan değişikliğin mobilde anında yansıdığını doğrula" diyor. Telefon ve web aynı backend'i kullandığı için değişiklik API'de anında görünür.
**Dürüst durum:** API katmanı ve Admin ekranı denendi. Mobil ekran cihazda denenmedi; mobil önbellek (30 sn) yüzünden ekran yeniden açılınca/çekip yenilenince güncellenir.

### 11.3 Maestro (mobil E2E akışları)
**NE?** `mobile/.maestro/*.yaml`: giriş, randevu al, eğitmen müsaitlik akışları. Maestro, telefonda/emülatörde "şuna dokun, şunu yaz, şu görünmeli" diyen bir araçtır.
**Dürüst durum:** **Çalıştırılamadı** (emülatör/cihaz ve Maestro yok). Dosyalar yazıldı, YAML olarak ayrıştırıldı; seçiciler cihazda denenmedi.

### 11.4 CI (GitHub Actions)
**NE?** `.github/workflows/ci.yml`. Kodu GitHub'a gönderince GitHub otomatik olarak derler, lint ve testleri çalıştırır (PostgreSQL ile): backend (build, lint, birim, e2e), admin web (lint, build), mobil (tsc). Playwright + çapraz platform testi ayrı ve opsiyonel bir iş.
**NEDEN?** "Bende çalışıyordu" sorununu bitirir; bozuk kod fark edilmeden ana dala girmez.
**Dürüst durum:** Dosya yazıldı ve YAML'ı doğrulandı; ama GitHub'da çalıştırılamadı.

### 11.5 Nginx ve üretim örneği
**NE?** Nginx, internetten gelen isteği karşılayıp doğru programa ileten bir "kapı görevlisi"dir. `deploy/nginx/default.conf` ve `docker-compose.prod.yml`: dışarıya sadece nginx açılır; veritabanı, backend ve admin web içeride gizli kalır. İki adres kullanılır: `admin.` (admin web) ve `api.` (mobilin bağlandığı backend). SSL (https) için Let's Encrypt örneği yorum satırı olarak durur. Nginx arkasında `TRUST_PROXY=1` verilir; yoksa backend herkesi tek kişi sanar ve hız sınırı herkesi engelleyebilir.
**Dürüst durum:** `nginx -t` ve yerel nginx ile vekil denemesi yapıldı; Docker olmadığı için compose dosyası çalıştırılamadı.

### 11.6 Wireframe
**NE?** Ekranların sade taslak çizimleri: mobil (giriş, eğitmen arama, randevu al, paketlerim, eğitmen müsaitlik) ve admin web (panel, eğitmen onayı, silinenler). Kullanıcı akışı diyagramı ve web-mobil persona farkı da var.
**Nerede?** `docs/WIREFRAME.md` ve `docs/wireframes/*.svg`. (Figma yerine elle çizilmiş SVG.)

### 11.7 Sentry (hata izleme)
**NE?** Uygulamada beklenmedik bir hata olunca bunu bir panelde toplayan hizmet; backend, admin web ve mobilde iskelet hazır.
**Nasıl?** `SENTRY_DSN` (mobilde `EXPO_PUBLIC_SENTRY_DSN`) verilirse açılır; verilmezse tamamen kapalıdır (hiçbir şey yüklenmez, hiçbir veri gitmez). Backend'de sadece 5xx hataları gönderilir.
**Dürüst durum:** Gerçek hesapla denenmedi; backend ve admin web için kapalı ve sahte DSN'li açılış, mobil için `tsc` denendi.

### 11.8 EAS Build hazırlığı (mobil dağıtım)
**NE?** `mobile/eas.json` (development / preview / production profilleri; production Android **.aab** üretir), `app.json` alanları ve `docs/EAS_BUILD_ADIM_ADIM.md` (hesap açma, `eas login`, `eas build`, TestFlight ve Play Console notları).
**Dürüst durum:** Hesap olmadığı için hiçbir derleme **çalıştırılmadı**.

### 11.9 Deploy rehberi
**NE?** `docs/DEPLOY_REHBERI.md`: çok basit anlatımla backend'i VPS/Render'a Docker ile kurma, Nginx + Let's Encrypt SSL, yönetilen PostgreSQL seçenekleri ve `DATABASE_URL` değiştirme, düzenli yedek (`pg_dump` + cron), admin web'i Vercel'e GitHub ile otomatik yayınlama, üretim `.env` kontrol listesi ve duman testi listesi.
**Dürüst durum:** Hiçbir gerçek hesap/anahtar yoktur (yer tutucular); adımlar canlıda **denenmedi**.

---

## 12. Sık karşılaşılan sorular

| Soru | Cevap |
|---|---|
| "Token geçersiz" alıyorum | Access token 15 dk yaşar. Mobil/web otomatik yeniler; elle denerken `/auth/refresh` kullanın. |
| Çok fazla istek (429) | Giriş/kayıt dakikada 10 ile sınırlı. Testte `AUTH_THROTTLE_LIMIT` büyütülebilir. |
| Eğitmeni göremiyorum | Admin onaylamamıştır (Admin panelinde "Eğitmen Onayı"). |
| Randevu "dolu" diyor | O saat başka randevuyla çakışıyor ya da müsaitlik dışında. |
| Sildim ama veritabanında duruyor | Soft delete: `deletedAt` dolu. "Silinenler"den geri alınır veya kalıcı silinir. |
| Hard delete 409 veriyor | Kayda bağlı başka kayıtlar var (örn. randevusu olan eğitmen). Önce onları kaldırın. |

---

# 13. VİDEO AKIŞI (kod okumadan, ~8-10 dakika)

Hedef: Sadece **ekranları** gösterip anlatmak. Hazırlık: backend açık, `npm run seed` yapılmış, Admin web `http://localhost:3200`, Swagger `http://localhost:<port>/api`.

### Sahne 1: Proje yapısı (1 dk)
- Dosya gezgininde 3 klasörü göster: `backend`, `mobile`, `admin-web`; yanında `docs` ve `docker-compose.yml`.
- **Söyle:** "Bir backend ve iki istemci var: mobil ve admin paneli. Veritabanı PostgreSQL. Backend katmanlı: Controller, Service, Repository. Kod özelliğe göre klasörlere ayrılmış: bookings, payments, packages gibi."
- `backend/src` içindeki klasör isimlerini göstermek yeterli, dosya açmaya gerek yok.
- `docs/ERD.dbml` içeriğini dbdiagram.io'da çizdirip tabloları göster (User, TutorProfile, Booking, Package...).

### Sahne 2: Swagger (2 dk)
1. Tarayıcıda `/api` aç. **Söyle:** "Bu API'nin canlı dokümanı. Gruplar: auth, users, bookings, packages..."
2. `POST /auth/login` → **Try it out** → `admin@tutoring.test` / `Test1234!` → Execute. Cevapta `accessToken` ve `refreshToken` görünür. **Söyle:** "Access 15 dakika, refresh 7 gün."
3. Sağ üstte **Authorize**'a access token'ı yapıştır.
4. `GET /stats` çalıştır → sayılar gelir.
5. **Rol denemesi:** çıkış yap (Authorize → Logout), `ogrenci@tutoring.test` ile giriş yap, token'ı koy, `GET /users` dene → **403 Forbidden**, cevap `{ "error": "...", "code": "FORBIDDEN" }`. **Söyle:** "Öğrenci admin ucuna giremez; hata hep aynı biçimde."
6. İsteğe bağlı: öğrenciyle `POST /bookings` → çakışan saatle dene → `409 BOOKING_OVERLAP`.

### Sahne 3: Admin Panel (2,5 dk)
1. `http://localhost:3200` → `admin@tutoring.test` ile giriş. (Öğrenci hesabıyla deneyip "sadece Admin" uyarısını göstermek güzel olur.)
2. **İstatistikler:** kartlar, rol ve randevu durumu çubukları.
3. **Eğitmen Onayı:** "Onay bekleyenler" → *Bekleyen Hoca* → **Onayla**. **Söyle:** "Onaylanmayan eğitmen öğrencilere görünmez."
4. **Randevular:** filtre düğmeleri; bir "Bekliyor" randevuyu **Onayla**, sonra **Tamamla**.
5. **Kullanıcılar:** arama, rol filtresi.

### Sahne 4: Roller (1,5 dk)
- Kullanıcılar sayfasında bir kullanıcının rolünü açılır listeden değiştir (onay kutusu çıkar). **Söyle:** "Dört rol var: Öğrenci, Eğitmen, Veli, Admin. Rol değişince kullanıcının yenileme bileti iptal olur, yeniden giriş yapması gerekir."
- Kendi rolünü değiştirmeyi dene → hata ("Kendi rolünüzü değiştiremezsiniz"). Son Admin koruması da aynı mantıkta.
- Kök `README.md`'deki **rol matrisi** tablosunu göster.
- (Opsiyonel, telefon varsa) mobilde öğrenci ve eğitmen sekmelerinin farklı olduğunu göster.

### Sahne 5: Soft delete / Hard delete (2 dk)
1. **Kullanıcılar** sayfasında bir test kullanıcısını **Sil**. **Söyle:** "Bu soft delete. Kayıt gitmedi, sadece işaretlendi."
2. Listeden kayboldu. **Silinenler** sayfasına geç → *Kullanıcılar* sekmesi → kayıt orada.
3. **Geri al** → Kullanıcılar sayfasında tekrar görünür. **Söyle:** "Yanlışlıkla silmeyi geri alabiliyoruz."
4. Tekrar sil → **Silinenler** → **Kalıcı sil** → onayla. **Söyle:** "Bu hard delete. Veritabanından tamamen gitti, geri dönüşü yok, sadece Admin yapabilir."
5. Swagger'da aynı üçlüyü göster: `DELETE /subjects/{id}`, `GET /subjects/deleted`, `PATCH /subjects/{id}/restore`, `DELETE /subjects/{id}/hard`. Öğrenci/eğitmen token'ıyla `/hard` → 403.
6. **Söyle:** "Aynı kural kullanıcı, ders, paket, randevu, yorum, müsaitlik, profil... tüm modüllerde aynı."

### Kapanış (30 sn)
- Testleri göster: terminalde `npm test` (84 test geçti), `bash scripts/cross-platform.sh` (web'de değişiklik → mobil ucunda anında görünür) ve `admin-web`'de `npm run test:e2e` (Playwright, tarayıcı kendi kendine tıklar).
- Dürüstçe söyle: Docker, Maestro, EAS derlemesi, Vercel ve gerçek yayın denenmedi; mobil cihazda çalıştırılmadı.
