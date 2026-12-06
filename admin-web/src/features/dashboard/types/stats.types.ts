export interface Stats {
  kullanicilar: { toplam: number; rolBazinda: Record<string, number>; silinen: number };
  egitmenler: { toplam: number; onayBekleyen: number };
  randevular: { toplam: number; durumBazinda: Record<string, number> };
  odemeler: { basariliAdet: number; toplamGelir: number };
  aktifPaketler: number;
  yorumlar: { adet: number; ortalamaPuan: number | null };
}
