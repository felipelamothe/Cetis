import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type Session,
  type SessionUser,
  type SetPasswordInput,
  type VerifyEmailInput,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  sessionSchema,
  sessionUserSchema,
  setPasswordSchema,
  verifyEmailSchema,
} from '@cetis/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators.js';
import { ApiException } from '../../common/errors/api-exception.js';
import type { Env } from '../../config/env.js';
import { AuthThrottleGuard, OriginGuard } from './auth.guards.js';
import { AuthService } from './auth.service.js';
import { type IssuedSession, SessionsService } from './sessions.service.js';

export const REFRESH_COOKIE = 'cetis_refresh';

@ApiTags('cuentas')
@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;
  private readonly cookieMaxAge: number;

  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
    config: ConfigService<Env, true>,
  ) {
    this.cookie = {
      httpOnly: true,
      secure: config.get('COOKIE_SECURE', { infer: true }),
      sameSite: 'lax',
      path: '/api/v1/auth',
    };
    this.cookieMaxAge = config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 86_400_000;
  }

  /** Registro de pacientes. Responde 204 exista o no el correo. */
  @Public()
  @UseGuards(AuthThrottleGuard)
  @Post('register')
  @HttpCode(204)
  @ApiNoContentResponse()
  register(@Body({ schema: registerSchema }) body: RegisterInput): Promise<void> {
    return this.auth.register(body);
  }

  @Public()
  @UseGuards(AuthThrottleGuard)
  @Post('verify-email')
  @HttpCode(204)
  @ApiNoContentResponse()
  verifyEmail(@Body({ schema: verifyEmailSchema }) body: VerifyEmailInput): Promise<void> {
    return this.auth.verifyEmail(body.token);
  }

  @Public()
  @UseGuards(AuthThrottleGuard)
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: sessionSchema })
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Session> {
    return this.respond(response, await this.auth.login(body, request.get('user-agent')));
  }

  /** Cambia la cookie por una nueva y entrega otro access token. */
  @Public()
  @UseGuards(OriginGuard)
  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOkResponse({ standardSchema: sessionSchema })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Session> {
    const token = readRefreshToken(request);
    if (!token) throw new ApiException('UNAUTHENTICATED');
    // Si falla no se borra la cookie: otra pestaña pudo haberla renovado recién.
    return this.respond(response, await this.sessions.rotate(token, request.get('user-agent')));
  }

  /** Se identifica con la cookie, así funciona aunque el access token esté vencido. */
  @Public()
  @UseGuards(OriginGuard)
  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiNoContentResponse()
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = readRefreshToken(request);
    if (token) await this.sessions.end(token);
    response.clearCookie(REFRESH_COOKIE, this.cookie);
  }

  /** Manda el enlace si el correo tiene cuenta. Responde 204 siempre. */
  @Public()
  @UseGuards(AuthThrottleGuard)
  @Post('forgot-password')
  @HttpCode(204)
  @ApiNoContentResponse()
  forgotPassword(@Body({ schema: forgotPasswordSchema }) body: ForgotPasswordInput): void {
    this.auth.forgotPassword(body.email);
  }

  @Public()
  @UseGuards(AuthThrottleGuard)
  @Post('reset-password')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: sessionSchema })
  async resetPassword(
    @Body({ schema: setPasswordSchema }) body: SetPasswordInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Session> {
    const agent = request.get('user-agent');
    return this.respond(response, await this.auth.setPassword(body, 'PASSWORD_RESET', agent));
  }

  /** Una profesional o un ADMIN invitado elige su contraseña. */
  @Public()
  @UseGuards(AuthThrottleGuard)
  @Post('accept-invite')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: sessionSchema })
  async acceptInvite(
    @Body({ schema: setPasswordSchema }) body: SetPasswordInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Session> {
    const agent = request.get('user-agent');
    return this.respond(response, await this.auth.setPassword(body, 'INVITE', agent));
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOkResponse({ standardSchema: sessionUserSchema })
  me(@CurrentUser() user: AuthUser): Promise<SessionUser> {
    return this.sessions.findUser(user.id);
  }

  private respond(response: Response, { session, refreshToken }: IssuedSession): Session {
    response.cookie(REFRESH_COOKIE, refreshToken, { ...this.cookie, maxAge: this.cookieMaxAge });
    response.setHeader('Cache-Control', 'no-store');
    return session;
  }
}

function readRefreshToken(request: Request): string | undefined {
  const value: unknown = (request.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE];
  return typeof value === 'string' && value ? value : undefined;
}
