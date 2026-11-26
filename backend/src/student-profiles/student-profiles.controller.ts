import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StudentProfilesService } from './student-profiles.service';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import { LinkChildDto } from './dto/link-child.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Student Profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('student-profiles')
export class StudentProfilesController {
  constructor(private readonly service: StudentProfilesService) {}

  @Get()
  @Roles('Admin')
  findAll() {
    return this.service.findAll();
  }

  // ÖNEMLİ: 'me', 'children', 'deleted' uçları ':id' ucundan ÖNCE durmalı
  @Get('me')
  @Roles('Öğrenci')
  findMine(@CurrentUser() user: JwtUser) {
    return this.service.findMine(user.sub);
  }

  @Get('children')
  @Roles('Veli')
  @ApiOperation({ summary: 'Velinin bağlı olduğu öğrenciler' })
  findChildren(@CurrentUser() user: JwtUser) {
    return this.service.findChildren(user.sub);
  }

  @Get('deleted')
  @Roles('Admin')
  findAllDeleted() {
    return this.service.findAllDeleted();
  }

  @Post('link-child')
  @Roles('Veli')
  @ApiOperation({ summary: 'Veli kodu ile çocuğu hesaba bağla' })
  linkChild(@CurrentUser() user: JwtUser, @Body() dto: LinkChildDto) {
    return this.service.linkChild(user.sub, dto.veliKodu);
  }

  @Patch('me')
  @Roles('Öğrenci')
  updateMine(@CurrentUser() user: JwtUser, @Body() dto: UpdateStudentProfileDto) {
    return this.service.updateMine(user.sub, dto);
  }

  @Get(':id')
  @Roles('Admin', 'Öğrenci', 'Veli')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.findOne(id, user);
  }

  @Patch(':id')
  @Roles('Admin')
  updateByAdmin(@Param('id') id: string, @Body() dto: UpdateStudentProfileDto) {
    return this.service.updateByAdmin(id, dto);
  }

  @Patch(':id/unlink')
  @Roles('Veli', 'Admin')
  @ApiOperation({ summary: 'Veli-öğrenci bağını kaldır' })
  unlink(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.unlink(id, user);
  }

  @Patch(':id/restore')
  @Roles('Admin')
  restore(@Param('id') id: string) {
    return this.service.restore(id);
  }

  @Delete(':id')
  @Roles('Admin')
  softDelete(@Param('id') id: string) {
    return this.service.softDelete(id);
  }

  @Delete(':id/hard')
  @Roles('Admin')
  hardDelete(@Param('id') id: string) {
    return this.service.hardDelete(id);
  }
}
