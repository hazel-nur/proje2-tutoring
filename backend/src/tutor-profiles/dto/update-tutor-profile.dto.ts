import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateTutorProfileDto {
  @ApiPropertyOptional({ example: 'Boğaziçi mezunu, 5 yıllık deneyim' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string;

  @ApiPropertyOptional({ example: 350, description: 'Saatlik ücret (TL)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  saatlikUcret?: number;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  deneyimYili?: number;

  @ApiPropertyOptional({ type: [String], description: 'Verdiği derslerin id listesi' })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  subjectIds?: string[];

  @ApiPropertyOptional({ description: 'Storage (S3) anahtarı' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  fotoKey?: string;
}
