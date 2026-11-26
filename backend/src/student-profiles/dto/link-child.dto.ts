import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LinkChildDto {
  @ApiProperty({ example: 'A1B2C3D4', description: 'Öğrencinin profilindeki veli kodu' })
  @IsString()
  @IsNotEmpty()
  veliKodu: string;
}
