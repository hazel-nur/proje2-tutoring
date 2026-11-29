// Senaryo 5: soft delete -> Silinenler -> geri al -> tekrar sil -> kalıcı sil (hard delete).
import { test, expect } from "@playwright/test";
import { adminGirisi, apiCagir, randevuUret, temizle, tokenAl, yeniKullanici, KULLANICI } from "./yardimci";

test("Randevu: sil (soft) -> Silinenler -> geri al -> tekrar sil -> kalıcı sil", async ({ page, request }) => {
  const ad = `E2E Öğrenci ${Date.now()}`;
  const ogr = await yeniKullanici(request, ad, "Öğrenci");
  const adminToken = await tokenAl(request, KULLANICI.admin.email);
  const r = await randevuUret(request, ogr.token);
  const ogrenciGorur = async () => {
    const liste = await apiCagir(request, "GET", "/bookings", ogr.token); // mobil "Randevularım"
    return (liste.body as { id: string }[]).some((b) => b.id === r.bookingId);
  };

  // Admin panelindeki sil / kalıcı sil, tarayıcının onay penceresini (confirm) kullanır: kabul et
  page.on("dialog", (d) => void d.accept());

  try {
    await adminGirisi(page);
    const menu = page.getByRole("navigation");
    const satirAdi = new RegExp(ad);

    // --- 1) Randevu listesinde var; soft delete ---
    await menu.getByRole("link", { name: "Randevular" }).click();
    await expect(page.getByRole("row", { name: satirAdi })).toBeVisible();
    await page.getByRole("row", { name: satirAdi }).getByRole("button", { name: "Sil" }).click();
    await expect(page.getByRole("row", { name: satirAdi })).toHaveCount(0);
    expect(await ogrenciGorur()).toBe(false); // öğrenci (mobil) listesinden de kayboldu

    // --- 2) Silinenler > Randevular'da görünür; geri al ---
    await menu.getByRole("link", { name: "Silinenler" }).click();
    await page.getByRole("button", { name: "Randevular", exact: true }).click();
    const kayit = page.getByRole("listitem").filter({ hasText: ad });
    await expect(kayit).toBeVisible();
    await kayit.getByRole("button", { name: "Geri al" }).click();
    await expect(page.getByText("Kayıt geri alındı.")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: ad })).toHaveCount(0);

    // --- 3) Randevular listesinde yeniden var; öğrenci de yeniden görür ---
    await menu.getByRole("link", { name: "Randevular" }).click();
    await expect(page.getByRole("row", { name: satirAdi })).toBeVisible();
    expect(await ogrenciGorur()).toBe(true);

    // --- 4) Tekrar sil, bu sefer kalıcı sil (hard delete) ---
    await page.getByRole("row", { name: satirAdi }).getByRole("button", { name: "Sil" }).click();
    await expect(page.getByRole("row", { name: satirAdi })).toHaveCount(0);
    await menu.getByRole("link", { name: "Silinenler" }).click();
    await page.getByRole("button", { name: "Randevular", exact: true }).click();
    await page.getByRole("listitem").filter({ hasText: ad }).getByRole("button", { name: "Kalıcı sil" }).click();
    await expect(page.getByText("Kayıt kalıcı olarak silindi.")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: ad })).toHaveCount(0);

    // Hiçbir listede yok; API de 404 verir
    await menu.getByRole("link", { name: "Randevular" }).click();
    await expect(page.getByRole("heading", { name: "Randevular" })).toBeVisible();
    await expect(page.getByRole("row", { name: satirAdi })).toHaveCount(0);
    const tek = await apiCagir(request, "GET", `/bookings/${r.bookingId}`, adminToken);
    expect(tek.status).toBe(404);
  } finally {
    await temizle(request, adminToken, { bookingId: r.bookingId, availabilityId: r.availabilityId, kullaniciIdleri: [ogr.id] });
  }
});

test("Kullanıcı: sil (soft) -> giriş yapamaz -> Silinenler'den geri al -> girebilir", async ({ page, request }) => {
  const ad = `E2E Kullanıcı ${Date.now()}`;
  const k = await yeniKullanici(request, ad, "Öğrenci");
  const adminToken = await tokenAl(request, KULLANICI.admin.email);
  page.on("dialog", (d) => void d.accept());
  try {
    await adminGirisi(page);
    const menu = page.getByRole("navigation");
    await menu.getByRole("link", { name: "Kullanıcılar" }).click();
    await page.getByPlaceholder("Ad veya e-posta ara…").fill(ad);
    const satir = page.getByRole("row", { name: new RegExp(ad) });
    await expect(satir).toBeVisible();
    await satir.getByRole("button", { name: "Sil" }).click();
    await expect(satir).toHaveCount(0);

    const giris = await request.post(`${process.env.E2E_API_URL ?? "http://localhost:3002"}/auth/login`, {
      data: { email: k.email, sifre: "Test1234!" },
    });
    expect(giris.status()).toBe(401); // silinmiş kullanıcı giremez

    await menu.getByRole("link", { name: "Silinenler" }).click(); // varsayılan sekme: Kullanıcılar
    const kayit = page.getByRole("listitem").filter({ hasText: ad });
    await expect(kayit).toBeVisible();
    await kayit.getByRole("button", { name: "Geri al" }).click();
    await expect(page.getByText("Kayıt geri alındı.")).toBeVisible();

    const tekrar = await request.post(`${process.env.E2E_API_URL ?? "http://localhost:3002"}/auth/login`, {
      data: { email: k.email, sifre: "Test1234!" },
    });
    expect(tekrar.status()).toBe(200);
  } finally {
    await temizle(request, adminToken, { kullaniciIdleri: [k.id] });
  }
});
