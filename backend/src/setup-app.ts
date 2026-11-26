import {
  BadRequestException,
  INestApplication,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { AllExceptionsFilter } from './shared/http-exception.filter';

function flatten(errors: ValidationError[]): string[] {
  const out: string[] = [];
  for (const e of errors) {
    if (e.constraints) out.push(...Object.values(e.constraints));
    if (e.children?.length) out.push(...flatten(e.children));
  }
  return out;
}

// main.ts ve e2e testleri aynı global ayarları kullansın diye tek yerde.
export function setupApp(app: INestApplication) {
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // DTO'da olmayan alanlar atılır
      transform: true,
      exceptionFactory: (errors) =>
        new BadRequestException({
          message: flatten(errors),
          code: 'VALIDATION_ERROR',
        }),
    }),
  );
  const origins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.enableCors({
    origin: origins.length ? origins : true,
    credentials: true,
  });
}
