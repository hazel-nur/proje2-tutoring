import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import type { JwtUser } from '../common/roles';

@Injectable()
export class ReviewsService {
  constructor(private repository: ReviewsRepository) {}

  // Sadece TAMAMLANMIŞ randevu için, randevunun öğrencisi (veya velisi) yorum yazabilir
  async create(user: JwtUser, dto: CreateReviewDto) {
    const randevu = await this.repository.findBooking(dto.bookingId);
    if (!randevu) throw new NotFoundException('Randevu bulunamadı.');

    const taraf =
      randevu.student.userId === user.sub ||
      (user.role === 'Veli' && randevu.student.parentId === user.sub);
    if (!taraf) {
      throw new ForbiddenException('Sadece kendi randevunuz için yorum yazabilirsiniz.');
    }
    if (randevu.durum !== 'completed') {
      throw new ConflictException({
        message: 'Sadece tamamlanmış randevular için yorum yazılabilir.',
        code: 'BOOKING_NOT_COMPLETED',
      });
    }
    if (await this.repository.findByBookingId(randevu.id)) {
      throw new ConflictException({
        message: 'Bu randevu için zaten yorum yazılmış.',
        code: 'REVIEW_EXISTS',
      });
    }
    return this.repository.create({
      bookingId: randevu.id,
      tutorId: randevu.tutorId,
      authorId: user.sub,
      puan: dto.puan,
      yorum: dto.yorum,
    });
  }

  findAll(filter: { tutorId?: string }) {
    return this.repository.findActive(filter);
  }

  findMine(userId: string) {
    return this.repository.findActive({ authorId: userId });
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findOne(id: string) {
    const yorum = await this.repository.findActiveById(id);
    if (!yorum) throw new NotFoundException('Yorum bulunamadı.');
    return yorum;
  }

  async update(id: string, user: JwtUser, dto: UpdateReviewDto) {
    const yorum = await this.findOne(id);
    if (yorum.authorId !== user.sub) {
      throw new ForbiddenException('Sadece kendi yorumunuzu düzenleyebilirsiniz.');
    }
    return this.repository.update(id, dto);
  }

  // Yazar kendi yorumunu, Admin herhangi birini soft delete edebilir
  async softDelete(id: string, user: JwtUser) {
    const yorum = await this.findOne(id);
    if (user.role !== 'Admin' && yorum.authorId !== user.sub) {
      throw new ForbiddenException('Bu yorumu silemezsiniz.');
    }
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const yorum = await this.repository.findById(id);
    if (!yorum) throw new NotFoundException('Yorum bulunamadı.');
    if (yorum.deletedAt === null) throw new ConflictException('Bu yorum zaten silinmemiş.');
    return this.repository.restore(id);
  }

  async hardDelete(id: string) {
    const yorum = await this.repository.findById(id);
    if (!yorum) throw new NotFoundException('Yorum bulunamadı.');
    return this.repository.delete(id);
  }
}
