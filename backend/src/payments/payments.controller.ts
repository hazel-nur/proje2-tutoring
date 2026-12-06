import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Payments (simülasyon)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Öğrenci', 'Veli', 'Admin')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Ödeme yap (SİMÜLASYON - gerçek ödeme sağlayıcı yok). Kart "0000" ile bitiyorsa reddedilir.' })
  pay(@CurrentUser() user: JwtUser, @Body() dto: CreatePaymentDto) {
    return this.service.pay(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Ödemeler (kendi / çocuğunun / Admin hepsi)' })
  findAll(@CurrentUser() user: JwtUser) {
    return this.service.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.findOne(id, user);
  }

  @Patch(':id/refund')
  @Roles('Admin')
  @ApiOperation({ summary: 'Ödemeyi iade et (Admin); paket ödemesiyse paket pasifleşir' })
  refund(@Param('id') id: string) {
    return this.service.refund(id);
  }
}
