import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

@ApiTags('health')
@Controller()
export class AppController {
  @Get()
  @SkipThrottle()
  @ApiOperation({ summary: 'Sağlık kontrolü' })
  health() {
    return { status: 'ok', service: 'tutoring-api' };
  }
}
