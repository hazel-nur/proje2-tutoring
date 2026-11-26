import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { SubjectsRepository } from './subjects.repository';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';

@Injectable()
export class SubjectsService {
  constructor(private repository: SubjectsRepository) {}

  async create(dto: CreateSubjectDto) {
    if (await this.repository.findByName(dto.ad)) {
      throw new ConflictException('Bu isimde bir ders zaten var.');
    }
    return this.repository.create(dto);
  }

  findAll() {
    return this.repository.findAllActive();
  }

  findAllDeleted() {
    return this.repository.findAllDeleted();
  }

  async findOne(id: string) {
    const ders = await this.repository.findActiveById(id);
    if (!ders) throw new NotFoundException('Ders bulunamadı.');
    return ders;
  }

  async update(id: string, dto: UpdateSubjectDto) {
    await this.findOne(id);
    if (dto.ad) {
      const ayni = await this.repository.findByName(dto.ad);
      if (ayni && ayni.id !== id) {
        throw new ConflictException('Bu isimde bir ders zaten var.');
      }
    }
    return this.repository.update(id, dto);
  }

  // SOFT DELETE
  async softDelete(id: string) {
    await this.findOne(id);
    const egitmen = await this.repository.countActiveTutors(id);
    if (egitmen > 0) {
      throw new ConflictException('Bu dersi veren eğitmenler var.');
    }
    return this.repository.markDeleted(id);
  }

  async restore(id: string) {
    const ders = await this.repository.findById(id);
    if (!ders) throw new NotFoundException('Ders bulunamadı.');
    if (ders.deletedAt === null) throw new ConflictException('Bu ders zaten silinmemiş.');
    return this.repository.restore(id);
  }

  // HARD DELETE
  async hardDelete(id: string) {
    const ders = await this.repository.findById(id);
    if (!ders) throw new NotFoundException('Ders bulunamadı.');
    return this.repository.delete(id);
  }
}
