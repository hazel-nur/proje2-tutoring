import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreatePackageDto {
  @ApiProperty({ example: 'Matematik 10 Ders Paketi' })
  @IsString()
  @IsNotEmpty()
  ad: string;

  @ApiPropertyOptional({ example: '10 ders, esnek saat' })
  @IsOptional()
  @IsString()
  aciklama?: string;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  @Max(200)
  dersSayisi: number;

  @ApiProperty({ example: 2800, description: 'Toplam fiyat (TL)' })
  @IsInt()
  @Min(0)
  fiyat: number;

  @ApiPropertyOptional({ description: 'İlgili ders (opsiyonel)' })
  @IsOptional()
  @IsString()
  subjectId?: string;
}
