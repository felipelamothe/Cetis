import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import type { Env } from './config/env.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
configureApp(app);

const port = app.get<ConfigService<Env, true>>(ConfigService).get('API_PORT', { infer: true });
await app.listen(port);
new Logger('Bootstrap').log(`API en http://localhost:${port}/api/v1`);
