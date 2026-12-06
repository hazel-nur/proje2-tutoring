import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';

const INCLUDE = {
  user: { select: { id: true, ad: true, email: true } },
  parent: { select: { id: true, ad: true, email: true } },
} as const;

@Injectable()
export class StudentProfilesRepository {
  constructor(private prisma: PrismaService) {}

  findAllActive() {
    return this.prisma.studentProfile.findMany({
      where: { deletedAt: null },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllDeleted() {
    return this.prisma.studentProfile.findMany({
      where: { deletedAt: { not: null } },
      include: INCLUDE,
      orderBy: { deletedAt: 'desc' },
    });
  }

  findChildren(parentId: string) {
    return this.prisma.studentProfile.findMany({
      where: { parentId, deletedAt: null },
      include: INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
  }

  findActiveById(id: string) {
    return this.prisma.studentProfile.findFirst({
      where: { id, deletedAt: null },
      include: INCLUDE,
    });
  }

  findActiveByUserId(userId: string) {
    return this.prisma.studentProfile.findFirst({
      where: { userId, deletedAt: null },
      include: INCLUDE,
    });
  }

  findActiveByVeliKodu(veliKodu: string) {
    return this.prisma.studentProfile.findFirst({
      where: { veliKodu, deletedAt: null },
      include: INCLUDE,
    });
  }

  findById(id: string) {
    return this.prisma.studentProfile.findUnique({ where: { id } });
  }

  update(id: string, data: UpdateStudentProfileDto) {
    return this.prisma.studentProfile.update({ where: { id }, data, include: INCLUDE });
  }

  setParent(id: string, parentId: string | null) {
    return this.prisma.studentProfile.update({
      where: { id },
      data: { parentId },
      include: INCLUDE,
    });
  }

  markDeleted(id: string) {
    return this.prisma.studentProfile.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  restore(id: string) {
    return this.prisma.studentProfile.update({ where: { id }, data: { deletedAt: null } });
  }

  delete(id: string) {
    return this.prisma.studentProfile.delete({ where: { id } });
  }

  countActiveBookings(studentId: string) {
    return this.prisma.booking.count({
      where: { studentId, deletedAt: null, durum: { in: ['pending', 'confirmed'] } },
    });
  }
}
