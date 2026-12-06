import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';
import { SLOT_HOLDING } from './booking-status';

const INCLUDE = {
  tutor: { select: { id: true, saatlikUcret: true, userId: true, user: { select: { ad: true } } } },
  student: { select: { id: true, userId: true, parentId: true, user: { select: { ad: true } } } },
  review: { select: { id: true, puan: true } },
} as const;

export interface BookingFilter {
  tutorId?: string;
  studentIds?: string[] | null; // null => hepsi
  durum?: string;
  from?: Date;
  to?: Date;
}

@Injectable()
export class BookingsRepository {
  constructor(private prisma: PrismaService) {}

  findAll(filter: BookingFilter) {
    return this.prisma.booking.findMany({
      where: {
        deletedAt: null,
        ...(filter.tutorId ? { tutorId: filter.tutorId } : {}),
        ...(filter.studentIds ? { studentId: { in: filter.studentIds } } : {}),
        ...(filter.durum ? { durum: filter.durum } : {}),
        ...(filter.from || filter.to
          ? {
              baslangic: {
                ...(filter.from ? { gte: filter.from } : {}),
                ...(filter.to ? { lte: filter.to } : {}),
              },
            }
          : {}),
      },
      include: INCLUDE,
      orderBy: { baslangic: 'desc' },
    });
  }

  findAllDeleted() {
    return this.prisma.booking.findMany({
      where: { deletedAt: { not: null } },
      include: INCLUDE,
      orderBy: { deletedAt: 'desc' },
    });
  }

  findActiveById(id: string) {
    return this.prisma.booking.findFirst({ where: { id, deletedAt: null }, include: INCLUDE });
  }

  findById(id: string) {
    return this.prisma.booking.findUnique({ where: { id } });
  }

  // Randevu aralığını kapsayan aktif müsaitlik var mı?
  findCoveringAvailability(tutorId: string, bas: Date, bit: Date) {
    return this.prisma.availability.findFirst({
      where: { tutorId, deletedAt: null, baslangic: { lte: bas }, bitis: { gte: bit } },
    });
  }

  // Eğitmenin takvimde yer tutan (iptal olmayan) çakışan randevusu
  findTutorOverlap(tutorId: string, bas: Date, bit: Date) {
    return this.prisma.booking.findFirst({
      where: {
        tutorId,
        deletedAt: null,
        durum: { in: SLOT_HOLDING },
        baslangic: { lt: bit },
        bitis: { gt: bas },
      },
    });
  }

  findStudentOverlap(studentId: string, bas: Date, bit: Date) {
    return this.prisma.booking.findFirst({
      where: {
        studentId,
        deletedAt: null,
        durum: { in: SLOT_HOLDING },
        baslangic: { lt: bit },
        bitis: { gt: bas },
      },
    });
  }

  findStudentPackage(id: string) {
    return this.prisma.studentPackage.findUnique({ where: { id } });
  }

  // Tek işlemde: eğitmen kilidi al -> çakışmayı TEKRAR kontrol et -> randevuyu yaz ->
  // paket varsa kalanDers'i atomik olarak 1 azalt. Eşzamanlı iki istek aynı saati alamaz.
  createLocked(data: {
    tutorId: string;
    studentId: string;
    baslangic: Date;
    bitis: Date;
    notlar?: string;
    studentPackageId?: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Eğitmen satırına yazarak satır kilidi alırız (işlem bitene kadar aynı eğitmene
      // gelen diğer randevu istekleri bekler). Ham SQL yok, sadece Prisma.
      await tx.tutorProfile.update({ where: { id: data.tutorId }, data: { updatedAt: new Date() } });

      const cakisan = await tx.booking.findFirst({
        where: {
          tutorId: data.tutorId,
          deletedAt: null,
          durum: { in: SLOT_HOLDING },
          baslangic: { lt: data.bitis },
          bitis: { gt: data.baslangic },
        },
      });
      if (cakisan) {
        throw new ConflictException({
          message: 'Bu saat aralığı dolu.',
          code: 'BOOKING_OVERLAP',
        });
      }

      if (data.studentPackageId) {
        const dusen = await tx.studentPackage.updateMany({
          where: { id: data.studentPackageId, aktif: true, kalanDers: { gt: 0 } },
          data: { kalanDers: { decrement: 1 } },
        });
        if (dusen.count === 0) {
          throw new ConflictException({
            message: 'Pakette kullanılabilir ders hakkı kalmadı.',
            code: 'NO_PACKAGE_LESSONS',
          });
        }
      }

      return tx.booking.create({ data, include: INCLUDE });
    });
  }

  // Durum değişimi; iptalde (paketliyse) ders hakkı iade edilir
  updateStatus(id: string, durum: string, refundPackageId?: string | null) {
    return this.prisma.$transaction(async (tx) => {
      if (durum === 'cancelled' && refundPackageId) {
        const paket = await tx.studentPackage.findUnique({ where: { id: refundPackageId } });
        // Toplam ders sayısını aşmasın
        if (paket && paket.kalanDers < paket.toplamDers) {
          await tx.studentPackage.updateMany({
            where: { id: refundPackageId, kalanDers: paket.kalanDers },
            data: { kalanDers: { increment: 1 } },
          });
        }
      }
      return tx.booking.update({ where: { id }, data: { durum }, include: INCLUDE });
    });
  }

  markDeleted(id: string) {
    return this.prisma.booking.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  restore(id: string) {
    return this.prisma.booking.update({ where: { id }, data: { deletedAt: null } });
  }

  delete(id: string) {
    return this.prisma.booking.delete({ where: { id } });
  }
}
