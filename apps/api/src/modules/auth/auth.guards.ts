import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerStorage } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ApiException } from '../../common/errors/api-exception.js';
import type { Env } from '../../config/env.js';
import { hashToken } from './tokens.js';

const MINUTE = 60_000;

/** Por IP y correo. El segundo escalón hace que insistir cueste cada vez más. */
const PER_ACCOUNT = [
  { name: 'cuenta-minuto', ttl: MINUTE, limit: 5 },
  { name: 'cuenta-hora', ttl: 60 * MINUTE, limit: 20 },
];
/** Por IP: frena a quien prueba una contraseña en muchos correos. */
const PER_IP = [{ name: 'ip-minuto', ttl: MINUTE, limit: 30 }];

/**
 * Límite propio de los endpoints de cuentas, además del general. No hay un límite por correo solo:
 * permitiría dejar a otra persona afuera de su cuenta fallando a propósito.
 */
@Injectable()
export class AuthThrottleGuard implements CanActivate {
  constructor(@Inject(ThrottlerStorage) private readonly storage: ThrottlerStorage) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const { ip = '', body } = http.getRequest<Request>();
    // Corre antes que la validación: el cuerpo todavía puede ser cualquier cosa.
    const email = (body as { email?: unknown } | undefined)?.email;
    const route = context.getHandler().name;

    const checks = PER_IP.map((limit) => ({ ...limit, key: `auth:${ip}` }));
    if (typeof email === 'string') {
      const account = hashToken(`${ip}|${email.trim().toLowerCase()}`);
      checks.push(...PER_ACCOUNT.map((limit) => ({ ...limit, key: `${route}:${account}` })));
    }

    for (const { key, ttl, limit, name } of checks) {
      const hit = await this.storage.increment(`${name}:${key}`, ttl, limit, ttl, name);
      if (hit.isBlocked) {
        http.getResponse<Response>().setHeader('Retry-After', hit.timeToBlockExpire);
        throw new ApiException('RATE_LIMITED');
      }
    }
    return true;
  }
}

/**
 * Contra CSRF, en los endpoints que se autentican con la cookie. El navegador siempre manda `Origin`
 * en un POST y una página no lo puede falsificar.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly webOrigin: string;

  constructor(config: ConfigService<Env, true>) {
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
  }

  canActivate(context: ExecutionContext): boolean {
    const { origin } = context.switchToHttp().getRequest<Request>().headers;
    if (origin !== this.webOrigin) throw new ApiException('FORBIDDEN');
    return true;
  }
}
