import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { ApiException } from './common/errors/api-exception.js';
import type { Env } from './config/env.js';

/** Configuración HTTP común al arranque real y a los tests de integración. */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: config.get('WEB_ORIGIN', { infer: true }), credentials: true });
  app.enableShutdownHooks();

  if (config.get('NODE_ENV', { infer: true }) === 'production') {
    // Detrás de Caddy: sin esto el rate limiting vería una sola IP para todo el mundo.
    app.set('trust proxy', 1);
  }

  // Valida cada parámetro declarado con un esquema: @Body({ schema: bookAppointmentSchema })
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) =>
        new ApiException('VALIDATION_ERROR', {
          details: issues.map((issue) => ({
            path: (issue.path ?? []).map((s) => (typeof s === 'object' ? s.key : s)).join('.'),
            message: issue.message,
          })),
        }),
    }),
  );

  if (config.get('SWAGGER_ENABLED', { infer: true })) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Cetis API')
        .setDescription('Turnos, agendas, profesionales, pacientes y salas')
        .setVersion('1')
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('api/docs', app, document);
  }
}
