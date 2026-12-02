import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { ENV, Env } from './infrastructure/config/env';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const env = app.get<Env>(ENV);

  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');
  app.use(helmet());
  // The largest thing sent is a page body saved from the dashboard.
  app.useBodyParser('json', { limit: '3mb' });
  app.use(cookieParser());
  app.enableCors({ origin: env.WEB_ORIGIN });
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  await app.listen(env.PORT);
  Logger.log(`API on http://localhost:${env.PORT}/api`, 'Bootstrap');
}

void bootstrap();
