// Senaryo 1 ve 2: admin girişi, yanlış şifre, girişsiz erişim, Admin dışı rolün reddi.
import { test, expect } from "@playwright/test";
import { KULLANICI, SIFRE, adminGirisi } from "./yardimci";

test("Admin girişi: giriş formu -> İstatistikler paneli, çıkış -> /login", async ({ page }) => {
  await adminGirisi(page);
  const menu = page.getByRole("navigation");
  for (const ad of ["Kullanıcılar", "Eğitmen Onayı", "Randevular", "Silinenler"]) {
    await expect(menu.getByRole("link", { name: ad })).toBeVisible();
  }
  await expect(page.getByText("Admin Yönetici")).toBeVisible(); // kenar çubuğundaki kullanıcı adı
  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("Yanlış şifre: hata gösterilir, panele girilmez", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-posta").fill(KULLANICI.admin.email);
  await page.getByLabel("Şifre").fill("yanlis-sifre");
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByText("Email veya şifre hatalı.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("Girişsiz kullanıcı korumalı sayfaya gidemez: /login'e yönlenir", async ({ page }) => {
  for (const yol of ["/", "/users", "/tutors", "/bookings", "/trash"]) {
    await page.goto(yol);
    await expect(page).toHaveURL(/\/login$/);
  }
});

// Panel sadece Admin içindir: Öğrenci ve Eğitmen doğru şifreyi bilse bile reddedilir (403) ve oturum açılmaz.
for (const rol of ["ogrenci", "egitmen"] as const) {
  test(`Admin dışı rol (${rol}) panele giremez`, async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-posta").fill(KULLANICI[rol].email);
    await page.getByLabel("Şifre").fill(SIFRE);
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.getByText("Bu panel sadece Admin rolü içindir.")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    // Oturum çerezi verilmemiş olmalı; korumalı sayfa hâlâ /login'e atar
    const cerezler = await page.context().cookies();
    expect(cerezler.find((c) => c.name === "tutoring_rt")).toBeUndefined();
    await page.goto("/bookings");
    await expect(page).toHaveURL(/\/login$/);

    // API köprüsü de oturumsuz isteği reddeder
    const r = await page.request.get("/api/proxy/users");
    expect(r.status()).toBe(401);
  });
}
