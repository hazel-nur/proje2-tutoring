import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({ description: 'Tamamlanmış randevunun id\'si' })
  @IsString()
  @IsNotEmpty()
  bookingId: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  puan: number;

  @ApiPropertyOptional({ example: 'Çok anlaşılır anlattı.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  yorum?: string;
}
