import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { hatayiSentryyeGonder } from './sentry';

// Tüm hatalar bu tek biçimde döner: { error: "okunur mesaj", code: "MAKINE_KODU" }
const STATUS_CODE_MAP: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'UNPROCESSABLE',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
  503: 'SERVICE_UNAVAILABLE',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const { status, error, code } = this.normalize(exception);
    if (status >= 500 && !(exception instanceof HttpException)) {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    // Sadece sunucu hataları (5xx) Sentry'ye gider; 400/401/403/404 gibi istemci hataları gitmez
    if (status >= 500) hatayiSentryyeGonder(exception);
    res.status(status).json({ error, code });
  }

  private normalize(exception: unknown): {
    status: number;
    error: string;
    code: string;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      let message: string | string[] = exception.message;
      let code: string | undefined;
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const b = body as { message?: string | string[]; code?: string };
        if (b.message !== undefined) message = b.message;
        code = b.code;
      }
      let error = Array.isArray(message) ? message.join('; ') : message;
      if (status === 429) error = 'Çok fazla istek gönderdiniz, lütfen biraz bekleyin.';
      return {
        status,
        error,
        code: code ?? STATUS_CODE_MAP[status] ?? 'ERROR',
      };
    }

    // Prisma hataları (kod alanına göre tanınır)
    const prismaCode = (exception as { code?: string } | null)?.code;
    if (typeof prismaCode === 'string' && /^P\d{4}$/.test(prismaCode)) {
      switch (prismaCode) {
        case 'P2002':
          return {
            status: HttpStatus.CONFLICT,
            error: 'Bu kayıt zaten mevcut (benzersiz alan çakışması).',
            code: 'UNIQUE_VIOLATION',
          };
        case 'P2003':
          return {
            status: HttpStatus.CONFLICT,
            error: 'Bu kayda bağlı başka kayıtlar var, önce onları kaldırın.',
            code: 'FOREIGN_KEY_VIOLATION',
          };
        case 'P2025':
          return {
            status: HttpStatus.NOT_FOUND,
            error: 'Kayıt bulunamadı.',
            code: 'NOT_FOUND',
          };
      }
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Beklenmeyen bir hata oluştu.',
      code: 'INTERNAL_ERROR',
    };
  }
}
