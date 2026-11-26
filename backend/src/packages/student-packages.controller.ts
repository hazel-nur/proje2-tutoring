import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PackagesService } from './packages.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Student Packages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Öğrenci', 'Veli', 'Admin')
@Controller('student-packages')
export class StudentPackagesController {
  constructor(private readonly service: PackagesService) {}

  @Get()
  @ApiOperation({ summary: 'Satın alınmış paketler ve kalan ders hakkı (kendi / çocuğu / Admin hepsi)' })
  @ApiQuery({ name: 'studentId', required: false })
  findAll(@CurrentUser() user: JwtUser, @Query('studentId') studentId?: string) {
    return this.service.findStudentPackages(user, studentId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.findStudentPackage(id, user);
  }
}
