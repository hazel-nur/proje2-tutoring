import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly service: BookingsService) {}

  @Post()
  @Roles('Öğrenci', 'Veli', 'Admin')
  @ApiOperation({ summary: 'Randevu al (müsaitlik içinde olmalı, çakışma olmamalı)' })
  create(@CurrentUser() user: JwtUser, @Body() dto: CreateBookingDto) {
    return this.service.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Randevularım (Öğrenci kendi, Veli çocuklarının, Eğitmen kendi, Admin hepsi)' })
  @ApiQuery({ name: 'durum', required: false })
  @ApiQuery({ name: 'tutorId', required: false, description: 'Sadece Admin' })
  @ApiQuery({ name: 'studentId', required: false })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  findAll(
    @CurrentUser() user: JwtUser,
    @Query('durum') durum?: string,
    @Query('tutorId') tutorId?: string,
    @Query('studentId') studentId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.findAll(user, { durum, tutorId, studentId, from, to });
  }

  // ÖNEMLİ: ':id' ucundan ÖNCE durmalı
  @Get('deleted')
  @Roles('Admin')
  findAllDeleted() {
    return this.service.findAllDeleted();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.findOne(id, user);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Durum değiştir: pending→confirmed (eğitmen), confirmed→completed (eğitmen), pending/confirmed→cancelled (taraflar)',
  })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBookingStatusDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.service.updateStatus(id, dto.durum, user);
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
