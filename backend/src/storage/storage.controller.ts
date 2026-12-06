import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StorageService } from './storage.service';
import { PresignUploadDto } from './dto/presign.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Storage (opsiyonel, S3 uyumlu)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('storage')
export class StorageController {
  constructor(private readonly service: StorageService) {}

  @Get('status')
  @ApiOperation({ summary: 'Depolama açık mı?' })
  status() {
    return this.service.status();
  }

  @Post('presign-upload')
  @ApiOperation({ summary: 'Profil fotoğrafı için yükleme URL\'i al (depolama kapalıysa 503 STORAGE_DISABLED)' })
  presignUpload(@CurrentUser() user: JwtUser, @Body() dto: PresignUploadDto) {
    return this.service.presignUpload(user.sub, dto.contentType, dto.folder);
  }

  @Get('presign-download')
  @ApiOperation({ summary: 'Anahtardan geçici indirme URL\'i al' })
  presignDownload(@Query('key') key: string) {
    return this.service.presignDownload(key);
  }
}
