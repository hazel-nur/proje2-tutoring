import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

export class CreatePaymentDto {
  @ApiPropertyOptional({ description: 'Ödenecek öğrenci paketi id (bookingId ile birlikte verilmez)' })
  @IsOptional()
  @IsString()
  studentPackageId?: string;

  @ApiPropertyOptional({ description: 'Ödenecek tek randevu id (studentPackageId ile birlikte verilmez)' })
  @IsOptional()
  @IsString()
  bookingId?: string;

  @ApiPropertyOptional({
    example: '4242424242424242',
    description: 'SİMÜLASYON: "0000" ile biten kart numarası ödemeyi reddeder; gerçek kart bilgisi saklanmaz.',
  })
  @IsOptional()
  @Matches(/^\d{12,19}$/, { message: 'Kart numarası 12-19 haneli olmalı.' })
  kartNo?: string;
}
