import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { setupApp } from './setup-app';
import { initSentry } from './shared/sentry';

async function bootstrap() {
  await initSentry(); // SENTRY_DSN yoksa hiçbir şey yapmaz
  const app = await NestFactory.create(AppModule);
  setupApp(app);

  const config = new DocumentBuilder()
    .setTitle('Tutoring Platform API')
    .setDescription('Öğrenci-eğitmen randevu platformu API dokümantasyonu')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  console.log(`API http://localhost:${port}  |  Swagger http://localhost:${port}/api`);
}
bootstrap();
