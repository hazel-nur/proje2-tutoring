import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TutorFilter, TutorProfilesRepository } from './tutor-profiles.repository';
import { UpdateTutorProfileDto } from './dto/update-tutor-profile.dto';
import type { JwtUser } from '../common/roles';

@Injectable()
export class TutorProfilesService {
  constructor(private repository: TutorProfilesRepository) {}

  // Admin her şeyi görür; diğer roller sadece Admin onaylı eğitmenleri
  findAll(user: JwtUser, filter: TutorFilter) {
    const onayli = user.role === 'Admin' ? filter.onayli : true;
    return this.repository.findAllActive({ ...filter, onayli });
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findMine(userId: string) {
    const profil = await this.repository.findActiveByUserId(userId);
    if (!profil) throw new NotFoundException('Eğitmen profili bulunamadı.');
    return profil;
  }

  // Başka modüller için: kullanıcıya ait eğitmen profili (yoksa 404)
  async requireByUserId(userId: string) {
    return this.findMine(userId);
  }

  // Randevu alınabilir mi? (aktif + onaylı)
  async requireBookable(id: string) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    if (!profil.onayli) {
      throw new ConflictException({
        message: 'Bu eğitmen henüz Admin tarafından onaylanmadı.',
        code: 'TUTOR_NOT_APPROVED',
      });
    }
    return profil;
  }

  async findOne(id: string, user: JwtUser) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    if (!profil.onayli && user.role !== 'Admin' && profil.userId !== user.sub) {
      throw new NotFoundException('Eğitmen bulunamadı.');
    }
    return profil;
  }

  async updateMine(userId: string, dto: UpdateTutorProfileDto) {
    const profil = await this.findMine(userId);
    return this.updateProfile(profil.id, dto);
  }

  async updateByAdmin(id: string, dto: UpdateTutorProfileDto) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    return this.updateProfile(id, dto);
  }

  private async updateProfile(id: string, dto: UpdateTutorProfileDto) {
    if (dto.subjectIds?.length) {
      const var_olan = await this.repository.countExistingSubjects(dto.subjectIds);
      if (var_olan !== dto.subjectIds.length) {
        throw new BadRequestException({
          message: 'Geçersiz veya silinmiş ders id\'si var.',
          code: 'INVALID_SUBJECT',
        });
      }
    }
    return this.repository.update(id, dto);
  }

  async setApproval(id: string, onayli: boolean) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    await this.repository.setApproval(id, onayli);
    return this.repository.findActiveById(id);
  }

  async softDelete(id: string) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    if ((await this.repository.countActiveBookings(id)) > 0) {
      throw new ConflictException({
        message: 'Eğitmenin bekleyen/onaylı randevuları var.',
        code: 'HAS_ACTIVE_BOOKINGS',
      });
    }
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const profil = await this.repository.findById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    if (profil.deletedAt === null) throw new ConflictException('Bu profil zaten silinmemiş.');
    return this.repository.restore(id);
  }

  async hardDelete(id: string) {
    const profil = await this.repository.findById(id);
    if (!profil) throw new NotFoundException('Eğitmen bulunamadı.');
    return this.repository.delete(id);
  }

  // Sahiplik kontrolü yardımcısı
  assertOwnerOrAdmin(ownerUserId: string, user: JwtUser) {
    if (user.role !== 'Admin' && ownerUserId !== user.sub) {
      throw new ForbiddenException('Bu kayıt size ait değil.');
    }
  }
}
