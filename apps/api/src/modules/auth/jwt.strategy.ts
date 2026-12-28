import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthUser } from '../../common/auth-user.js';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('JWT_ACCESS_SECRET', { infer: true }),
      algorithms: ['HS256'],
    });
  }

  /**
   * Lee el usuario en cada pedido, por clave primaria. Así desactivar a alguien o cambiarle el rol
   * rige enseguida, sin esperar a que venza el token.
   */
  async validate(payload: { sub: string }): Promise<AuthUser | false> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub, isActive: true },
      select: { id: true, role: true, professional: { select: { id: true, isActive: true } } },
    });
    if (!user) return false;
    const { professional } = user;
    return {
      id: user.id,
      role: user.role,
      professionalId: professional?.isActive ? professional.id : null,
    };
  }
}
