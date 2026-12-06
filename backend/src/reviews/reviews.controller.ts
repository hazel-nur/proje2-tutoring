import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Reviews')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}

  @Post()
  @Roles('Öğrenci', 'Veli')
  @ApiOperation({ summary: 'Yorum yaz (sadece tamamlanmış randevu, randevu başına 1 yorum)' })
  create(@CurrentUser() user: JwtUser, @Body() dto: CreateReviewDto) {
    return this.service.create(user, dto);
  }

  @Get()
  @ApiQuery({ name: 'tutorId', required: false })
  findAll(@Query('tutorId') tutorId?: string) {
    return this.service.findAll({ tutorId: tutorId || undefined });
  }

  // ÖNEMLİ: 'mine' ve 'deleted', ':id' ucundan ÖNCE durmalı
  @Get('mine')
  @Roles('Öğrenci', 'Veli')
  findMine(@CurrentUser() user: JwtUser) {
    return this.service.findMine(user.sub);
  }

  @Get('deleted')
  @Roles('Admin')
  findAllDeleted() {
    return this.service.findAllDeleted();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles('Öğrenci', 'Veli')
  update(@Param('id') id: string, @CurrentUser() user: JwtUser, @Body() dto: UpdateReviewDto) {
    return this.service.update(id, user, dto);
  }

  @Patch(':id/restore')
  @Roles('Admin')
  restore(@Param('id') id: string) {
    return this.service.restore(id);
  }

  @Delete(':id')
  @Roles('Öğrenci', 'Veli', 'Admin')
  softDelete(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.softDelete(id, user);
  }

  @Delete(':id/hard')
  @Roles('Admin')
  hardDelete(@Param('id') id: string) {
    return this.service.hardDelete(id);
  }
}
