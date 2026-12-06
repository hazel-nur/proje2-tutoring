import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';

@Injectable()
export class PushTokensRepository {
  constructor(private prisma: PrismaService) {}

  // Aynı cihaz token'ı başka kullanıcıya geçebilir (cihaz el değiştirdi): sahibi güncellenir
  upsert(userId: string, token: string, platform: string) {
    return this.prisma.pushToken.upsert({
      where: { token },
      create: { userId, token, platform },
      update: { userId, platform },
    });
  }

  findByUser(userId: string) {
    return this.prisma.pushToken.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  deleteByToken(userId: string, token: string) {
    return this.prisma.pushToken.deleteMany({ where: { userId, token } });
  }
}
