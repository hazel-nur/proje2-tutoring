import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';
import { randomBytes } from 'crypto';

@Injectable()
export class AuthRepository {
  constructor(private prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  // Kullanıcıyı rolüne uygun boş profille birlikte oluşturur (tek işlem)
  create(data: { ad: string; email: string; sifreHash: string; role: string }) {
    return this.prisma.user.create({
      data: {
        ...data,
        ...(data.role === 'Eğitmen' ? { tutorProfile: { create: {} } } : {}),
        ...(data.role === 'Öğrenci'
          ? {
              studentProfile: {
                create: { veliKodu: randomBytes(4).toString('hex').toUpperCase() },
              },
            }
          : {}),
      },
    });
  }

  setRefreshTokenHash(id: string, refreshTokenHash: string | null) {
    return this.prisma.user.update({
      where: { id },
      data: { refreshTokenHash },
    });
  }
}
