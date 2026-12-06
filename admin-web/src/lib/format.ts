export const tarihSaat = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })
    : '-';

export const tarih = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR', { dateStyle: 'medium' }) : '-';

export const para = (n: number) => `${n.toLocaleString('tr-TR')} ₺`;

export const ROLLER = ['Öğrenci', 'Eğitmen', 'Veli', 'Admin'] as const;
export const DURUMLAR: Record<string, string> = {
  pending: 'Bekliyor',
  confirmed: 'Onaylandı',
  completed: 'Tamamlandı',
  cancelled: 'İptal',
};
