// Next.js sunucu tarafı açılış kancası. SENTRY_DSN YOKSA hiçbir şey yüklenmez (tamamen kapalı).
import type { Instrumentation } from "next";

export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const Sentry = await import("@sentry/nextjs");
    Sentry.init({ dsn, environment: process.env.NODE_ENV, tracesSampleRate: 0 });
  }
}

// Sunucuda yakalanmayan hataları Sentry'ye gönderir (DSN yoksa boş geçer)
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!process.env.SENTRY_DSN) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
};
