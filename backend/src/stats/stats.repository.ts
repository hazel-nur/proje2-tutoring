import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';

@Injectable()
export class StatsRepository {
  constructor(private prisma: PrismaService) {}

  async collect() {
    const [kullanicilar, silinenKullanici, egitmenToplam, onayBekleyen, randevular, gelir, paketSatis, yorum] =
      await Promise.all([
        this.prisma.user.groupBy({ by: ['role'], where: { deletedAt: null }, _count: { _all: true } }),
        this.prisma.user.count({ where: { deletedAt: { not: null } } }),
        this.prisma.tutorProfile.count({ where: { deletedAt: null } }),
        this.prisma.tutorProfile.count({ where: { deletedAt: null, onayli: false } }),
        this.prisma.booking.groupBy({ by: ['durum'], where: { deletedAt: null }, _count: { _all: true } }),
        this.prisma.payment.aggregate({ where: { durum: 'paid' }, _sum: { tutar: true }, _count: { _all: true } }),
        this.prisma.studentPackage.count({ where: { aktif: true } }),
        this.prisma.review.aggregate({ where: { deletedAt: null }, _avg: { puan: true }, _count: { _all: true } }),
      ]);
    return { kullanicilar, silinenKullanici, egitmenToplam, onayBekleyen, randevular, gelir, paketSatis, yorum };
  }
}
