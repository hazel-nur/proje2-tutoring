import { Module } from '@nestjs/common';
import { TutorProfilesController } from './tutor-profiles.controller';
import { TutorProfilesService } from './tutor-profiles.service';
import { TutorProfilesRepository } from './tutor-profiles.repository';

@Module({
  controllers: [TutorProfilesController],
  providers: [TutorProfilesService, TutorProfilesRepository],
  exports: [TutorProfilesService],
})
export class TutorProfilesModule {}
