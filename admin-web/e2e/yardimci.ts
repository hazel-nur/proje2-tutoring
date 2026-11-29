// Testlerin ortak yardımcıları: giriş, backend'e doğrudan istek, test verisi üretme/temizleme.
//
// İki "kapı" kullanılır:
//  - Admin paneli (tarayıcı, port 3200): gerçek ekranda tıklarız.
//  - Backend'in kendisi (port 3002): mobil uygulamanın konuştuğu uçlar. Öğrenci / eğitmen token'ı ile
//    "mobil ne görürdü?" sorusunu cevaplarız (çapraz platform kontrolü).
import { expect, type APIRequestContext, type Page } from "@playwright/test";

// Backend adresi (mobil uygulamanın kullandığı API). Değiştirmek için: E2E_API_URL=http://localhost:3002
export const API = process.env.E2E_API_URL ?? "http://localhost:3002";

// Seed verisindeki örnek kullanıcılar (backend: npm run seed). Hepsinin şifresi aynı.
export const SIFRE = "Test1234!";
export const KULLANICI = {
  admin: { email: "admin@tutoring.test", ad: "Admin Yönetici" },
  ogrenci: { email: "ogrenci@tutoring.test", ad: "Ayşe Öğrenci" },
  egitmen: { email: "egitmen@tutoring.test", ad: "Zeynep Hoca" },
} as const;

// Admin panelinde giriş sayfasından formu doldurup giriş yapar.
export async function adminGirisi(page: Page) {
  await page.goto("/login");
  await page.getByLabel("E-posta").fill(KULLANICI.admin.email);
  await page.getByLabel("Şifre").fill(SIFRE);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByRole("heading", { name: "İstatistikler" })).toBeVisible();
}

// Tarayıcı penceresi açmadan backend'e giriş yapıp access token alır (mobil uygulamanın yaptığı gibi).
export async function tokenAl(request: APIRequestContext, email: string, sifre = SIFRE) {
  const r = await request.post(`${API}/auth/login`, { data: { email, sifre } });
  expect(r.status(), `giriş: ${email}`).toBe(200);
  return (await r.json()).accessToken as string;
}

// Backend'e Bearer token ile istek atar; { status, body } döner
export async function apiCagir(
  request: APIRequestContext,
  yontem: "GET" | "POST" | "PATCH" | "DELETE",
  yol: string,
  token: string,
  data?: unknown,
) {
  const r = await request.fetch(`${API}${yol}`, {
    method: yontem,
    headers: { Authorization: `Bearer ${token}` },
    ...(data !== undefined ? { data } : {}),
  });
  return { status: r.status(), body: await r.json().catch(() => null) };
}

// Her test kendi (benzersiz adlı) kullanıcısını üretir: böylece tablodaki satırı adıyla bulabiliriz
// ve seed verisi bozulmaz.
export async function yeniKullanici(request: APIRequestContext, ad: string, role: "Öğrenci" | "Eğitmen") {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@tutoring.test`;
  const r = await request.post(`${API}/auth/register`, { data: { ad, email, sifre: SIFRE, role } });
  expect(r.status(), `kayıt: ${ad}`).toBe(201);
  const body = await r.json();
  return { id: body.user.id as string, email, ad, token: body.accessToken as string };
}

// Seed eğitmeni (Zeynep Hoca) için çok ileri bir güne 1 saatlik müsaitlik ekler ve o saate
// öğrenci adına randevu alır (mobilin "randevu al" ekranının yaptığı çağrı). Çakışırsa başka gün dener.
export async function randevuUret(request: APIRequestContext, ogrenciToken: string) {
  const egitmenToken = await tokenAl(request, KULLANICI.egitmen.email);
  const profil = await apiCagir(request, "GET", "/tutor-profiles/me", egitmenToken);
  expect(profil.status).toBe(200);
  const tutorId = profil.body.id as string;

  for (let deneme = 0; deneme < 8; deneme++) {
    const gun = new Date(Date.now() + (60 + Math.floor(Math.random() * 3000)) * 86_400_000);
    const g = gun.toISOString().slice(0, 10);
    const av = await apiCagir(request, "POST", "/availabilities", egitmenToken, {
      baslangic: `${g}T09:00:00.000Z`,
      bitis: `${g}T13:00:00.000Z`,
    });
    if (av.status !== 201) continue; // o gün doluysa başka gün
    const b = await apiCagir(request, "POST", "/bookings", ogrenciToken, {
      tutorId,
      baslangic: `${g}T10:00:00.000Z`,
      bitis: `${g}T11:00:00.000Z`,
    });
    expect(b.status, JSON.stringify(b.body)).toBe(201);
    return { bookingId: b.body.id as string, availabilityId: av.body.id as string, tutorId, egitmenToken };
  }
  throw new Error("Boş müsaitlik günü bulunamadı");
}

// Test verisini temizler (en iyi çaba: hata verirse testi bozmaz). Önce soft, sonra hard delete.
export async function temizle(
  request: APIRequestContext,
  adminToken: string,
  { bookingId, availabilityId, kullaniciIdleri }: { bookingId?: string; availabilityId?: string; kullaniciIdleri?: string[] },
) {
  const sil = async (yol: string) => {
    await apiCagir(request, "DELETE", yol, adminToken); // soft (zaten silinmişse 409/404 olabilir, önemsiz)
    await apiCagir(request, "DELETE", `${yol}/hard`, adminToken);
  };
  if (bookingId) await sil(`/bookings/${bookingId}`);
  if (availabilityId) await sil(`/availabilities/${availabilityId}`);
  for (const id of kullaniciIdleri ?? []) await sil(`/users/${id}`);
}
