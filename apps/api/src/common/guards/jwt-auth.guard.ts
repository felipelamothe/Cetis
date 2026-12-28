import { type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC } from '../decorators/auth.decorators.js';
import { ApiException } from '../errors/api-exception.js';

/** Global: un endpoint sin @Public() exige sesión, aunque nadie se haya acordado de protegerlo. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    return isPublic || super.canActivate(context);
  }

  override handleRequest<TUser>(error: unknown, user: TUser | false): TUser {
    // Una falla de la base no es una sesión vencida: que llegue como 500.
    if (error) throw error;
    if (!user) throw new ApiException('UNAUTHENTICATED');
    return user;
  }
}
