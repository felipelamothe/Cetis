import type { Role } from '@cetis/shared';

/** Quién hace el pedido. Se lee de la base en cada uno, no del token: ver JwtStrategy. */
export interface AuthUser {
  id: string;
  role: Role;
  /** Perfil profesional activo, o null. */
  professionalId: string | null;
}
