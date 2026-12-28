import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@cetis/shared';
import type { Request } from 'express';
import type { AuthUser } from '../auth-user.js';
import { PROFESSIONAL_ONLY, ROLES } from '../decorators/auth.decorators.js';
import { ApiException } from '../errors/api-exception.js';

/** Global, después de JwtAuthGuard. Aplica @Roles() y @ProfessionalOnly(). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, targets);
    const professionalOnly = this.reflector.getAllAndOverride<boolean>(PROFESSIONAL_ONLY, targets);
    if (!roles && !professionalOnly) return true;

    const { user } = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const allowed =
      user && (!roles || roles.includes(user.role)) && (!professionalOnly || user.professionalId);
    if (!allowed) throw new ApiException('FORBIDDEN');
    return true;
  }
}
