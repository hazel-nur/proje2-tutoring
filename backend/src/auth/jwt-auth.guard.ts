import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { accessSecret } from './jwt.config';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];
    const [tip, token] = (authHeader ?? '').split(' ');

    if (tip !== 'Bearer' || !token) {
      throw new UnauthorizedException('Token bulunamadı.');
    }

    try {
      request.user = await this.jwtService.verifyAsync(token, {
        secret: accessSecret(),
      });
      return true;
    } catch {
      throw new UnauthorizedException('Token geçersiz veya süresi dolmuş.');
    }
  }
}
