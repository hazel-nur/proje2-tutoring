// Senaryo 4: randevu durumu: Bekliyor -> Onayla -> Tamamla (Admin panelinden). Her adımı öğrenci
// ve eğitmen token'ıyla (yani mobilin gördüğü uçtan) da doğrularız.
import { test, expect } from "@playwright/test";
import { adminGirisi, apiCagir, randevuUret, temizle, tokenAl, yeniKullanici, KULLANICI } from "./yardimci";

test("Randevu: Bekliyor -> Onayla -> Tamamla; öğrenci ve eğitmen anında görür", async ({ page, request }) => {
  const ad = `E2E Öğrenci ${Date.now()}`;
  const ogr = await yeniKullanici(request, ad, "Öğrenci");
  const adminToken = await tokenAl(request, KULLANICI.admin.email);
  const r = await randevuUret(request, ogr.token);

  // Mobilin "Randevularım" ekranının çağırdığı uç: GET /bookings (öğrenci / eğitmen token'ı)
  const durum = async (token: string) => {
    const liste = await apiCagir(request, "GET", "/bookings", token);
    expect(liste.status).toBe(200);
    return (liste.body as { id: string; durum: string }[]).find((b) => b.id === r.bookingId)?.durum;
  };

  try {
    expect(await durum(ogr.token)).toBe("pending");
    await adminGirisi(page);
    await page.getByRole("navigation").getByRole("link", { name: "Randevular" }).click();
    const satir = page.getByRole("row", { name: new RegExp(ad) });
    await expect(satir).toBeVisible();
    await expect(satir.getByText("Bekliyor")).toBeVisible();

    // Onayla
    await satir.getByRole("button", { name: "Onayla" }).click();
    await expect(satir.getByText("Onaylandı")).toBeVisible();
    expect(await durum(ogr.token)).toBe("confirmed"); // öğrenci (mobil) anında görür
    expect(await durum(r.egitmenToken)).toBe("confirmed"); // eğitmen (mobil) anında görür

    // Tamamla (Admin gelecekteki dersi de tamamlayabilir)
    await satir.getByRole("button", { name: "Tamamla" }).click();
    await expect(satir.getByText("Tamamlandı")).toBeVisible();
    await expect(satir.getByRole("button", { name: "Tamamla" })).toHaveCount(0);
    expect(await durum(ogr.token)).toBe("completed");

    // Tamamlanan derse öğrenci yorum yazabilir (mobilde "Yorum yaz" bunu çağırır)
    const yorum = await apiCagir(request, "POST", "/reviews", ogr.token, { bookingId: r.bookingId, puan: 5, yorum: "E2E" });
    expect(yorum.status).toBe(201);
  } finally {
    await temizle(request, adminToken, { bookingId: r.bookingId, availabilityId: r.availabilityId, kullaniciIdleri: [ogr.id] });
  }
});

test("Randevu: Bekliyor -> İptal; durum filtresi çalışır", async ({ page, request }) => {
  const ad = `E2E Öğrenci ${Date.now()}`;
  const ogr = await yeniKullanici(request, ad, "Öğrenci");
  const adminToken = await tokenAl(request, KULLANICI.admin.email);
  const r = await randevuUret(request, ogr.token);
  try {
    await adminGirisi(page);
    await page.getByRole("navigation").getByRole("link", { name: "Randevular" }).click();
    await page.getByRole("button", { name: "Bekliyor" }).first().click(); // filtre düğmesi
    const satir = page.getByRole("row", { name: new RegExp(ad) });
    await expect(satir).toBeVisible();
    await satir.getByRole("button", { name: "İptal" }).click();
    await expect(satir).toHaveCount(0); // "Bekliyor" filtresinde artık yok
    await page.getByRole("button", { name: "İptal", exact: true }).first().click(); // filtre: İptal (satır düğmelerinden önce gelir)
    await expect(page.getByRole("row", { name: new RegExp(ad) }).getByText("İptal")).toBeVisible();
  } finally {
    await temizle(request, adminToken, { bookingId: r.bookingId, availabilityId: r.availabilityId, kullaniciIdleri: [ogr.id] });
  }
});
