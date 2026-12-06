// Tarayıcı tarafı Sentry. NEXT_PUBLIC_SENTRY_DSN YOKSA hiçbir şey yapılmaz ve Sentry kodu yüklenmez (kapalı).
// Not: NEXT_PUBLIC_ ile başlayan değişkenler build sırasında koda gömülür; DSN'i build'den ÖNCE verin.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  import("@sentry/nextjs").then((Sentry) => Sentry.init({ dsn, tracesSampleRate: 0 }));
}
