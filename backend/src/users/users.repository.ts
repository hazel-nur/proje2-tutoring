import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../shared/prisma.service';

// Şifre hash'i ve refresh token hash'i asla dışarı verilmez
const GUVENLI_ALANLAR = {
  id: true,
  ad: true,
  email: true,
  role: true,
  createdAt: true,
  deletedAt: true,
} as const;

@Injectable()
export class UsersRepository {
  constructor(private prisma: PrismaService) {}

  findAllActive(filter: { role?: string; q?: string } = {}) {
    return this.prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(filter.role ? { role: filter.role } : {}),
        ...(filter.q
          ? {
              OR: [
                { ad: { contains: filter.q, mode: 'insensitive' } },
                { email: { contains: filter.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: GUVENLI_ALANLAR,
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllDeleted() {
    return this.prisma.user.findMany({
      where: { deletedAt: { not: null } },
      select: GUVENLI_ALANLAR,
      orderBy: { deletedAt: 'desc' },
    });
  }

  // Silinmiş olsun olmasın tek kullanıcı
  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: GUVENLI_ALANLAR,
    });
  }

  // Rolü değiştirir; yeni role uygun profil yoksa oluşturur (tek işlem)
  updateRole(id: string, role: string) {
    return this.prisma.$transaction(async (tx) => {
      if (role === 'Eğitmen') {
        await tx.tutorProfile.upsert({
          where: { userId: id },
          create: { userId: id },
          update: {},
        });
      }
      if (role === 'Öğrenci') {
        await tx.studentProfile.upsert({
          where: { userId: id },
          create: {
            userId: id,
            veliKodu: randomBytes(4).toString('hex').toUpperCase(),
          },
          update: {},
        });
      }
      return tx.user.update({
        where: { id },
        data: { role, refreshTokenHash: null }, // eski rolle açılmış oturum sonlansın
        select: GUVENLI_ALANLAR,
      });
    });
  }

  markDeleted(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), refreshTokenHash: null },
      select: GUVENLI_ALANLAR,
    });
  }

  restore(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: null },
      select: GUVENLI_ALANLAR,
    });
  }

  delete(id: string) {
    return this.prisma.user.delete({ where: { id } });
  }

  // Silinmemiş Admin sayısı (son Admin'in silinmesini engellemek için)
  countActiveAdmins() {
    return this.prisma.user.count({
      where: { role: 'Admin', deletedAt: null },
    });
  }
}
