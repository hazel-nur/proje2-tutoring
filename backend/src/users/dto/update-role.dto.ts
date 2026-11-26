import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { ROLES } from '../../common/roles';

export class UpdateRoleDto {
  @ApiProperty({ enum: ROLES, example: 'Eğitmen' })
  @IsIn(ROLES as unknown as string[], { message: 'Geçersiz rol.' })
  role: string;
}
