import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RegisterPushTokenDto {
  @ApiProperty({ example: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  token: string;

  @ApiProperty({ enum: ['ios', 'android', 'web'], example: 'android' })
  @IsIn(['ios', 'android', 'web'])
  platform: string;
}
