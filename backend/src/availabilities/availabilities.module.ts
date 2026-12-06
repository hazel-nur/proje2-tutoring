import { Module } from '@nestjs/common';
import { AvailabilitiesController } from './availabilities.controller';
import { AvailabilitiesService } from './availabilities.service';
import { AvailabilitiesRepository } from './availabilities.repository';
import { TutorProfilesModule } from '../tutor-profiles/tutor-profiles.module';

@Module({
  imports: [TutorProfilesModule],
  controllers: [AvailabilitiesController],
  providers: [AvailabilitiesService, AvailabilitiesRepository],
  exports: [AvailabilitiesService],
})
export class AvailabilitiesModule {}
