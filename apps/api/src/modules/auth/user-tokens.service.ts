import { Injectable } from '@nestjs/common';
import type { UserTokenType } from '@cetis/shared';
import { ApiException } from '../../common/errors/api-exception.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { createToken, hashToken } from './tokens.js';

const HOUR = 3_600_000;
const LIFETIME: Record<UserTokenType, number> = {
  INVITE: 7 * 24 * HOUR,
  EMAIL_VERIFICATION: 24 * HOUR,
  PASSWORD_RESET: HOUR,
};

/** Enlaces de un solo uso que viajan por correo. */
@Injectable()
export class UserTokensService {
  constructor(private readonly prisma: PrismaService) {}

  /** Crea un token y anula los anteriores del mismo tipo: vale solo el último correo. */
  async issue(
    userId: string,
    type: UserTokenType,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<string> {
    const token = createToken();
    await tx.userToken.deleteMany({ where: { userId, type, usedAt: null } });
    await tx.userToken.create({
      data: {
        userId,
        type,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + LIFETIME[type]),
      },
    });
    return token;
  }

  /** Falla enseguida si el enlace no sirve, antes de gastar tiempo en hashear una contraseña. */
  async assertUsable(token: string, type: UserTokenType): Promise<void> {
    const count = await this.prisma.userToken.count({ where: usable(token, type) });
    if (count === 0) throw new ApiException('INVALID_TOKEN');
  }

  /**
   * Marca el token como usado y devuelve de quién es. El UPDATE condicional garantiza que dos
   * pedidos simultáneos con el mismo enlace no lo usen dos veces.
   */
  async consume(
    token: string,
    type: UserTokenType,
    tx: Prisma.TransactionClient,
  ): Promise<{ userId: string }> {
    const [used] = await tx.userToken.updateManyAndReturn({
      where: usable(token, type),
      data: { usedAt: new Date() },
      select: { userId: true },
    });
    if (!used) throw new ApiException('INVALID_TOKEN');
    return used;
  }
}

function usable(token: string, type: UserTokenType): Prisma.UserTokenWhereInput {
  return {
    tokenHash: hashToken(token),
    type,
    usedAt: null,
    expiresAt: { gt: new Date() },
    user: { isActive: true },
  };
}
