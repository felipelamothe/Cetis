import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LoginInput, RegisterInput, SetPasswordInput } from '@cetis/shared';
import { BackgroundTasks } from '../../common/background/background-tasks.js';
import { ApiException } from '../../common/errors/api-exception.js';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../notifications/mail.service.js';
import {
  alreadyRegisteredEmail,
  inviteEmail,
  passwordResetEmail,
  verificationEmail,
} from './account-emails.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { type IssuedSession, SessionsService } from './sessions.service.js';
import { UserTokensService } from './user-tokens.service.js';

@Injectable()
export class AuthService {
  private readonly webOrigin: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly tokens: UserTokensService,
    private readonly mail: MailService,
    private readonly background: BackgroundTasks,
    config: ConfigService<Env, true>,
  ) {
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
  }

  /**
   * Crea la cuenta sin sesión: se activa al verificar el correo. Responde lo mismo, y tarda lo
   * mismo, exista o no el correo; la diferencia va en el mensaje que le llega a su dueño.
   */
  async register(input: RegisterInput): Promise<void> {
    const { email, firstName, lastName } = input;
    const passwordHash = await hashPassword(input.password);
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, isActive: true, emailVerifiedAt: true },
    });

    this.background.run('register', async () => {
      const unfinished = existing?.role === 'PATIENT' && !existing.emailVerifiedAt;
      if (existing && !(unfinished && existing.isActive)) {
        if (existing.isActive) {
          await this.mail.send({ to: email, ...alreadyRegisteredEmail(this.webOrigin) });
        }
        return;
      }

      // Quien se registró y no verificó puede volver a empezar: vale lo último que cargó.
      const data = { firstName, lastName, passwordHash, termsAcceptedAt: new Date() };
      const token = await this.prisma.$transaction(async (tx) => {
        const user = existing
          ? await tx.user.update({ where: { id: existing.id, emailVerifiedAt: null }, data })
          : await tx.user.create({ data: { ...data, email, role: 'PATIENT' } });
        return this.tokens.issue(user.id, 'EMAIL_VERIFICATION', tx);
      });
      await this.mail.send({ to: email, ...verificationEmail(this.webOrigin, token) });
    });
  }

  async verifyEmail(token: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { userId } = await this.tokens.consume(token, 'EMAIL_VERIFICATION', tx);
      await tx.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
    });
  }

  /**
   * Todos los motivos de rechazo dan la misma respuesta. Uno propio para "falta verificar" diría si
   * un correo ya tenía cuenta: alcanzaría con registrarlo y tratar de entrar.
   */
  async login({ email, password }: LoginInput, userAgent?: string): Promise<IssuedSession> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, isActive: true, emailVerifiedAt: true },
    });
    const matches = await verifyPassword(user?.passwordHash, password);
    if (!user || !matches || !user.isActive || !user.emailVerifiedAt) {
      throw new ApiException('INVALID_CREDENTIALS');
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.sessions.start(user.id, userAgent);
  }

  /** Responde siempre igual. También le sirve a una profesional que perdió su invitación. */
  forgotPassword(email: string): void {
    this.background.run('forgot-password', async () => {
      const user = await this.prisma.user.findUnique({
        where: { email, isActive: true },
        select: { id: true },
      });
      if (!user) return;
      const token = await this.tokens.issue(user.id, 'PASSWORD_RESET');
      await this.mail.send({ to: email, ...passwordResetEmail(this.webOrigin, token) });
    });
  }

  /**
   * Cambia la contraseña con un enlace de recuperación o de invitación. Cierra las demás sesiones,
   * porque quizás se pide justamente por un acceso ajeno, y abre una nueva.
   */
  async setPassword(
    { token, password }: SetPasswordInput,
    type: 'PASSWORD_RESET' | 'INVITE',
    userAgent?: string,
  ): Promise<IssuedSession> {
    await this.tokens.assertUsable(token, type);
    const passwordHash = await hashPassword(password);

    const userId = await this.prisma.$transaction(async (tx) => {
      const { userId } = await this.tokens.consume(token, type, tx);
      const now = new Date();
      const { emailVerifiedAt } = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { emailVerifiedAt: true },
      });
      await tx.user.update({
        where: { id: userId },
        // Abrir el enlace ya prueba que el correo es suyo.
        data: { passwordHash, lastLoginAt: now, emailVerifiedAt: emailVerifiedAt ?? now },
      });
      // Ningún otro enlace pendiente puede volver a cambiarla.
      await tx.userToken.deleteMany({ where: { userId, usedAt: null } });
      await this.sessions.endAll(userId, tx);
      return userId;
    });
    return this.sessions.start(userId, userAgent);
  }

  /**
   * Invita a una profesional o a un ADMIN ya creado. Reenviar anula el enlace anterior. A diferencia
   * del resto, espera al correo: quien invita tiene que enterarse si falló.
   */
  async sendInvite(userId: string): Promise<void> {
    const { email } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId, isActive: true, passwordHash: null },
      select: { email: true },
    });
    const token = await this.tokens.issue(userId, 'INVITE');
    await this.mail.send({ to: email, ...inviteEmail(this.webOrigin, token) });
  }
}
