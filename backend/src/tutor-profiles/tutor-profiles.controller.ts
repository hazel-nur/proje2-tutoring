import { Body, Controller, Delete, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { TutorProfilesService } from './tutor-profiles.service';
import { UpdateTutorProfileDto } from './dto/update-tutor-profile.dto';
import { ApproveTutorDto } from './dto/approve-tutor.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Tutor Profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tutor-profiles')
export class TutorProfilesController {
  constructor(private readonly service: TutorProfilesService) {}

  @Get()
  @ApiOperation({ summary: 'Eğitmen ara (ad/bio, ders, azami ücret). Admin dışında sadece onaylılar.' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'subjectId', required: false })
  @ApiQuery({ name: 'maxUcret', required: false })
  @ApiQuery({ name: 'onayli', required: false, description: 'Sadece Admin: true/false' })
  findAll(
    @CurrentUser() user: JwtUser,
    @Query('q') q?: string,
    @Query('subjectId') subjectId?: string,
    @Query('maxUcret') maxUcret?: string,
    @Query('onayli') onayli?: string,
  ) {
    return this.service.findAll(user, {
      q: q || undefined,
      subjectId: subjectId || undefined,
      maxUcret: maxUcret && !Number.isNaN(Number(maxUcret)) ? Number(maxUcret) : undefined,
      onayli: onayli === 'true' ? true : onayli === 'false' ? false : undefined,
    });
  }

  // ÖNEMLİ: 'me' ve 'deleted', ':id' ucundan ÖNCE durmalı
  @Get('me')
  @Roles('Eğitmen')
  findMine(@CurrentUser() user: JwtUser) {
    return this.service.findMine(user.sub);
  }

  @Get('deleted')
  @Roles('Admin')
  findAllDeleted() {
    return this.service.findAllDeleted();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.findOne(id, user);
  }

  @Patch('me')
  @Roles('Eğitmen')
  updateMine(@CurrentUser() user: JwtUser, @Body() dto: UpdateTutorProfileDto) {
    return this.service.updateMine(user.sub, dto);
  }

  @Patch(':id')
  @Roles('Admin')
  updateByAdmin(@Param('id') id: string, @Body() dto: UpdateTutorProfileDto) {
    return this.service.updateByAdmin(id, dto);
  }

  @Patch(':id/approve')
  @Roles('Admin')
  @ApiOperation({ summary: 'Eğitmeni onayla / onayı kaldır (Admin)' })
  approve(@Param('id') id: string, @Body() dto: ApproveTutorDto) {
    return this.service.setApproval(id, dto.onayli);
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
