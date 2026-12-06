import { Injectable } from '@nestjs/common';
import { StatsRepository } from './stats.repository';

@Injectable()
export class StatsService {
  constructor(private repository: StatsRepository) {}

  async getOverview() {
    const r = await this.repository.collect();
    const rolSayilari = Object.fromEntries(r.kullanicilar.map((k) => [k.role, k._count._all]));
    const randevuDurumlari = Object.fromEntries(r.randevular.map((b) => [b.durum, b._count._all]));
    return {
      kullanicilar: {
        toplam: Object.values(rolSayilari).reduce((a, b) => a + b, 0),
        rolBazinda: rolSayilari,
        silinen: r.silinenKullanici,
      },
      egitmenler: { toplam: r.egitmenToplam, onayBekleyen: r.onayBekleyen },
      randevular: {
        toplam: Object.values(randevuDurumlari).reduce((a, b) => a + b, 0),
        durumBazinda: randevuDurumlari,
      },
      odemeler: { basariliAdet: r.gelir._count._all, toplamGelir: r.gelir._sum.tutar ?? 0 },
      aktifPaketler: r.paketSatis,
      yorumlar: {
        adet: r.yorum._count._all,
        ortalamaPuan: r.yorum._avg.puan ? Math.round(r.yorum._avg.puan * 10) / 10 : null,
      },
    };
  }
}
