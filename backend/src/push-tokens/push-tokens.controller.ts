import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PushTokensService } from './push-tokens.service';
import { RegisterPushTokenDto } from './dto/register-push-token.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Push Tokens (iskelet)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('push-tokens')
export class PushTokensController {
  constructor(private readonly service: PushTokensService) {}

  @Post()
  @ApiOperation({ summary: 'Cihaz push token\'ını kaydet (aynı token tekrar gelirse güncellenir)' })
  register(@CurrentUser() user: JwtUser, @Body() dto: RegisterPushTokenDto) {
    return this.service.register(user.sub, dto.token, dto.platform);
  }

  @Get('mine')
  findMine(@CurrentUser() user: JwtUser) {
    return this.service.findMine(user.sub);
  }

  @Delete()
  @ApiOperation({ summary: 'Token kaydını sil (çıkışta çağrılır)' })
  unregister(@CurrentUser() user: JwtUser, @Body() dto: RegisterPushTokenDto) {
    return this.service.unregister(user.sub, dto.token);
  }
}
