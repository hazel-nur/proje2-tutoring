import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ApproveTutorDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  onayli: boolean;
}
