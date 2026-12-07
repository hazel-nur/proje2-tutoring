# EAS Build adım adım (mobil uygulamayı yayına hazırlama)

> **DÜRÜST NOT:** Bu belge ve `mobile/eas.json` **yazıldı ama ÇALIŞTIRILMADI.** Bunun için bir Expo hesabı, (iOS için) Apple
> Developer hesabı ve (Android mağaza için) Google Play Console hesabı gerekir; bu ortamda hiçbirine erişim yok.
> Aşağıdaki komutlar Expo'nun resmi akışına göre yazıldı; ilk denemede küçük farklar çıkabilir. `eas.json` dosyasının
> JSON söz dizimi doğrulandı, EAS'ın kendisiyle doğrulanmadı. **Hiçbir gerçek hesap, anahtar ya da şifre bu repoda yoktur;
> `ORNEK-...` ve `YER_TUTUCU` gibi yazılar sizin dolduracağınız yerlerdir.**

## EAS nedir, neden gerekli?

- **Expo Go** ile telefonda denemek geliştirme içindir. Mağazaya yüklenecek gerçek uygulama dosyası (**Android: `.aab`**, **iOS: `.ipa`**) gerekir.
- **EAS Build**, bu dosyayı Expo'nun bulut bilgisayarlarında üretir. iOS dosyasını üretmek için normalde Mac gerekir; EAS ile Mac'e gerek kalmaz.
- **EAS Submit**, üretilen dosyayı mağazaya (Play Console / TestFlight) yükler.

## `eas.json` içindeki 3 profil

| Profil | Ne için? | Çıktı | API adresi (örnek) |
|---|---|---|---|
| `development` | Geliştirme: kod değişince telefonda hemen görmek (development build) | Android `.apk`, iOS simülatör | `http://10.0.2.2:3000` (Android emülatörden bilgisayara) |
| `preview` | Arkadaşa / hocaya telefonda deneme için (mağazasız) | Android `.apk` (dahili dağıtım) | `https://api-test.ORNEK-ALAN-ADI.com` |
| `production` | Mağaza sürümü | Android **`.aab`** (app-bundle), iOS `.ipa` | `https://api.ORNEK-ALAN-ADI.com` |

**NEDEN `.aab`?** Google Play yeni uygulamalarda `.apk` yerine `.aab` ister; Play her telefona uygun küçük paketi kendisi üretir.
**NEDEN API adresi `eas.json` içinde?** `EXPO_PUBLIC_API_URL`, uygulama derlenirken koda gömülür. Telefondaki uygulama
`localhost`'a ulaşamaz; internetteki gerçek (https) backend adresini bilmesi gerekir.
> `EXPO_PUBLIC_` ile başlayan her değer uygulamanın içine gömülür ve herkes okuyabilir. **Sır (şifre, JWT anahtarı) asla koymayın.**
> Sentry DSN gizli sayılmaz, koyabilirsiniz.

## Adım 0: Önkoşullar (hesaplar)

| Hesap | Ne için | Maliyet (yaklaşık, güncelini kontrol edin) |
|---|---|---|
| **Expo hesabı** (expo.dev) | EAS Build kullanmak | Ücretsiz plan var (derleme kotası sınırlı, sıra bekleyebilir) |
| **Google Play Console** | Android mağazası | Tek seferlik küçük bir kayıt ücreti |
| **Apple Developer Program** | iOS / TestFlight | Yıllık ücret |

Sadece deneme ve teslim için **Android `preview` (.apk)** yeterlidir: Apple/Google hesabı gerektirmez, dosyayı telefona atıp kurarsınız.

## Adım 1: Araçları kur ve giriş yap

```bash
cd mobile
npm ci
npm install -g eas-cli      # ya da her komutun başına "npx eas-cli" yazın
eas login                   # Expo hesabınızın e-posta/şifresiyle giriş (şifre bu repoya yazılmaz)
eas whoami                  # doğru hesaba girdiniz mi?
```
**NEDEN?** EAS komutları hangi hesaba derleme yaptıracağını bilmek zorunda.

## Adım 2: Projeyi EAS'a bağla

```bash
eas init                    # Expo'da proje oluşturur ve app.json içine "extra.eas.projectId" ekler
```
**NEDEN?** Derlemenin hangi projeye ait olduğunu belirleyen kimlik bu `projectId`'dir (commit edilebilir, gizli değildir).

