// Ders paketi kuralları (saf fonksiyonlar - veritabanı gerektirmez, kolay test edilir)

export interface PackageBalance {
  aktif: boolean;
  kalanDers: number;
  toplamDers: number;
}

// Pakette ders hakkı kullanılabilir mi?
export function canConsumeLesson(sp: PackageBalance): boolean {
  return sp.aktif && sp.kalanDers > 0;
}

// Bir ders kullanılınca kalan hak 1 azalır
export function consumeLesson(sp: PackageBalance): number {
  if (!canConsumeLesson(sp)) {
    throw new Error('Pakette kullanılabilir ders yok.');
  }
  return sp.kalanDers - 1;
}

// Randevu iptalinde hak iade edilir (toplamı geçemez)
export function refundLesson(sp: PackageBalance): number {
  return Math.min(sp.kalanDers + 1, sp.toplamDers);
}
