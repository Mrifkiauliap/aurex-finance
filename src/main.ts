import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { AppModule } from './app.module';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault(process.env.TZ ?? 'Asia/Jakarta');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Validasi Global (Wajib agar class-validator & class-transformer jalan)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Hapus property yang tidak ada di DTO
      transform: true, // Auto-transform payload ke tipe data DTO
      forbidNonWhitelisted: true, // Error jika mengirim property yang tidak ada di DTO
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 2. API Versioning (Endpoint akan menjadi /v1/health)
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.enableCors();
  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3000;
  await app.listen(port, () => {
    console.log(`Aurex API is running on: http://localhost:${port}/v1`);
    console.log(`Default Timezone: ${dayjs.tz.guess()}`);
  });
}
bootstrap();
