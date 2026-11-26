import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export const IZINLI_TIPLER = ['image/jpeg', 'image/png', 'image/webp'];

export class PresignUploadDto {
  @ApiProperty({ enum: IZINLI_TIPLER, example: 'image/jpeg' })
  @IsIn(IZINLI_TIPLER, { message: 'Sadece jpeg, png veya webp yüklenebilir.' })
  contentType: string;

  @ApiPropertyOptional({ enum: ['avatars'], default: 'avatars' })
  @IsOptional()
  @IsString()
  @IsIn(['avatars'])
  folder?: string;
}
