import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { BookingsRepository } from './bookings.repository';
import { TutorProfilesModule } from '../tutor-profiles/tutor-profiles.module';
import { StudentProfilesModule } from '../student-profiles/student-profiles.module';

@Module({
  imports: [TutorProfilesModule, StudentProfilesModule],
  controllers: [BookingsController],
  providers: [BookingsService, BookingsRepository],
  exports: [BookingsService],
})
export class BookingsModule {}
