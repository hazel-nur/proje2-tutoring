import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AvailabilitiesService } from './availabilities.service';
import { CreateAvailabilityDto } from './dto/create-availability.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Availabilities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('availabilities')
export class AvailabilitiesController {
  constructor(private readonly service: AvailabilitiesService) {}

  @Post()
  @Roles('Eğitmen', 'Admin')
  @ApiOperation({ summary: 'Müsaitlik ekle (çakışma kontrolü yapılır)' })
  create(@CurrentUser() user: JwtUser, @Body() dto: CreateAvailabilityDto) {
    return this.service.create(user, dto);
  }

  @Get('mine')
  @Roles('Eğitmen')
  findMine(@CurrentUser() user: JwtUser) {
    return this.service.findMine(user);
  }

  @Get('deleted')
  @Roles('Admin')
  findAllDeleted() {
    return this.service.findAllDeleted();
  }

  @Get()
  @ApiOperation({ summary: 'Bir eğitmenin gelecekteki müsaitlikleri ve dolu aralıkları' })
  @ApiQuery({ name: 'tutorId', required: true })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  findForTutor(
    @Query('tutorId') tutorId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.findForTutor(tutorId, from, to);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles('Eğitmen', 'Admin')
  update(@Param('id') id: string, @CurrentUser() user: JwtUser, @Body() dto: UpdateAvailabilityDto) {
    return this.service.update(id, user, dto);
  }

  @Patch(':id/restore')
  @Roles('Admin')
  restore(@Param('id') id: string) {
    return this.service.restore(id);
  }

  @Delete(':id')
  @Roles('Eğitmen', 'Admin')
  softDelete(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.softDelete(id, user);
  }

  @Delete(':id/hard')
  @Roles('Admin')
  hardDelete(@Param('id') id: string) {
    return this.service.hardDelete(id);
  }
}
