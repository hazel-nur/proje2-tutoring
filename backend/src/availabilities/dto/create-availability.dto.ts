import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateAvailabilityDto {
  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  @IsDateString()
  baslangic: string;

  @ApiProperty({ example: '2026-12-01T13:00:00.000Z' })
  @IsDateString()
  bitis: string;

  @ApiPropertyOptional({ description: 'Sadece Admin: hangi eğitmen profili adına' })
  @IsOptional()
  @IsString()
  tutorId?: string;
}
