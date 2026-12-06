import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';

const INCLUDE = {
  author: { select: { id: true, ad: true } },
  tutor: { select: { id: true, user: { select: { ad: true } } } },
} as const;

@Injectable()
export class ReviewsRepository {
  constructor(private prisma: PrismaService) {}

  findBooking(id: string) {
    return this.prisma.booking.findFirst({
      where: { id, deletedAt: null },
      include: { student: { select: { userId: true, parentId: true } } },
    });
  }

  findByBookingId(bookingId: string) {
    return this.prisma.review.findUnique({ where: { bookingId } });
  }

  create(data: { bookingId: string; tutorId: string; authorId: string; puan: number; yorum?: string }) {
    return this.prisma.review.create({ data, include: INCLUDE });
  }

  findActive(filter: { tutorId?: string; authorId?: string }) {
    return this.prisma.review.findMany({
      where: {
        deletedAt: null,
        ...(filter.tutorId ? { tutorId: filter.tutorId } : {}),
        ...(filter.authorId ? { authorId: filter.authorId } : {}),
      },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllDeleted() {
    return this.prisma.review.findMany({
      where: { deletedAt: { not: null } },
      include: INCLUDE,
      orderBy: { deletedAt: 'desc' },
    });
  }

  findActiveById(id: string) {
    return this.prisma.review.findFirst({ where: { id, deletedAt: null }, include: INCLUDE });
  }

  findById(id: string) {
    return this.prisma.review.findUnique({ where: { id } });
  }

  update(id: string, data: { puan?: number; yorum?: string }) {
    return this.prisma.review.update({ where: { id }, data, include: INCLUDE });
  }

  markDeleted(id: string) {
    return this.prisma.review.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  restore(id: string) {
    return this.prisma.review.update({ where: { id }, data: { deletedAt: null } });
  }

  delete(id: string) {
    return this.prisma.review.delete({ where: { id } });
  }
}
