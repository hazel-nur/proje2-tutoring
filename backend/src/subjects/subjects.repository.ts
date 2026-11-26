import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';

@Injectable()
export class SubjectsRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreateSubjectDto) {
    return this.prisma.subject.create({ data });
  }

  findAllActive() {
    return this.prisma.subject.findMany({
      where: { deletedAt: null },
      orderBy: { ad: 'asc' },
    });
  }

  findAllDeleted() {
    return this.prisma.subject.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
    });
  }

  findActiveById(id: string) {
    return this.prisma.subject.findFirst({ where: { id, deletedAt: null } });
  }

  findById(id: string) {
    return this.prisma.subject.findUnique({ where: { id } });
  }

  findByName(ad: string) {
    return this.prisma.subject.findUnique({ where: { ad } });
  }

  update(id: string, data: UpdateSubjectDto) {
    return this.prisma.subject.update({ where: { id }, data });
  }

  markDeleted(id: string) {
    return this.prisma.subject.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  restore(id: string) {
    return this.prisma.subject.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  delete(id: string) {
    return this.prisma.subject.delete({ where: { id } });
  }

  countActiveTutors(subjectId: string) {
    return this.prisma.tutorSubject.count({
      where: { subjectId, tutor: { deletedAt: null } },
    });
  }
}
