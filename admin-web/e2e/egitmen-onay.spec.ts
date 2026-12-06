// Senaryo 3: yeni kayıt olan eğitmen "onay bekliyor"dur; Admin onaylayınca öğrenciye (mobil ucundan) görünür olur.
import { test, expect } from "@playwright/test";
import { adminGirisi, apiCagir, tokenAl, yeniKullanici, temizle, KULLANICI } from "./yardimci";

test("Eğitmen onayı: bekleyen -> Onayla -> öğrenciye görünür -> Onayı kaldır -> görünmez", async ({ page, request }) => {
  const ad = `E2E Hoca ${Date.now()}`;
  const hoca = await yeniKullanici(request, ad, "Eğitmen");
  const adminToken = await tokenAl(request, KULLANICI.admin.email);
  const ogrToken = await tokenAl(request, KULLANICI.ogrenci.email);
  const ogrenciGorur = async () => {
    // Mobil "Eğitmen ara" ekranının çağırdığı uç: sadece onaylı eğitmenler döner
    const r = await apiCagir(request, "GET", `/tutor-profiles?q=${encodeURIComponent(ad)}`, ogrToken);
    expect(r.status).toBe(200);
    return (r.body as { user: { ad: string } }[]).some((t) => t.user.ad === ad);
  };

  try {
    // Başta: öğrenci bu eğitmeni göremez
    expect(await ogrenciGorur()).toBe(false);

    await adminGirisi(page);
    await page.getByRole("navigation").getByRole("link", { name: "Eğitmen Onayı" }).click();
    // Varsayılan filtre "Onay bekleyenler": yeni eğitmen burada
    const kart = page.getByRole("row", { name: new RegExp(ad) });
    await expect(kart).toBeVisible();
    await expect(kart.getByText("Onay bekliyor")).toBeVisible();

    // Onayla -> bekleyenler listesinden kaybolur
    await kart.getByRole("button", { name: "Onayla" }).click();
    await expect(page.getByRole("row", { name: new RegExp(ad) })).toHaveCount(0);

    // "Onaylılar" filtresinde Onaylı rozetiyle durur
    await page.getByRole("button", { name: "Onaylılar" }).click();
    const onayli = page.getByRole("row", { name: new RegExp(ad) });
    await expect(onayli.getByText("Onaylı", { exact: true })).toBeVisible();

    // Çapraz platform: değişiklik, mobilin kullandığı uçtan hemen görünür
    expect(await ogrenciGorur()).toBe(true);

    // Onayı kaldır -> öğrenciden tekrar gizlenir
    await onayli.getByRole("button", { name: "Onayı kaldır" }).click();
    await expect(page.getByRole("row", { name: new RegExp(ad) })).toHaveCount(0);
    expect(await ogrenciGorur()).toBe(false);
  } finally {
    await temizle(request, adminToken, { kullaniciIdleri: [hoca.id] });
  }
});
