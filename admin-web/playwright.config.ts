// Playwright ayarı (uçtan uca / E2E testleri).
// E2E testi = gerçek tarayıcıyı açıp sanki bir insan gibi sayfada tıklamak.
//
// ÖNEMLİ: Bu ayar sunucuları KENDİSİ başlatmaz. Önce backend (3002) ve admin-web (3200) çalışıyor olmalı
// (adımlar için kök README'deki "E2E testleri (Playwright)" bölümüne bakın).
import { defineConfig } from "@playwright/test";

// Web adresi. Değiştirmek istersen: E2E_BASE_URL=http://localhost:3200
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3200";

// Tarayıcı: `npx playwright install` ÇALIŞTIRMAYA GEREK YOK.
// Bilgisayarındaki Chrome/Chromium'u kullanırız.
//  - CHROME_PATH verilirse o dosya kullanılır (örn. /usr/bin/google-chrome)
//  - verilmezse Playwright yüklü "Google Chrome"u kendisi bulur (channel: "chrome")
const chromePath = process.env.CHROME_PATH;

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  // Testler veritabanını paylaştığı için sırayla (tek tek) çalışır
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    locale: "tr-TR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: {
      ...(chromePath ? { executablePath: chromePath } : {}),
      // Root kullanıcı / konteyner (CI, Docker) içinde Chrome'un sandbox'ı çalışmaz
      args: process.env.CI || process.env.E2E_NO_SANDBOX ? ["--no-sandbox"] : [],
    },
    ...(chromePath ? {} : { channel: "chrome" }),
  },
});
