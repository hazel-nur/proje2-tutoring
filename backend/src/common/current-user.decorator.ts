import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtUser } from './roles';

// Controller içinde @CurrentUser() user: JwtUser şeklinde kullanılır
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser => {
    return ctx.switchToHttp().getRequest().user;
  },
);
