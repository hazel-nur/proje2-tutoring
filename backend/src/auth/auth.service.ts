import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { AuthRepository } from './auth.repository';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import {
  ACCESS_TTL_SECONDS,
  REFRESH_TTL_SECONDS,
  accessSecret,
  refreshSecret,
} from './jwt.config';

// Refresh token yüksek entropili bir JWT'dir. bcrypt yalnızca ilk 72 baytı
// hash'lediği için (JWT'lerin başı aynı olur) burada SHA-256 kullanılır.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

type UserRow = {
  id: string;
  email: string;
  role: string;
  sifreHash: string;
  refreshTokenHash: string | null;
  [k: string]: unknown;
};

@Injectable()
export class AuthService {
  constructor(
    private repository: AuthRepository,
    private jwtService: JwtService,
  ) {}

  hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, 10);
  }

  comparePassword(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }

  async register(dto: RegisterDto) {
    const existing = await this.repository.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException({
        message: 'Bu email adresi zaten kayıtlı.',
        code: 'EMAIL_TAKEN',
      });
    }
    const sifreHash = await this.hashPassword(dto.sifre);
    const user = await this.repository.create({
      ad: dto.ad,
      email: dto.email,
      sifreHash,
      role: dto.role,
    });
    return this.issueTokens(user as UserRow);
  }

  async login(dto: LoginDto) {
    const user = await this.repository.findByEmail(dto.email);
    const hata = new UnauthorizedException('Email veya şifre hatalı.');
    if (!user || user.deletedAt) throw hata;
    if (!(await this.comparePassword(dto.sifre, user.sifreHash))) throw hata;
    return this.issueTokens(user as UserRow);
  }

  // ROTATION: her refresh'te yeni çift üretilir, eski refresh token geçersiz olur.
  async refresh(refreshToken: string) {
    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: refreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Refresh token geçersiz veya süresi dolmuş.');
    }

    const user = await this.repository.findById(payload.sub);
    if (!user || user.deletedAt || !user.refreshTokenHash) {
      throw new UnauthorizedException('Oturum geçersiz.');
    }
    if (user.refreshTokenHash !== hashToken(refreshToken)) {
      // Eski (kullanılmış) bir token tekrar gösterildi: çalınmış olabilir, oturumu kapat.
      await this.repository.setRefreshTokenHash(user.id, null);
      throw new UnauthorizedException('Refresh token yeniden kullanılamaz.');
    }
    return this.issueTokens(user as UserRow);
  }

  async logout(userId: string) {
    await this.repository.setRefreshTokenHash(userId, null);
    return { message: 'Çıkış yapıldı.' };
  }

  async me(userId: string) {
    const user = await this.repository.findById(userId);
    if (!user || user.deletedAt) throw new UnauthorizedException('Oturum geçersiz.');
    return this.publicUser(user as UserRow);
  }

  private publicUser(user: UserRow) {
    const { sifreHash: _s, refreshTokenHash: _r, ...rest } = user;
    return rest;
  }

  private async issueTokens(user: UserRow) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: accessSecret(),
      expiresIn: ACCESS_TTL_SECONDS,
    });
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, jti: randomUUID() },
      { secret: refreshSecret(), expiresIn: REFRESH_TTL_SECONDS },
    );
    await this.repository.setRefreshTokenHash(user.id, hashToken(refreshToken));
    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TTL_SECONDS,
      user: this.publicUser(user),
    };
  }
}
