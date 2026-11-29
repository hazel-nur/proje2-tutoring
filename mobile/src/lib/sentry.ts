// Sentry (hata izleme) iskeleti - MOBİL.
// EXPO_PUBLIC_SENTRY_DSN YOKSA bu dosya hiçbir şey yapmaz: Sentry paketi çalıştırılmaz, hiçbir veri gönderilmez.
// DSN VARSA uygulama açılırken Sentry başlar; yakalanmayan JS hataları otomatik gönderilir.
// Not: EXPO_PUBLIC_ ile başlayan değişkenler derleme anında koda gömülür (bkz. mobile/.env.example).
let basladi = false;

export function initSentry() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn || basladi) return; // kapalı
  basladi = true;
  try {
    // require, sadece DSN varsa çalışır (paket DSN'siz hiç yüklenmez)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Sentry = require('@sentry/react-native') as typeof import('@sentry/react-native');
    Sentry.init({
      dsn,
      environment: process.env.EXPO_PUBLIC_APP_ENV ?? (__DEV__ ? 'development' : 'production'),
      // Performans izleme kapalı; sadece hatalar.
      tracesSampleRate: 0,
    });
  } catch {
    // Sentry başlatılamazsa uygulama yine de açılmalı
    basladi = false;
  }
}
