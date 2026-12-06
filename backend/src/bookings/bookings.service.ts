import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingsRepository } from './bookings.repository';
import { CreateBookingDto } from './dto/create-booking.dto';
import { canTransition } from './booking-status';
import { canConsumeLesson } from '../packages/student-package.rules';
import { TutorProfilesService } from '../tutor-profiles/tutor-profiles.service';
import { StudentProfilesService } from '../student-profiles/student-profiles.service';
import { minutesBetween } from '../common/time.util';
import type { JwtUser } from '../common/roles';

export const MIN_DAKIKA = 30;
export const MAX_DAKIKA = 180;

@Injectable()
export class BookingsService {
  constructor(
    private repository: BookingsRepository,
    private tutors: TutorProfilesService,
    private students: StudentProfilesService,
  ) {}

  async create(user: JwtUser, dto: CreateBookingDto) {
    const ogrenci = await this.students.resolveForActor(user, dto.studentId);

    const bas = new Date(dto.baslangic);
    const bit = new Date(dto.bitis);
    const sure = minutesBetween(bas, bit);
    if (sure < MIN_DAKIKA || sure > MAX_DAKIKA) {
      throw new BadRequestException({
        message: `Randevu süresi ${MIN_DAKIKA}-${MAX_DAKIKA} dakika arasında olmalı.`,
        code: 'INVALID_RANGE',
      });
    }
    if (bas <= new Date()) {
      throw new BadRequestException({
        message: 'Geçmiş bir zamana randevu alınamaz.',
        code: 'PAST_DATE',
      });
    }

    const egitmen = await this.tutors.requireBookable(dto.tutorId);

    // 1) Eğitmenin müsaitliği içinde mi?
    const musaitlik = await this.repository.findCoveringAvailability(egitmen.id, bas, bit);
    if (!musaitlik) {
      throw new ConflictException({
        message: 'Seçilen saat eğitmenin müsaitlik aralığında değil.',
        code: 'OUTSIDE_AVAILABILITY',
      });
    }

    // 2) Eğitmenin başka randevusu ile çakışıyor mu?
    if (await this.repository.findTutorOverlap(egitmen.id, bas, bit)) {
      throw new ConflictException({ message: 'Bu saat aralığı dolu.', code: 'BOOKING_OVERLAP' });
    }

    // 3) Öğrencinin kendi başka randevusu ile çakışıyor mu?
    if (await this.repository.findStudentOverlap(ogrenci.id, bas, bit)) {
      throw new ConflictException({
        message: 'Öğrencinin bu saatte başka bir randevusu var.',
        code: 'STUDENT_BOOKING_OVERLAP',
      });
    }

    // 4) Paket kullanılacaksa hakkı var mı?
    if (dto.studentPackageId) {
      const paket = await this.repository.findStudentPackage(dto.studentPackageId);
      if (!paket || paket.studentId !== ogrenci.id) {
        throw new NotFoundException('Öğrenci paketi bulunamadı.');
      }
      if (!canConsumeLesson(paket)) {
        throw new ConflictException({
          message: paket.aktif
            ? 'Pakette kullanılabilir ders hakkı kalmadı.'
            : 'Paketin ödemesi henüz yapılmadı.',
          code: 'NO_PACKAGE_LESSONS',
        });
      }
    }

    return this.repository.createLocked({
      tutorId: egitmen.id,
      studentId: ogrenci.id,
      baslangic: bas,
      bitis: bit,
      notlar: dto.notlar,
      studentPackageId: dto.studentPackageId,
    });
  }

  async findAll(
    user: JwtUser,
    q: { durum?: string; tutorId?: string; studentId?: string; from?: string; to?: string },
  ) {
    const from = q.from ? new Date(q.from) : undefined;
    const to = q.to ? new Date(q.to) : undefined;
    const filter = {
      durum: q.durum || undefined,
      from: from && !Number.isNaN(from.getTime()) ? from : undefined,
      to: to && !Number.isNaN(to.getTime()) ? to : undefined,
    };

    if (user.role === 'Eğitmen') {
      const profil = await this.tutors.requireByUserId(user.sub);
      return this.repository.findAll({ ...filter, tutorId: profil.id });
    }
    if (user.role === 'Admin') {
      return this.repository.findAll({
        ...filter,
        tutorId: q.tutorId || undefined,
        studentIds: q.studentId ? [q.studentId] : null,
      });
    }
    // Öğrenci / Veli
    const izinli = (await this.students.accessibleStudentIds(user)) ?? [];
    if (q.studentId && !izinli.includes(q.studentId)) {
      throw new ForbiddenException('Bu öğrenciye erişim yetkiniz yok.');
    }
    return this.repository.findAll({
      ...filter,
      studentIds: q.studentId ? [q.studentId] : izinli,
    });
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findOne(id: string, user: JwtUser) {
    const randevu = await this.repository.findActiveById(id);
    if (!randevu) throw new NotFoundException('Randevu bulunamadı.');
    await this.assertParticipant(randevu, user);
    return randevu;
  }

  async updateStatus(id: string, durum: string, user: JwtUser) {
    const randevu = await this.findOne(id, user);
    const egitmenMi = user.role === 'Eğitmen';
    const adminMi = user.role === 'Admin';

    if (!canTransition(randevu.durum, durum)) {
      throw new ConflictException({
        message: `Randevu '${randevu.durum}' durumundan '${durum}' durumuna geçemez.`,
        code: 'INVALID_TRANSITION',
      });
    }

    if ((durum === 'confirmed' || durum === 'completed') && !egitmenMi && !adminMi) {
      throw new ForbiddenException('Bu durumu sadece eğitmen veya Admin verebilir.');
    }
    if (durum === 'completed' && !adminMi && randevu.baslangic > new Date()) {
      throw new ConflictException({
        message: 'Henüz başlamamış ders tamamlandı olarak işaretlenemez.',
        code: 'TOO_EARLY',
      });
    }
    if (durum === 'cancelled' && !adminMi && randevu.baslangic <= new Date()) {
      throw new ConflictException({
        message: 'Başlamış bir randevu iptal edilemez.',
        code: 'ALREADY_STARTED',
      });
    }

    return this.repository.updateStatus(id, durum, randevu.studentPackageId);
  }

  async softDelete(id: string) {
    const randevu = await this.repository.findActiveById(id);
    if (!randevu) throw new NotFoundException('Randevu bulunamadı.');
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const randevu = await this.repository.findById(id);
    if (!randevu) throw new NotFoundException('Randevu bulunamadı.');
    if (randevu.deletedAt === null) throw new ConflictException('Bu randevu zaten silinmemiş.');
    return this.repository.restore(id);
  }

  async hardDelete(id: string) {
    const randevu = await this.repository.findById(id);
    if (!randevu) throw new NotFoundException('Randevu bulunamadı.');
    return this.repository.delete(id);
  }

  // Randevunun tarafı mı? (eğitmen / öğrenci / öğrencinin velisi / Admin)
  private async assertParticipant(
    randevu: { tutor: { userId: string }; student: { userId: string; parentId: string | null } },
    user: JwtUser,
  ) {
    const izinli =
      user.role === 'Admin' ||
      randevu.tutor.userId === user.sub ||
      randevu.student.userId === user.sub ||
      randevu.student.parentId === user.sub;
    if (!izinli) throw new ForbiddenException('Bu randevuya erişim yetkiniz yok.');
  }
}
