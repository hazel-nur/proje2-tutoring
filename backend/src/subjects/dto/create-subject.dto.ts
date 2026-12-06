import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSubjectDto {
  @ApiProperty({ example: 'Matematik' })
  @IsString()
  @IsNotEmpty()
  ad: string;

  @ApiPropertyOptional({ example: 'Ortaokul ve lise matematiği' })
  @IsOptional()
  @IsString()
  aciklama?: string;
}
