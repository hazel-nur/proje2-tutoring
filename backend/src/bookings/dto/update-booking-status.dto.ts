import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { BOOKING_STATUSES } from '../booking-status';

export class UpdateBookingStatusDto {
  @ApiProperty({ enum: BOOKING_STATUSES, example: 'confirmed' })
  @IsIn(BOOKING_STATUSES as unknown as string[], { message: 'Geçersiz durum.' })
  durum: string;
}
