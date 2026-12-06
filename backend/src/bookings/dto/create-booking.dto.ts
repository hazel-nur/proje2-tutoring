import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ description: 'Eğitmen profil id' })
  @IsString()
  @IsNotEmpty()
  tutorId: string;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  @IsDateString()
  baslangic: string;

  @ApiProperty({ example: '2026-12-01T11:00:00.000Z' })
  @IsDateString()
  bitis: string;

  @ApiPropertyOptional({ description: 'Veli/Admin için zorunlu: öğrenci profil id' })
  @IsOptional()
  @IsString()
  studentId?: string;

  @ApiPropertyOptional({ description: 'Ders paketinden düşmek için öğrenci paketi id' })
  @IsOptional()
  @IsString()
  studentPackageId?: string;

  @ApiPropertyOptional({ example: 'Türev konusunu çalışmak istiyoruz' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notlar?: string;
}
