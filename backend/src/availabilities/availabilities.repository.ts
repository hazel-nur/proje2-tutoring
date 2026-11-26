import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';

const AKTIF_RANDEVU = ['pending', 'confirmed'];

@Injectable()
export class AvailabilitiesRepository {
  constructor(private prisma: PrismaService) {}

  create(data: { tutorId: string; baslangic: Date; bitis: Date }) {
    return this.prisma.availability.create({ data });
  }

  findForTutor(tutorId: string, from: Date, to?: Date) {
    return this.prisma.availability.findMany({
      where: {
        tutorId,
        deletedAt: null,
        bitis: { gte: from },
        ...(to ? { baslangic: { lte: to } } : {}),
      },
      orderBy: { baslangic: 'asc' },
    });
  }

  findAllDeleted() {
    return this.prisma.availability.findMany({
      where: { deletedAt: { not: null } },
      include: { tutor: { include: { user: { select: { ad: true } } } } },
      orderBy: { deletedAt: 'desc' },
    });
  }

  findActiveById(id: string) {
    return this.prisma.availability.findFirst({
      where: { id, deletedAt: null },
      include: { tutor: { select: { userId: true } } },
    });
  }

  findById(id: string) {
    return this.prisma.availability.findUnique({ where: { id } });
  }

  // Aynı eğitmenin aktif müsaitliklerinden [bas, bit) ile kesişenler
  findOverlapping(tutorId: string, bas: Date, bit: Date, excludeId?: string) {
    return this.prisma.availability.findFirst({
      where: {
        tutorId,
        deletedAt: null,
        baslangic: { lt: bit },
        bitis: { gt: bas },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  update(id: string, data: { baslangic: Date; bitis: Date }) {
    return this.prisma.availability.update({ where: { id }, data });
  }

  markDeleted(id: string) {
    return this.prisma.availability.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  restore(id: string) {
    return this.prisma.availability.update({ where: { id }, data: { deletedAt: null } });
  }

  delete(id: string) {
    return this.prisma.availability.delete({ where: { id } });
  }

  // Eğitmenin [bas, bit] arasındaki aktif (pending/confirmed) randevuları
  findActiveBookings(tutorId: string, bas: Date, bit: Date) {
    return this.prisma.booking.findMany({
      where: {
        tutorId,
        deletedAt: null,
        durum: { in: AKTIF_RANDEVU },
        baslangic: { lt: bit },
        bitis: { gt: bas },
      },
      select: { id: true, baslangic: true, bitis: true, durum: true },
      orderBy: { baslangic: 'asc' },
    });
  }
}
