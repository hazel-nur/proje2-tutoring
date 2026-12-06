import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class PurchasePackageDto {
  @ApiPropertyOptional({ description: 'Veli/Admin için zorunlu: öğrenci profil id' })
  @IsOptional()
  @IsString()
  studentId?: string;
}
