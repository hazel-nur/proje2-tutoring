import { Module } from '@nestjs/common';
import { StudentProfilesController } from './student-profiles.controller';
import { StudentProfilesService } from './student-profiles.service';
import { StudentProfilesRepository } from './student-profiles.repository';

@Module({
  controllers: [StudentProfilesController],
  providers: [StudentProfilesService, StudentProfilesRepository],
  exports: [StudentProfilesService],
})
export class StudentProfilesModule {}
