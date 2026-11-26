import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';

const SP_INCLUDE = {
  package: { select: { id: true, ad: true, dersSayisi: true, fiyat: true } },
  student: { select: { id: true, user: { select: { ad: true } } } },
} as const;

@Injectable()
export class PackagesRepository {
  constructor(private prisma: PrismaService) {}

  // ---- Package ----
  create(data: CreatePackageDto) {
    return this.prisma.package.create({ data });
  }

  findAllActive() {
    return this.prisma.package.findMany({
      where: { deletedAt: null },
      include: { subject: { select: { id: true, ad: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllDeleted() {
    return this.prisma.package.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
    });
  }

  findActiveById(id: string) {
    return this.prisma.package.findFirst({
      where: { id, deletedAt: null },
      include: { subject: { select: { id: true, ad: true } } },
    });
  }

  findById(id: string) {
    return this.prisma.package.findUnique({ where: { id } });
  }

  update(id: string, data: UpdatePackageDto) {
    return this.prisma.package.update({ where: { id }, data });
  }

  markDeleted(id: string) {
    return this.prisma.package.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  restore(id: string) {
    return this.prisma.package.update({ where: { id }, data: { deletedAt: null } });
  }

  delete(id: string) {
    return this.prisma.package.delete({ where: { id } });
  }

  subjectExists(id: string) {
    return this.prisma.subject.count({ where: { id, deletedAt: null } });
  }

  // ---- StudentPackage ----
  createStudentPackage(data: { studentId: string; packageId: string; toplamDers: number }) {
    return this.prisma.studentPackage.create({
      data: { ...data, kalanDers: data.toplamDers, aktif: false },
      include: SP_INCLUDE,
    });
  }

  findStudentPackages(studentIds: string[] | null) {
    return this.prisma.studentPackage.findMany({
      where: studentIds === null ? {} : { studentId: { in: studentIds } },
      include: SP_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findStudentPackageById(id: string) {
    return this.prisma.studentPackage.findUnique({ where: { id }, include: SP_INCLUDE });
  }
}
