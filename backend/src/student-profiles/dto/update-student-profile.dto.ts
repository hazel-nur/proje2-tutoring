import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateStudentProfileDto {
  @ApiPropertyOptional({ example: '9. sınıf' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  sinif?: string;

  @ApiPropertyOptional({ example: 'Atatürk Anadolu Lisesi' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  okul?: string;
}