## Adım 3: `app.json` alanlarını kendinize göre düzenleyin

| Alan | Şimdiki değer | Ne yapmalı? |
|---|---|---|
| `expo.name`, `expo.slug` | Tutoring, tutoring-mobile | İstediğiniz uygulama adı |
| `expo.version` | 1.0.0 | Kullanıcıya görünen sürüm |
| `ios.bundleIdentifier` | `com.example.tutoring` | **Değiştirin** (örn. `com.sizinadiniz.tutoring`). Mağazada benzersiz olmalı, sonradan değişmez |
| `android.package` | `com.example.tutoring` | **Değiştirin** (aynı mantık) |
| `ios.buildNumber` / `android.versionCode` | 1 / 1 | Her mağaza yüklemesinde artmalı. `eas.json`'da `autoIncrement` + `appVersionSource: remote` olduğu için EAS bunu kendisi artırır |
| `ios.infoPlist` açıklamaları | Kamera, galeri, konum, Face ID metinleri | Mağaza incelemesi bu metinlere bakar; neden izin istediğinizi doğru anlatın |
| `ios.config.usesNonExemptEncryption` | `false` | Uygulama özel şifreleme kullanmıyorsa `false` (TestFlight'ta "şifreleme" sorusunu atlatır) |

`.maestro/` akışlarındaki `appId` de `com.example.tutoring`'dir; paket adını değiştirirseniz orada da değiştirin.

## Adım 4: Backend adresini ayarlayın

`mobile/eas.json` içinde `ORNEK-ALAN-ADI.com` geçen yerleri gerçek (**https**) API adresinizle değiştirin.
Backend'in internette olması gerekir: `docs/DEPLOY_REHBERI.md`. Android 9+ ve iOS, düz `http://` adreslerine varsayılan olarak izin vermez; üretimde **https** kullanın.

## Adım 5: Android derlemesi

```bash
# Telefonda hızlı denemek için (.apk):
eas build --platform android --profile preview

# Mağaza için (.aab):
eas build --platform android --profile production
```
- İlk çalıştırmada EAS **keystore** (uygulama imza anahtarı) üretmeyi önerir: "Generate new keystore" deyin. EAS saklar.
  **NEDEN önemli?** Uygulamayı hep aynı anahtarla imzalarsınız; anahtar kaybolursa mağazadaki uygulamayı güncelleyemezsiniz. (`eas credentials` ile yönetilir.)
- Derleme bulutta sürer (dakikalar, ücretsiz planda sıra beklenebilir). Bitince bir **indirme bağlantısı** verir; `.apk`'yı telefona atıp kurabilirsiniz.

## Adım 6: iOS derlemesi

```bash
eas build --platform ios --profile production
```
- Apple Developer hesabı ister. EAS sertifika ve provisioning profile'ı sizin yerinize üretebilir (Apple kimliğinizle giriş istenir; şifre ve iki adımlı doğrulama kodu sizde kalır).
- Gerçek iPhone'a doğrudan kurmak için (`preview` iOS) cihaz kaydı (`eas device:create`) gerekir; bu yüzden iOS'ta genelde TestFlight kullanılır.

## Adım 7: Mağazaya gönderme

### Google Play (Android)
1. [Play Console](https://play.google.com/console)'da hesap açın, **"Uygulama oluştur"** deyin (ad, dil, ücretsiz/ücretli).
2. **Store listing** (açıklama, ekran görüntüleri, simge), **gizlilik politikası bağlantısı**, **içerik derecelendirmesi** ve **veri güvenliği** formlarını doldurun.
   Uygulama kamera/konum/biyometrik izinleri kullandığı için bunların **neden** gerektiğini yazmanız beklenir.
3. İlk `.aab` dosyasını Play Console'dan **elle** (Testing > Internal testing > Create release) yükleyin. Google ilk yüklemeyi API ile kabul etmez.
4. Sonraki sürümlerde otomatik gönderim: `eas submit --platform android --profile production` (Google'dan bir **servis hesabı anahtarı (JSON)** gerekir; bu dosya **gizlidir, repoya koymayın**).
5. Önce **Internal testing** (en fazla 100 test kullanıcısı, inceleme çok hızlı), sonra Closed/Open testing, en sonda **Production** sürümü. Yeni kişisel hesaplarda Google, production'dan önce belirli sayıda test kullanıcısıyla belirli gün test şartı koyabilir; güncel kuralı Play Console'da kontrol edin.

### TestFlight (iOS)
1. [App Store Connect](https://appstoreconnect.apple.com)'te **"Yeni uygulama"** oluşturun (bundle id, ad, SKU). Çıkan **Apple ID (sayı)** değerini `eas.json > submit > production > ios > ascAppId` alanına yazın.
2. `eas submit --platform ios --profile production` (ya da `eas build ... --auto-submit`). Dosya App Store Connect'e yüklenir; Apple işleme sürer (genelde dakikalar-saat).
3. **TestFlight** sekmesinde: önce **Dahili test** (ekibinizdeki en fazla 100 kişi, inceleme yok), sonra **Harici test** (Apple'ın kısa bir "beta incelemesi" olur).
4. Test kullanıcılarına TestFlight uygulamasıyla davet gelir.
5. App Store'a yayın için ayrıca **App Review** (inceleme) gerekir: ekran görüntüleri, gizlilik politikası ve **demo hesap** (inceleyici girebilsin: örn. öğrenci hesabı) vermelisiniz.

## Adım 8: Mağaza onayına hazırlık kontrol listesi

- [ ] `bundleIdentifier` / `package` değiştirildi (`com.example` kalmadı).
- [ ] API adresi https ve backend internette çalışıyor (smoke test: `docs/DEPLOY_REHBERI.md`).
- [ ] Gizlilik politikası sayfası var (kullanıcı verisi, konum, kamera, push token'ın nasıl kullanıldığı).
- [ ] İzin metinleri (kamera, galeri, konum, Face ID) anlamlı.
- [ ] Demo hesap hazır (inceleyici için), **gerçek kullanıcı verisi içermiyor**.
- [ ] Ödeme **simülasyondur**: mağaza incelemesinde "gerçek ödeme yok, demo" diye belirtin; gerçek ödeme eklenirse Apple/Google'ın uygulama içi satın alma kuralları (dijital ürün/hizmet için) ayrıca incelenmelidir.
- [ ] Push bildirimi: şu an sadece **token kaydı iskeleti** var. Gerçek bildirim için Android'de FCM, iOS'ta APNs anahtarı gerekir (`eas credentials`); Expo Go'da (SDK 53+) uzaktan push çalışmaz, development/production build gerekir.
- [ ] Simge ve açılış görseli (`mobile/assets/`) son hâlinde.

## Adım 9 (isteğe bağlı): Sentry ile hata izleme

Kod hazırdır (`mobile/src/lib/sentry.ts`) ve **varsayılan olarak kapalıdır**. Açmak için:
1. sentry.io'da (ücretsiz plan var) bir **React Native** projesi açın, **DSN** adresini kopyalayın.
2. `mobile/eas.json` içinde ilgili profilin `env` bölümüne `"EXPO_PUBLIC_SENTRY_DSN": "https://...@....ingest.sentry.io/..."` ekleyip yeniden derleyin.
3. (Kaynak haritası yükleme için Sentry'nin Expo eklentisi ve bir auth token gerekir; bu iskelette **yapılmadı**. Hata kayıtları minify edilmiş satır numaralarıyla görünür.)

**Dürüst durum:** Sentry'ye gerçek hesapla olay gönderilmedi; mobilde DSN'siz durumun `tsc` ve paketleme ile bozulmadığı doğrulandı, cihazda denenmedi.

## Sık sorunlar

| Sorun | Çözüm |
|---|---|
| "Bundle identifier is already in use" | Başka biri bu kimliği almış. `com.example...` yerine kendi alan adınızı kullanın |
| Derleme `npm ci` aşamasında patlıyor | Yerelde `cd mobile && npm ci && npx tsc --noEmit` temiz çalışıyor mu bakın; `package-lock.json` commit edilmiş olmalı |
| Uygulama açılıyor ama giriş "ağ hatası" veriyor | `EXPO_PUBLIC_API_URL` yanlış / backend kapalı / http kullanılıyor. Derleme sırasında gömülür; değiştirince **yeniden derleyin** |
| iOS'ta "Missing compliance" | `ios.config.usesNonExemptEncryption: false` ayarlıdır; yine de çıkarsa App Store Connect'te şifreleme sorusunu yanıtlayın |
