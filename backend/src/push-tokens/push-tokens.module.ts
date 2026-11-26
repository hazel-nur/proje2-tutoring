import { Module } from '@nestjs/common';
import { PushTokensController } from './push-tokens.controller';
import { PushTokensService } from './push-tokens.service';
import { PushTokensRepository } from './push-tokens.repository';

@Module({
  controllers: [PushTokensController],
  providers: [PushTokensService, PushTokensRepository],
})
export class PushTokensModule {}
