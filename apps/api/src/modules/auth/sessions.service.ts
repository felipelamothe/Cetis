import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Cron } from '@nestjs/schedule';
import { DEFAULT_TIMEZONE, type Session, type SessionUser } from '@cetis/shared';
import { ApiException } from '../../common/errors/api-exception.js';
import type { Env } from '../../config/env.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { createToken, hashToken } from './tokens.js';

const DAY = 86_400_000;
/** Dos pestañas que renuevan a la vez mandan la misma cookie: no es un robo. */
const REUSE_GRACE_MS = 30_000;
const PURGE_AFTER_DAYS = 30;

const SESSION_USER = {
  id: true,
  email: true,
  role: true,
  firstName: true,
  lastName: true,
  professional: { select: { id: true, isActive: true, firstName: true, lastName: true } },
} satisfies Prisma.UserSelect;

export interface IssuedSession {
  session: Session;
  /** En claro, solo para la cookie. En la base queda su hash. */
  refreshToken: string;
}

/**
 * Sesiones. En RefreshToken, `revokedAt` quiere decir "se cambió por uno nuevo". Salir o cambiar la
 * contraseña borra las filas: si solo las marcara, un celular viejo que vuelve con su cookie
 * parecería un robo y cerraría las sesiones buenas.
 */
@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);
  private readonly refreshTtl: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    this.refreshTtl = config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * DAY;
  }

  async start(userId: string, userAgent: string | undefined): Promise<IssuedSession> {
    const refreshToken = await this.createRefreshToken(userId, userAgent, this.prisma);
    return { refreshToken, session: await this.describe(userId) };
  }

  /** Cambia el refresh token por uno nuevo. */
  async rotate(token: string, userAgent: string | undefined): Promise<IssuedSession> {
    const now = new Date();
    const tokenHash = hashToken(token);

    const rotated = await this.prisma.$transaction(async (tx) => {
      // El UPDATE condicional hace que un token se pueda cambiar una sola vez.
      const [current] = await tx.refreshToken.updateManyAndReturn({
        where: { tokenHash, revokedAt: null, expiresAt: { gt: now }, user: { isActive: true } },
        data: { revokedAt: now },
        select: { userId: true },
      });
      if (!current) return null;
      const refreshToken = await this.createRefreshToken(current.userId, userAgent, tx);
      return { refreshToken, userId: current.userId };
    });

    if (!rotated) {
      await this.closeAllIfStolen(tokenHash, now);
      throw new ApiException('UNAUTHENTICATED');
    }
    return { refreshToken: rotated.refreshToken, session: await this.describe(rotated.userId) };
  }

  async end(token: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  async endAll(userId: string, tx: Prisma.TransactionClient = this.prisma): Promise<void> {
    await tx.refreshToken.deleteMany({ where: { userId } });
  }

  async findUser(userId: string): Promise<SessionUser> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: SESSION_USER,
    });
    const { professional, ...account } = user;
    return {
      ...account,
      // El nombre de una profesional vive en su perfil.
      firstName: professional?.firstName ?? account.firstName,
      lastName: professional?.lastName ?? account.lastName,
      professionalId: professional?.isActive ? professional.id : null,
    };
  }

  /** `purge-tokens`: borra lo que venció hace más de 30 días. */
  @Cron('0 4 * * *', { name: 'purge-tokens', timeZone: DEFAULT_TIMEZONE })
  async purge(): Promise<void> {
    const where = { expiresAt: { lt: new Date(Date.now() - PURGE_AFTER_DAYS * DAY) } };
    const refresh = await this.prisma.refreshToken.deleteMany({ where });
    const links = await this.prisma.userToken.deleteMany({ where });
    this.logger.log(`purge-tokens: ${refresh.count} sesiones y ${links.count} enlaces`);
  }

  /** Un token ya cambiado que reaparece lo tiene alguien más: se cierran todas las sesiones. */
  private async closeAllIfStolen(tokenHash: string, now: Date): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: { userId: true, revokedAt: true },
    });
    if (!token?.revokedAt || now.getTime() - token.revokedAt.getTime() <= REUSE_GRACE_MS) return;
    this.logger.warn(`Refresh token reutilizado: se cierran las sesiones de ${token.userId}`);
    await this.endAll(token.userId);
  }

  private async createRefreshToken(
    userId: string,
    userAgent: string | undefined,
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const token = createToken();
    await tx.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        userAgent: userAgent?.slice(0, 255),
        expiresAt: new Date(Date.now() + this.refreshTtl),
      },
    });
    return token;
  }

  private async describe(userId: string): Promise<Session> {
    const user = await this.findUser(userId);
    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken);
    return { accessToken, accessTokenExpiresAt: new Date(exp * 1000).toISOString(), user };
  }
}
