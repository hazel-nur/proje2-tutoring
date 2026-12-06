export const tarihSaat = (iso: string) =>
  new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

export const saat = (iso: string) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

export const gun = (iso: string) =>
  new Date(iso).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

export const para = (n: number) => `${n.toLocaleString('tr-TR')} ₺`;

export const DURUM_AD: Record<string, string> = {
  pending: 'Bekliyor',
  confirmed: 'Onaylandı',
  completed: 'Tamamlandı',
  cancelled: 'İptal',
};

export const ODEME_AD: Record<string, string> = {
  pending: 'Bekliyor',
  paid: 'Ödendi',
  failed: 'Reddedildi',
  refunded: 'İade edildi',
};
