import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';
import { UpdateTutorProfileDto } from './dto/update-tutor-profile.dto';

const INCLUDE = {
  user: { select: { id: true, ad: true, email: true, deletedAt: true } },
  subjects: { include: { subject: { select: { id: true, ad: true } } } },
} as const;

export interface TutorFilter {
  q?: string;
  subjectId?: string;
  maxUcret?: number;
  onayli?: boolean; // undefined => hepsi
}

@Injectable()
export class TutorProfilesRepository {
  constructor(private prisma: PrismaService) {}

  async findAllActive(filter: TutorFilter) {
    const rows = await this.prisma.tutorProfile.findMany({
      where: {
        deletedAt: null,
        user: { deletedAt: null },
        ...(filter.onayli !== undefined ? { onayli: filter.onayli } : {}),
        ...(filter.subjectId ? { subjects: { some: { subjectId: filter.subjectId } } } : {}),
        ...(filter.maxUcret !== undefined ? { saatlikUcret: { lte: filter.maxUcret } } : {}),
        ...(filter.q
          ? {
              OR: [
                { user: { ad: { contains: filter.q, mode: 'insensitive' } } },
                { bio: { contains: filter.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return this.withRatings(rows);
  }

  async findAllDeleted() {
    const rows = await this.prisma.tutorProfile.findMany({
      where: { deletedAt: { not: null } },
      include: INCLUDE,
      orderBy: { deletedAt: 'desc' },
    });
    return this.withRatings(rows);
  }

  async findActiveById(id: string) {
    const row = await this.prisma.tutorProfile.findFirst({
      where: { id, deletedAt: null, user: { deletedAt: null } },
      include: INCLUDE,
    });
    return row ? (await this.withRatings([row]))[0] : null;
  }

  async findActiveByUserId(userId: string) {
    const row = await this.prisma.tutorProfile.findFirst({
      where: { userId, deletedAt: null },
      include: INCLUDE,
    });
    return row ? (await this.withRatings([row]))[0] : null;
  }

  // Silinmiş olsun olmasın
  findById(id: string) {
    return this.prisma.tutorProfile.findUnique({ where: { id } });
  }

  async update(id: string, dto: UpdateTutorProfileDto) {
    const { subjectIds, ...alanlar } = dto;
    await this.prisma.$transaction(async (tx) => {
      await tx.tutorProfile.update({ where: { id }, data: alanlar });
      if (subjectIds) {
        await tx.tutorSubject.deleteMany({ where: { tutorId: id } });
        if (subjectIds.length) {
          await tx.tutorSubject.createMany({
            data: subjectIds.map((subjectId) => ({ tutorId: id, subjectId })),
          });
        }
      }
    });
    return this.findActiveById(id);
  }

  countExistingSubjects(ids: string[]) {
    return this.prisma.subject.count({ where: { id: { in: ids }, deletedAt: null } });
  }

  setApproval(id: string, onayli: boolean) {
    return this.prisma.tutorProfile.update({ where: { id }, data: { onayli } });
  }

  markDeleted(id: string) {
    return this.prisma.tutorProfile.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  restore(id: string) {
    return this.prisma.tutorProfile.update({ where: { id }, data: { deletedAt: null } });
  }

  delete(id: string) {
    return this.prisma.tutorProfile.delete({ where: { id } });
  }

  countActiveBookings(tutorId: string) {
    return this.prisma.booking.count({
      where: { tutorId, deletedAt: null, durum: { in: ['pending', 'confirmed'] } },
    });
  }

  // Ortalama puan + yorum sayısını tek sorguda ekler
  private async withRatings<T extends { id: string; subjects: { subject: { id: string; ad: string } }[] }>(rows: T[]) {
    if (rows.length === 0) return [];
    const gruplar = await this.prisma.review.groupBy({
      by: ['tutorId'],
      where: { tutorId: { in: rows.map((r) => r.id) }, deletedAt: null },
      _avg: { puan: true },
      _count: { _all: true },
    });
    const harita = new Map(gruplar.map((g) => [g.tutorId, g]));
    return rows.map(({ subjects, ...r }) => {
      const g = harita.get(r.id);
      return {
        ...r,
        subjects: subjects.map((s) => s.subject),
        ortalamaPuan: g?._avg.puan ? Math.round(g._avg.puan * 10) / 10 : null,
        yorumSayisi: g?._count._all ?? 0,
      };
    });
  }
}
