import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StudentProfilesRepository } from './student-profiles.repository';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import type { JwtUser } from '../common/roles';

@Injectable()
export class StudentProfilesService {
  constructor(private repository: StudentProfilesRepository) {}

  findAll() {
    return this.repository.findAllActive();
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findMine(userId: string) {
    const profil = await this.repository.findActiveByUserId(userId);
    if (!profil) throw new NotFoundException('Öğrenci profili bulunamadı.');
    return profil;
  }

  findChildren(veliId: string) {
    return this.repository.findChildren(veliId);
  }

  async findOne(id: string, user: JwtUser) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    this.assertAccess(profil, user);
    return profil;
  }

  async updateMine(userId: string, dto: UpdateStudentProfileDto) {
    const profil = await this.findMine(userId);
    return this.repository.update(profil.id, dto);
  }

  async updateByAdmin(id: string, dto: UpdateStudentProfileDto) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    return this.repository.update(id, dto);
  }

  // Veli, öğrencinin kendisine verdiği veli kodu ile çocuğunu bağlar
  async linkChild(veliId: string, veliKodu: string) {
    const profil = await this.repository.findActiveByVeliKodu(veliKodu.trim().toUpperCase());
    if (!profil) {
      throw new NotFoundException({
        message: 'Bu veli koduna ait öğrenci bulunamadı.',
        code: 'INVALID_PARENT_CODE',
      });
    }
    if (profil.parentId === veliId) {
      throw new ConflictException('Bu öğrenci zaten bağlı.');
    }
    if (profil.parentId) {
      throw new ConflictException({
        message: 'Bu öğrencinin zaten bağlı bir velisi var.',
        code: 'ALREADY_LINKED',
      });
    }
    return this.repository.setParent(profil.id, veliId);
  }

  async unlink(id: string, user: JwtUser) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    if (user.role !== 'Admin' && profil.parentId !== user.sub) {
      throw new ForbiddenException('Bu öğrenci size bağlı değil.');
    }
    return this.repository.setParent(id, null);
  }

  // ---- Diğer modüllerin kullandığı yardımcılar ----

  // İşlemi yapan kişi için "hangi öğrenci adına" sorusunu çözer.
  // Öğrenci: kendisi. Veli: bağlı çocuğu (studentId zorunlu). Admin: studentId zorunlu.
  async resolveForActor(user: JwtUser, studentId?: string) {
    if (user.role === 'Öğrenci') {
      const profil = await this.findMine(user.sub);
      if (studentId && studentId !== profil.id) {
        throw new ForbiddenException('Başka bir öğrenci adına işlem yapamazsınız.');
      }
      return profil;
    }
    if (!studentId) {
      throw new BadRequestException({
        message: 'studentId (öğrenci profil id) zorunlu.',
        code: 'STUDENT_REQUIRED',
      });
    }
    const profil = await this.repository.findActiveById(studentId);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    if (user.role === 'Veli' && profil.parentId !== user.sub) {
      throw new ForbiddenException('Bu öğrenci size bağlı değil.');
    }
    if (user.role !== 'Veli' && user.role !== 'Admin') {
      throw new ForbiddenException('Bu işlem için yetkiniz yok.');
    }
    return profil;
  }

  // Kullanıcının görebileceği öğrenci profil id'leri. null => sınırsız (Admin)
  async accessibleStudentIds(user: JwtUser): Promise<string[] | null> {
    if (user.role === 'Admin') return null;
    if (user.role === 'Öğrenci') {
      const p = await this.repository.findActiveByUserId(user.sub);
      return p ? [p.id] : [];
    }
    if (user.role === 'Veli') {
      return (await this.repository.findChildren(user.sub)).map((c) => c.id);
    }
    return [];
  }

  async softDelete(id: string) {
    const profil = await this.repository.findActiveById(id);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    if ((await this.repository.countActiveBookings(id)) > 0) {
      throw new ConflictException({
        message: 'Öğrencinin bekleyen/onaylı randevuları var.',
        code: 'HAS_ACTIVE_BOOKINGS',
      });
    }
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const profil = await this.repository.findById(id);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    if (profil.deletedAt === null) throw new ConflictException('Bu profil zaten silinmemiş.');
    return this.repository.restore(id);
  }

  async hardDelete(id: string) {
    const profil = await this.repository.findById(id);
    if (!profil) throw new NotFoundException('Öğrenci bulunamadı.');
    return this.repository.delete(id);
  }

  private assertAccess(profil: { userId: string; parentId: string | null }, user: JwtUser) {
    const izinli =
      user.role === 'Admin' ||
      profil.userId === user.sub ||
      (user.role === 'Veli' && profil.parentId === user.sub);
    if (!izinli) throw new ForbiddenException('Bu profile erişim yetkiniz yok.');
  }
}
