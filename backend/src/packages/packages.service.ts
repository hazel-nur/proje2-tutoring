import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PackagesRepository } from './packages.repository';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { StudentProfilesService } from '../student-profiles/student-profiles.service';
import type { JwtUser } from '../common/roles';

@Injectable()
export class PackagesService {
  constructor(
    private repository: PackagesRepository,
    private students: StudentProfilesService,
  ) {}

  // ---------- Paket katalogu (Admin yönetir) ----------
  async create(dto: CreatePackageDto) {
    await this.assertSubject(dto.subjectId);
    return this.repository.create(dto);
  }

  findAll() {
    return this.repository.findAllActive();
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findOne(id: string) {
    const paket = await this.repository.findActiveById(id);
    if (!paket) throw new NotFoundException('Paket bulunamadı.');
    return paket;
  }

  async update(id: string, dto: UpdatePackageDto) {
    await this.findOne(id);
    await this.assertSubject(dto.subjectId);
    return this.repository.update(id, dto);
  }

  async softDelete(id: string) {
    await this.findOne(id);
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const paket = await this.repository.findById(id);
    if (!paket) throw new NotFoundException('Paket bulunamadı.');
    if (paket.deletedAt === null) throw new ConflictException('Bu paket zaten silinmemiş.');
    return this.repository.restore(id);
  }

  async hardDelete(id: string) {
    const paket = await this.repository.findById(id);
    if (!paket) throw new NotFoundException('Paket bulunamadı.');
    return this.repository.delete(id);
  }

  private async assertSubject(subjectId?: string) {
    if (subjectId && (await this.repository.subjectExists(subjectId)) === 0) {
      throw new BadRequestException({ message: 'Geçersiz ders.', code: 'INVALID_SUBJECT' });
    }
  }

  // ---------- Satın alma: StudentPackage ----------
  // Paket "ödeme bekliyor" (aktif=false) olarak oluşur; ödeme alınınca aktifleşir
  // ve kalanDers = dersSayisi olur. Her randevuda kalanDers 1 azalır.
  async purchase(packageId: string, user: JwtUser, studentId?: string) {
    const paket = await this.findOne(packageId);
    const ogrenci = await this.students.resolveForActor(user, studentId);
    return this.repository.createStudentPackage({
      studentId: ogrenci.id,
      packageId: paket.id,
      toplamDers: paket.dersSayisi,
    });
  }

  async findStudentPackages(user: JwtUser, studentId?: string) {
    const izinli = await this.students.accessibleStudentIds(user);
    if (studentId) {
      if (izinli !== null && !izinli.includes(studentId)) {
        throw new ForbiddenException('Bu öğrenciye erişim yetkiniz yok.');
      }
      return this.repository.findStudentPackages([studentId]);
    }
    return this.repository.findStudentPackages(izinli);
  }

  async findStudentPackage(id: string, user: JwtUser) {
    const sp = await this.repository.findStudentPackageById(id);
    if (!sp) throw new NotFoundException('Öğrenci paketi bulunamadı.');
    const izinli = await this.students.accessibleStudentIds(user);
    if (izinli !== null && !izinli.includes(sp.studentId)) {
      throw new ForbiddenException('Bu pakete erişim yetkiniz yok.');
    }
    return sp;
  }
}
