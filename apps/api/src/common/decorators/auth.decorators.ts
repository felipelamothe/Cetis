import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '@cetis/shared';
import type { Request } from 'express';
import type { AuthUser } from '../auth-user.js';

export const IS_PUBLIC = 'auth:public';
export const ROLES = 'auth:roles';
export const PROFESSIONAL_ONLY = 'auth:professional';

/** Endpoint sin sesión. Sin este decorador, todos la exigen. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Limita a esos roles: `@Roles('ADMIN')` en los controladores de /admin. */
export const Roles = (...roles: [Role, ...Role[]]) => SetMetadata(ROLES, roles);

/**
 * Exige un perfil profesional activo, sin mirar el rol. Va en los controladores de /pro: así un
 * ADMIN que también atiende usa las dos áreas.
 */
export const ProfessionalOnly = () => SetMetadata(PROFESSIONAL_ONLY, true);

/** Usuario de la sesión. Con él se filtra en el servicio: el rol solo no alcanza. */
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const { user } = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
  // Solo puede pasar en un endpoint @Public(): es un error de programación.
  if (!user) throw new Error('@CurrentUser() en un endpoint sin sesión');
  return user;
});
