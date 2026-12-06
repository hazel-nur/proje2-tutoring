import { Module } from '@nestjs/common';
import { PackagesController } from './packages.controller';
import { StudentPackagesController } from './student-packages.controller';
import { PackagesService } from './packages.service';
import { PackagesRepository } from './packages.repository';
import { StudentProfilesModule } from '../student-profiles/student-profiles.module';

@Module({
  imports: [StudentProfilesModule],
  controllers: [PackagesController, StudentPackagesController],
  providers: [PackagesService, PackagesRepository],
  exports: [PackagesService],
})
export class PackagesModule {}
