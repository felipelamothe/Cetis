import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { BackgroundTasks } from '../../common/background/background-tasks.js';
import type { Env } from '../../config/env.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { SessionsService } from './sessions.service.js';
import { UserTokensService } from './user-tokens.service.js';

/**
 * Registro, login, sesiones, recuperación de contraseña e invitaciones.
 *
 * Los guards globales están en common/guards y se registran en AppModule. Exporta AuthService para
 * invitar (E4.1-03) y SessionsService para cerrar sesiones al desactivar a alguien (E4.1-05).
 */
@Module({
  imports: [
    NotificationsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: config.get('JWT_ACCESS_TTL', { infer: true }) as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, SessionsService, UserTokensService, JwtStrategy, BackgroundTasks],
  exports: [AuthService, SessionsService],
})
export class AuthModule {}
