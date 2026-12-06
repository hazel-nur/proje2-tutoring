import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class UpdateAvailabilityDto {
  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  @IsDateString()
  baslangic: string;

  @ApiProperty({ example: '2026-12-01T14:00:00.000Z' })
  @IsDateString()
  bitis: string;
}
