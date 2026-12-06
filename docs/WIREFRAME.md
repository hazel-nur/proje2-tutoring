# Wireframe (ekran taslakları)

**Wireframe nedir?** Programın ekranlarının "karton maket" gibi çizilmiş sade hali. Renk, süs yok; sadece
"hangi şey nerede duruyor, hangi düğme ne işe yarıyor" gösterilir. Kod yazmadan önce (ya da sonra, anlatmak için)
çizilir.

Bu klasördeki çizimler (`docs/wireframes/*.svg`) gerçek arayüzlerin sadeleştirilmiş halidir:

- **Mobil (Expo)** ekranları: `m1` … `m5` (telefon çerçevesi içinde)
- **Admin web (Next.js)** ekranları: `w1` … `w3` (bilgisayar ekranı)

SVG dosyalarını tarayıcıda açarak veya GitHub'da tıklayarak görebilirsiniz. Turuncu daireli numaralar aşağıdaki
açıklamalara karşılık gelir.

> Not: Bunlar elle (kodla) çizilmiş taslaklardır; Figma gibi bir tasarım aracında hazırlanmadı (hocanın yol haritası
> "Figma veya benzeri" diyor; SVG'yi "benzeri" olarak kabul ettik). Gerçek ekranlar bunlara çok benzer ama piksel piksel
> aynı değildir; ekranlardaki örnek isimler seed verisinden alınmıştır.

---

## Web ve mobil kullanıcısı aynı kişi değil (persona farkı)

Hocanın sorusu: *"Web kullanıcısı ile mobil kullanıcının kullanım senaryoları aynı mı, ayrışıyor mu?"*
Bu projede **ayrışıyor**, ve ekranlar bu yüzden farklı:

| | **Mobil uygulama** | **Admin web paneli** |
|---|---|---|
| Kim kullanır? | Öğrenci, Eğitmen, Veli | Sadece Admin (platformu işleten kişi) |
| Nerede, ne zaman? | Yolda, derse girmeden önce, günde birkaç kez, kısa süreli | Masa başında, uzun oturumla |
| Temel iş | **Hızlı tüketim:** eğitmen bul, boş saati seç, randevu al, kalan dersi gör, müsaitlik gir | **Veri girişi ve yönetim:** eğitmeni onayla, randevu durumunu yönet, kullanıcı/rol, silinenleri geri al, istatistik |
| Ekran tipi | Tek sütun, büyük dokunma alanları, alt sekmeler (tab bar) | Yan menü, tablo, filtre düğmeleri, birden çok kart yan yana |
| Cihaz özellikleri | Kamera, konum, biyometrik giriş, push bildirimi, internet yokken önbellekten okuma | Yok (tarayıcı yeterli) |
| Oturum | Token telefonun kasasında (SecureStore) | Token httpOnly çerezde (JavaScript göremez) |
| Rol sayısı | 3 rol, her rolün **farklı sekmeleri** var | 1 rol (Admin başka rolü içeri almaz) |

Kısacası: mobil, "**işimi hızlıca hallet**" ekranıdır; web, "**sistemi yönet**" ekranıdır. İkisi aynı backend'e bağlıdır, bu yüzden
birinde yapılan değişiklik diğerinde görünür (bkz. `backend/scripts/cross-platform.sh`).

---

# A) Mobil ekranlar

## M1) Giriş — `m1-giris.svg`

![Giriş](wireframes/m1-giris.svg)

**Ne işe yarar?** Kullanıcı kimliğini kanıtlar. Girişsiz kimse başka ekranı göremez (otomatik buraya yönlenir).

1. **E-posta** kutusu.
2. **Şifre** kutusu.
3. **Giriş yap** düğmesi. Yanlış şifrede kırmızı hata yazısı çıkar. Girince kullanıcı **rolüne göre** kendi sekmelerine gider.
4. **Kayıt ol** bağlantısı (rol seçilerek kayıt; Admin olarak kayıt olunamaz).
5. **Demo hesaplar:** seed verisindeki hesapların hatırlatması. Admin mobilde yoktur; Admin web paneli kullanır.

## M2) Eğitmen arama — `m2-egitmen-arama.svg`

![Eğitmen arama](wireframes/m2-egitmen-arama.svg)

**Ne işe yarar?** Öğrencinin işi başlatan ekranı: doğru eğitmeni bulmak.

1. **Arama kutusu:** ad veya konuya göre.
2. **Ders filtreleri:** Tümü / Matematik / Fizik / İngilizce ...
3. **Eğitmen kartı:** ad, saatlik ücret, kısa tanıtım, dersleri, puan ve deneyim. Karta dokununca eğitmen detayı açılır (M3).
4. **Sadece onaylı eğitmenler görünür.** Admin onaylamadığı eğitmen (örn. Bekleyen Hoca) listede yoktur.

Alt sekmeler (öğrenci): Eğitmen ara · Randevularım · Paketlerim · Yorumlarım · Daha fazla.

## M3) Randevu al — `m3-randevu-al.svg`

![Randevu al](wireframes/m3-randevu-al.svg)

**Ne işe yarar?** Öğrenci bir eğitmenin boş saatinden randevu alır.

1. **Eğitmen bilgisi:** tanıtım, dersler, saatlik ücret.
2. **Müsait saatler:** eğitmenin müsaitlik aralığı 60 dakikalık parçalara bölünür; **dolu ve geçmiş saatler listelenmez**. Öğrenci bir saate dokunur.
3. **Seçim özeti:** seçilen gün/saat. Aktif paketi varsa "paketten düş" seçeneği çıkar (kalan ders 1 azalır).
4. **Randevu al:** randevu **Bekliyor** durumunda oluşur. Saat o sırada başkasına verildiyse "Bu saat aralığı dolu." (409) uyarısı çıkar.
5. **Yorumlar:** önceki öğrencilerin puan ve yorumları.

## M4) Paketlerim — `m4-paketlerim.svg`

![Paketlerim](wireframes/m4-paketlerim.svg)

**Ne işe yarar?** Ders paketlerini ve kalan ders hakkını gösterir.

1. **Aktif paket:** "4 / 5 ders kaldı". Her paketli randevuda 1 düşer, iptalde geri gelir.
2. **Ödeme bekleyen paket:** satın alındı ama henüz ödenmedi (aktif değil).
3. **Ödeme (SİMÜLASYON):** kart numarası yazılıp **öde**'ye basılır. `0000` ile biten kart reddedilir. Gerçek para çekilmez.
4. **Satın alınabilir paketler:** katalog ve **Satın al** düğmesi.

## M5) Eğitmen müsaitlik — `m5-egitmen-musaitlik.svg`

![Eğitmen müsaitlik](wireframes/m5-egitmen-musaitlik.svg)

**Ne işe yarar?** Eğitmen, öğrencilerin randevu alabileceği saatleri girer. (Eğitmenin sekmeleri öğrencinin sekmelerinden farklıdır: Müsaitlik · Randevular · Profil · Daha fazla.)

1. **Gün seçimi:** önümüzdeki 14 gün.
2. **Başlangıç / bitiş saati** (SS:DD).
3. **Müsaitlik ekle:** aynı eğitmenin başka müsaitliğiyle **çakışan aralık reddedilir** (`AVAILABILITY_OVERLAP`).
4. **Eklediklerim:** liste; içinde kaç randevu olduğu görünür. **Sil** (soft delete).

---

# B) Admin web ekranları

## W1) Panel (istatistikler) — `w1-panel.svg`

![Panel](wireframes/w1-panel.svg)

**Ne işe yarar?** Admin girişi sonrası ilk ekran: platformun genel durumu.

1. **Özet kartlar:** kullanıcı, eğitmen (kaçı onay bekliyor), randevu, gelir (simülasyon), aktif paket, yorum.
2. **Rollere göre kullanıcılar** çubuk grafiği.
3. **Randevu durumları** çubuk grafiği.
4. **Yan menü:** İstatistikler · Kullanıcılar · Eğitmen Onayı · Randevular · Silinenler. Sadece Admin girebilir; diğer roller giriş ekranında reddedilir.

## W2) Eğitmen onayı — `w2-egitmen-onayi.svg`

![Eğitmen onayı](wireframes/w2-egitmen-onayi.svg)

**Ne işe yarar?** Yeni kayıt olan eğitmen **onay bekler**; Admin kalite kontrolü yapıp onaylar.

1. **Filtre:** Onay bekleyenler / Onaylılar / Hepsi.
2. **Eğitmen kartı:** ad, e-posta, tanıtım, dersler, ücret, deneyim; durum rozeti (Onay bekliyor / Onaylı).
3. **Onayla / Onayı kaldır:** onaylanan eğitmen **anında** mobilde öğrencilere görünür ve randevu alabilir olur.
4. **Not kutusu:** bu davranışı doğrulayan test `backend/scripts/cross-platform.sh` ve Playwright `egitmen-onay.spec.ts`.

## W3) Silinenler — `w3-silinenler.svg`

![Silinenler](wireframes/w3-silinenler.svg)

**Ne işe yarar?** Soft delete ile silinmiş kayıtları geri getirir veya tamamen yok eder.

1. **Sekmeler:** kayıt türü (kullanıcı, ders, paket, eğitmen/öğrenci profili, randevu, yorum, müsaitlik).
2. **Liste:** silinen kayıtlar ve silinme zamanı.
3. **Geri al** = kayıt normal listeye (ve mobile) döner. **Kalıcı sil** = veritabanından tamamen silinir.
4. **Onay penceresi:** kalıcı silmeden önce "geri alınamaz" uyarısıyla tekrar sorar. İşlem sonrası yeşil bilgi çıkar.

(Randevular ve Kullanıcılar sayfalarındaki **Sil** düğmesi de soft delete yapar; kayıt buraya düşer.)

---

## Kullanıcı akışı

Aşağıdaki diyagram, dört rolün uygulamada izleyebileceği ana yolları ve iki istemcinin nasıl birbirine bağlandığını gösterir
(GitHub'da otomatik çizilir; çizilmiyorsa [mermaid.live](https://mermaid.live) sitesine yapıştırabilirsiniz).

```mermaid
flowchart TD
    subgraph MOBIL[Mobil uygulama]
      A[Giriş / Kayıt] --> R{Rol?}
      R -->|Öğrenci| S1[Eğitmen ara - sadece onaylılar]
      S1 --> S2[Eğitmen detayı: müsait saat seç]
      S2 --> S3[Randevu al -> BEKLİYOR]
      R -->|Öğrenci| P1[Paketlerim: satın al ve öde]
      P1 --> S2
      R -->|Eğitmen| E1[Müsaitlik ekle]
      R -->|Eğitmen| E2[Gelen randevular: onayla / iptal]
      R -->|Veli| V1[Çocuğumu veli koduyla bağla]
      V1 --> V2[Çocuğun randevuları ve ödemeler]
    end

    subgraph WEB[Admin web paneli]
      W0[Admin girişi - sadece Admin rolü] --> W1[İstatistikler]
      W0 --> W2[Eğitmen Onayı]
      W0 --> W3[Randevular: onayla / tamamla / iptal]
      W0 --> W4[Kullanıcılar ve roller]
      W0 --> W5[Silinenler]
      W5 -->|Geri al| W6[Kayıt listeye döner]
      W5 -->|Kalıcı sil| W7[Kayıt tamamen yok olur]
    end

    E1 --> S2
    S3 --> E2
    S3 --> W3
    E2 -->|ONAYLANDI| S4[Öğrenci mobilde görür]
    W3 -->|ONAYLANDI / TAMAMLANDI| S4
    S4 -->|ders tamamlandı| Y[Öğrenci yorum yazar]
    W2 -->|Onayla| S1
    W4 -.->|Sil: soft delete| W5
```

### Akışı kelimelerle okumak

1. Mobilde herkes **Giriş** ekranından başlar; rolüne göre kendi sekmelerini görür. Admin mobilde işlem yapmaz, web paneli kullanır.
2. **Eğitmen** kayıt olur → Admin web'de **Eğitmen Onayı**'nda onaylar → eğitmen **Eğitmen ara** listesinde görünür.
3. Eğitmen **Müsaitlik** ekler → Öğrenci **Müsait saat**ten **Randevu al** der (durum: Bekliyor).
4. Randevuyu Eğitmen (mobil) **ya da** Admin (web) onaylar → öğrenci değişikliği görür → ders bitince **Tamamlandı** → öğrenci **yorum** yazar.
5. **Silme:** Admin "Sil" der (soft delete) → kayıt **Silinenler**'e düşer ve mobil listelerinden kaybolur → Admin geri alır **ya da** kalıcı siler.
6. Admin olmayan biri web panele girmeye çalışırsa "Bu panel sadece Admin rolü içindir." uyarısını görür; API tarafında da `403` alır.
