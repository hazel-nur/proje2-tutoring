// Sentry (hata izleme) iskeleti.
// SENTRY_DSN ortam değişkeni YOKSA bu dosya hiçbir şey yapmaz: Sentry paketi bile yüklenmez.
// SENTRY_DSN VARSA uygulama açılırken Sentry başlar ve beklenmeyen (5xx) hatalar Sentry'ye gönderilir.
type SentryModul = typeof import('@sentry/node');

let sentry: SentryModul | null = null;

export async function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return; // kapalı
  sentry = await import('@sentry/node');
  sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    // Performans izleme kapalı; sadece hatalar. İstersen SENTRY_TRACES_SAMPLE_RATE=0.1 ver.
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0),
  });
}

// Sentry kapalıysa hiçbir şey yapmaz
export function hatayiSentryyeGonder(hata: unknown) {
  sentry?.captureException(hata);
}
