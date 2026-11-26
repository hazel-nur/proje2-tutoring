import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { REGISTER_ROLES } from '../../common/roles';

export class RegisterDto {
  @ApiProperty({ example: 'Ayşe Öğrenci' })
  @IsString()
  @IsNotEmpty()
  ad: string;

  @ApiProperty({ example: 'ayse@test.com' })
  @IsEmail({}, { message: 'Geçerli bir email giriniz.' })
  email: string;

  @ApiProperty({ example: '123456', minLength: 6 })
  @IsString()
  @MinLength(6, { message: 'Şifre en az 6 karakter olmalı.' })
  sifre: string;

  @ApiProperty({ enum: REGISTER_ROLES, example: 'Öğrenci' })
  @IsIn(REGISTER_ROLES as unknown as string[], {
    message: 'Rol Öğrenci, Eğitmen veya Veli olmalı.',
  })
  role: string;
}
