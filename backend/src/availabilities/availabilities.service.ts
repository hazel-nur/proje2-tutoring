import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AvailabilitiesRepository } from './availabilities.repository';
import { TutorProfilesService } from '../tutor-profiles/tutor-profiles.service';
import { CreateAvailabilityDto } from './dto/create-availability.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { contains, minutesBetween } from '../common/time.util';
import type { JwtUser } from '../common/roles';

const MAX_DAKIKA = 12 * 60;

@Injectable()
export class AvailabilitiesService {
  constructor(
    private repository: AvailabilitiesRepository,
    private tutors: TutorProfilesService,
  ) {}

  private parseRange(baslangic: string, bitis: string, admin: boolean) {
    const bas = new Date(baslangic);
    const bit = new Date(bitis);
    if (bit <= bas) {
      throw new BadRequestException({
        message: 'Bitiş, başlangıçtan sonra olmalı.',
        code: 'INVALID_RANGE',
      });
    }
    if (minutesBetween(bas, bit) > MAX_DAKIKA) {
      throw new BadRequestException({
        message: 'Tek müsaitlik en fazla 12 saat olabilir.',
        code: 'INVALID_RANGE',
      });
    }
    if (!admin && bas <= new Date()) {
      throw new BadRequestException({
        message: 'Geçmiş bir zaman için müsaitlik eklenemez.',
        code: 'PAST_DATE',
      });
    }
    return { bas, bit };
  }

  async create(user: JwtUser, dto: CreateAvailabilityDto) {
    const { bas, bit } = this.parseRange(dto.baslangic, dto.bitis, user.role === 'Admin');
    let tutorId: string;
    if (user.role === 'Admin') {
      if (!dto.tutorId) {
        throw new BadRequestException('Admin için tutorId zorunlu.');
      }
      tutorId = (await this.tutors.findOne(dto.tutorId, user)).id;
    } else {
      tutorId = (await this.tutors.requireByUserId(user.sub)).id;
    }
    await this.assertNoOverlap(tutorId, bas, bit);
    return this.repository.create({ tutorId, baslangic: bas, bitis: bit });
  }

  // Eğitmen kendi müsaitlikleri (geçmiş dahil değil: bitişi gelecekte olanlar)
  async findMine(user: JwtUser) {
    const profil = await this.tutors.requireByUserId(user.sub);
    return this.listForTutor(profil.id);
  }

  // Öğrenci/veli için: bir eğitmenin gelecekteki müsaitlikleri + dolu aralıklar
  async findForTutor(tutorId: string, from?: string, to?: string) {
    await this.tutors.requireBookable(tutorId);
    return this.listForTutor(tutorId, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
  }

  private async listForTutor(tutorId: string, from?: Date, to?: Date) {
    const baslangic = from && !Number.isNaN(from.getTime()) ? from : new Date();
    const bitis = to && !Number.isNaN(to.getTime()) ? to : undefined;
    const liste = await this.repository.findForTutor(tutorId, baslangic, bitis);
    if (liste.length === 0) return [];
    const randevular = await this.repository.findActiveBookings(
      tutorId,
      liste[0].baslangic,
      liste[liste.length - 1].bitis,
    );
    return liste.map((a) => ({
      ...a,
      doluAraliklar: randevular
        .filter((r) => r.baslangic < a.bitis && r.bitis > a.baslangic)
        .map((r) => ({ baslangic: r.baslangic, bitis: r.bitis, durum: r.durum })),
    }));
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findOne(id: string) {
    const kayit = await this.repository.findActiveById(id);
    if (!kayit) throw new NotFoundException('Müsaitlik bulunamadı.');
    return kayit;
  }

  async update(id: string, user: JwtUser, dto: UpdateAvailabilityDto) {
    const kayit = await this.findOne(id);
    this.tutors.assertOwnerOrAdmin(kayit.tutor.userId, user);
    const { bas, bit } = this.parseRange(dto.baslangic, dto.bitis, user.role === 'Admin');
    await this.assertNoOverlap(kayit.tutorId, bas, bit, id);

    // Bu aralıktaki aktif randevular yeni aralığın dışında kalmamalı
    const randevular = await this.repository.findActiveBookings(
      kayit.tutorId,
      kayit.baslangic,
      kayit.bitis,
    );
    if (randevular.some((r) => !contains(bas, bit, r.baslangic, r.bitis))) {
      throw new ConflictException({
        message: 'Aralıkta aktif randevu var, küçültme randevuyu dışarıda bırakıyor.',
        code: 'HAS_ACTIVE_BOOKINGS',
      });
    }
    return this.repository.update(id, { baslangic: bas, bitis: bit });
  }

  async softDelete(id: string, user: JwtUser) {
    const kayit = await this.findOne(id);
    this.tutors.assertOwnerOrAdmin(kayit.tutor.userId, user);
    const randevular = await this.repository.findActiveBookings(
      kayit.tutorId,
      kayit.baslangic,
      kayit.bitis,
    );
    if (randevular.length > 0) {
      throw new ConflictException({
        message: 'Bu müsaitlikte aktif randevu var, önce randevuyu iptal edin.',
        code: 'HAS_ACTIVE_BOOKINGS',
      });
    }
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const kayit = await this.repository.findById(id);
    if (!kayit) throw new NotFoundException('Müsaitlik bulunamadı.');
    if (kayit.deletedAt === null) throw new ConflictException('Bu kayıt zaten silinmemiş.');
    await this.assertNoOverlap(kayit.tutorId, kayit.baslangic, kayit.bitis, id);
    return this.repository.restore(id);
  }

  async hardDelete(id: string) {
    const kayit = await this.repository.findById(id);
    if (!kayit) throw new NotFoundException('Müsaitlik bulunamadı.');
    return this.repository.delete(id);
  }

  private async assertNoOverlap(tutorId: string, bas: Date, bit: Date, excludeId?: string) {
    const cakisan = await this.repository.findOverlapping(tutorId, bas, bit, excludeId);
    if (cakisan) {
      throw new ConflictException({
        message: 'Bu aralık mevcut bir müsaitlikle çakışıyor.',
        code: 'AVAILABILITY_OVERLAP',
      });
    }
  }
}
