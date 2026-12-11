import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT) || 3000;

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());

  if (process.env.NODE_ENV !== 'production') {
    app.enableCors({
      origin: '*',
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    });
  }

  await app.listen(port, '0.0.0.0');
  Logger.log(`Bango Bie NestJS API listening on http://localhost:${port}/api`, 'Bootstrap');
}

bootstrap().catch((err) => {
  console.error('Failed to start Bango Bie API:', err);
  process.exit(1);
});
