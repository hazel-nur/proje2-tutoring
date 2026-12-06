// Senaryo 5: Tablo / Kart görünümü (geniş ekranda tablo, dar ekranda kart, elle değiştirme)
import { test, expect } from "@playwright/test";
import { adminGirisi } from "./yardimci";

test("Geniş ekranda tablo, Kart düğmesiyle kart görünümü, geri Tablo", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await adminGirisi(page);
  await page.getByRole("navigation").getByRole("link", { name: "Kullanıcılar" }).click();
  await expect(page.locator("table")).toBeVisible();
  await page.getByRole("button", { name: "Kart", exact: true }).click();
  await expect(page.getByTestId("kart-gorunumu")).toBeVisible();
  await expect(page.locator("table")).toHaveCount(0);
  await page.getByRole("button", { name: "Tablo", exact: true }).click();
  await expect(page.locator("table")).toBeVisible();
});

test("Dar ekranda kart görünümü kendiliğinden açılır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await adminGirisi(page);
  await page.goto("/users");
  await expect(page.getByTestId("kart-gorunumu")).toBeVisible();
});
