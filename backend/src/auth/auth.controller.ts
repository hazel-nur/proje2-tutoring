import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

// Giriş/kayıt uçları kaba kuvvet denemesine karşı daha sıkı sınırlanır
const authLimit = () => ({
  default: { limit: Number(process.env.AUTH_THROTTLE_LIMIT) || 10, ttl: 60_000 },
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @Throttle(authLimit())
  @ApiOperation({ summary: 'Yeni kullanıcı kaydı (Öğrenci/Eğitmen/Veli). Token çifti döner.' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle(authLimit())
  @ApiOperation({ summary: 'Giriş: accessToken (15dk) + refreshToken (7g) döner' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle(authLimit())
  @ApiOperation({ summary: 'Refresh token ile yeni token çifti al (rotation)' })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Çıkış: sunucudaki refresh token geçersiz kılınır' })
  logout(@CurrentUser() user: JwtUser) {
    return this.authService.logout(user.sub);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Giriş yapmış kullanıcının bilgisi' })
  me(@CurrentUser() user: JwtUser) {
    return this.authService.me(user.sub);
  }

  @Get('admin-test')
  @ApiBearerAuth()
  @ApiOperation({ summary: "Sadece Admin'in erişebildiği deneme endpoint'i" })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin')
  adminTest(@CurrentUser() user: JwtUser) {
    return { message: "Admin olarak korumalı endpoint'e eriştin.", kullanici: user };
  }
}
