import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';

const INCLUDE = {
  payer: { select: { id: true, ad: true } },
  studentPackage: { select: { id: true, studentId: true, package: { select: { ad: true } } } },
  booking: { select: { id: true, baslangic: true, bitis: true, studentId: true } },
} as const;

@Injectable()
export class PaymentsRepository {
  constructor(private prisma: PrismaService) {}

  findStudentPackage(id: string) {
    return this.prisma.studentPackage.findUnique({ where: { id }, include: { package: true } });
  }

  findBooking(id: string) {
    return this.prisma.booking.findFirst({
      where: { id, deletedAt: null },
      include: { tutor: { select: { saatlikUcret: true } } },
    });
  }

  hasPaid(where: { bookingId?: string; studentPackageId?: string }) {
    return this.prisma.payment.count({ where: { ...where, durum: 'paid' } });
  }

  // Ödeme kaydı; başarılıysa ve paket ödemesiyse paket aynı işlemde aktifleşir
  create(data: {
    payerId: string;
    studentPackageId?: string;
    bookingId?: string;
    tutar: number;
    durum: 'paid' | 'failed';
    referans: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const odeme = await tx.payment.create({ data, include: INCLUDE });
      if (data.durum === 'paid' && data.studentPackageId) {
        await tx.studentPackage.update({
          where: { id: data.studentPackageId },
          data: { aktif: true },
        });
      }
      return odeme;
    });
  }

  findAll(scope: { studentIds: string[] | null; payerId: string }) {
    return this.prisma.payment.findMany({
      where:
        scope.studentIds === null
          ? {}
          : {
              OR: [
                { payerId: scope.payerId },
                { studentPackage: { studentId: { in: scope.studentIds } } },
                { booking: { studentId: { in: scope.studentIds } } },
              ],
            },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string) {
    return this.prisma.payment.findUnique({ where: { id }, include: INCLUDE });
  }

  refund(id: string, studentPackageId?: string | null) {
    return this.prisma.$transaction(async (tx) => {
      if (studentPackageId) {
        await tx.studentPackage.update({
          where: { id: studentPackageId },
          data: { aktif: false },
        });
      }
      return tx.payment.update({ where: { id }, data: { durum: 'refunded' }, include: INCLUDE });
    });
  }
}
