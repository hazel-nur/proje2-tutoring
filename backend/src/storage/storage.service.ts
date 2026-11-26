import { HttpException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const URL_SURESI = 5 * 60; // saniye

// S3 uyumlu depolama (AWS S3, MinIO, Cloudflare R2...). OPSİYONELDİR:
// S3_BUCKET / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY yoksa servis "devre dışı" olur,
// uygulama yine de sorunsuz çalışır.
@Injectable()
export class StorageService {
  private client: S3Client | null = null;

  get enabled(): boolean {
    return !!(
      process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
    );
  }

  status() {
    return {
      enabled: this.enabled,
      bucket: this.enabled ? process.env.S3_BUCKET : null,
      message: this.enabled
        ? 'Depolama aktif.'
        : 'Depolama devre dışı (S3_* ortam değişkenleri tanımlı değil).',
    };
  }

  private getClient(): S3Client {
    if (!this.enabled) {
      throw new HttpException(
        { message: 'Depolama servisi devre dışı (S3_* ortam değişkenleri tanımlı değil).', code: 'STORAGE_DISABLED' },
        503,
      );
    }
    if (!this.client) {
      this.client = new S3Client({
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
        },
      });
    }
    return this.client;
  }

  // İstemci dosyayı doğrudan bu URL'ye PUT eder (sunucu dosyayı taşımaz)
  async presignUpload(userId: string, contentType: string, folder = 'avatars') {
    const client = this.getClient();
    const ext = contentType.split('/')[1];
    const key = `${folder}/${userId}/${randomUUID()}.${ext}`;
    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, ContentType: contentType }),
      { expiresIn: URL_SURESI },
    );
    return { uploadUrl, key, expiresIn: URL_SURESI, method: 'PUT', headers: { 'Content-Type': contentType } };
  }

  async presignDownload(key: string) {
    const client = this.getClient();
    const url = await getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
      { expiresIn: URL_SURESI },
    );
    return { url, expiresIn: URL_SURESI };
  }
}
