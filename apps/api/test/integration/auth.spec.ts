/** Criterios de E3-05. Cada test usa su propia IP para no compartir el límite de intentos. */
import { Controller, Get, Module, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { type Role, apiErrorSchema, sessionSchema, sessionUserSchema } from '@cetis/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import type { AuthUser } from '../../src/common/auth-user.js';
import { BackgroundTasks } from '../../src/common/background/background-tasks.js';
import {
  CurrentUser,
  ProfessionalOnly,
  Roles,
} from '../../src/common/decorators/auth.decorators.js';
import { configureApp } from '../../src/configure-app.js';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import { hashPassword } from '../../src/modules/auth/passwords.js';
import { SessionsService } from '../../src/modules/auth/sessions.service.js';
import { type Mail, MailService } from '../../src/modules/notifications/mail.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { truncateAll } from './support.js';

@Controller('test-auth')
class TestAuthController {
  @Get('forgotten')
  forgotten(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Roles('ADMIN')
  @Post('admin')
  admin() {}

  @ProfessionalOnly()
  @Post('pro')
  pro() {}
}

@Module({ imports: [AppModule], controllers: [TestAuthController] })
class TestModule {}

const PASSWORD = 'una-clave-larga';
const ORIGIN = 'http://localhost:3000';
const mails: Mail[] = [];
const send = vi.fn((mail: Mail) => {
  mails.push(mail);
  return Promise.resolve();
});

let app: NestExpressApplication;
let prisma: PrismaService;
let passwordHash: string;
let ip = 0;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [TestModule] })
    .overrideProvider(MailService)
    .useValue({ send })
    .compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  app.set('trust proxy', 1);
  await app.init();
  prisma = app.get(PrismaService);
  passwordHash = await hashPassword(PASSWORD);
});
afterAll(() => app.close());
beforeEach(async () => {
  await truncateAll(prisma);
  mails.length = 0;
  ip++;
});

const post = (path: string, body: object = {}) =>
  request(app.getHttpServer())
    .post(`/api/v1/${path}`)
    .set('X-Forwarded-For', `10.0.${ip >> 8}.${ip & 255}`)
    .set('Origin', ORIGIN)
    .send(body);

const get = (path: string, token?: string) => {
  const req = request(app.getHttpServer()).get(`/api/v1/${path}`);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

const createUser = (email: string, role: Role = 'PATIENT', data: object = {}) =>
  prisma.user.create({
    data: { email, role, passwordHash, emailVerifiedAt: new Date(), ...data },
  });

const createProfessional = (email: string, role: Role = 'PROFESSIONAL', data: object = {}) =>
  createUser(email, role, {
    professional: { create: { firstName: 'Martina', lastName: 'Sosa', ...data } },
  });

type Response = Awaited<ReturnType<typeof post>>;

const cookieOf = (response: Response) => {
  const [header] = (response.get('Set-Cookie') ?? []) as string[];
  return header!.split(';')[0]!;
};

async function login(email: string) {
  const response = await post('auth/login', { email, password: PASSWORD }).expect(200);
  return { cookie: cookieOf(response), token: sessionSchema.parse(response.body).accessToken };
}

const refresh = (cookie: string) => post('auth/refresh').set('Cookie', cookie);
const codeOf = (response: Response) => apiErrorSchema.parse(response.body).code;

/** Envejece los tokens ya cambiados, para salir de los 30 segundos de tolerancia. */
const age = (seconds: number) =>
  prisma.refreshToken.updateMany({
    where: { revokedAt: { not: null } },
    data: { revokedAt: new Date(Date.now() - seconds * 1000) },
  });

async function lastLink(): Promise<string> {
  await app.get(BackgroundTasks).idle();
  return /#token=([\w-]+)/.exec(mails.at(-1)!.text)![1]!;
}

const REGISTER = {
  firstName: 'Lucía',
  lastName: 'García',
  email: 'lucia@cetis.test',
  password: PASSWORD,
  acceptTerms: true,
};

describe('sesión obligatoria', () => {
  it('un endpoint que nadie protegió responde 401', async () => {
    const response = await get('test-auth/forgotten').expect(401);
    expect(codeOf(response)).toBe('UNAUTHENTICATED');
  });

  it('el catálogo sigue siendo público', async () => {
    for (const path of ['health', 'specialties', 'workshops']) await get(path).expect(200);
  });

  it('rechaza un token firmado con otra clave, vencido o sin firma', async () => {
    const { id } = await createUser('a@cetis.test');
    const jwt = app.get(JwtService, { strict: false });
    const unsigned = [
      { alg: 'none', typ: 'JWT' },
      { sub: id, exp: 9_999_999_999 },
    ]
      .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
      .join('.');
    for (const token of [
      new JwtService({ secret: 'otra-clave-de-mas-de-32-caracteres!!' }).sign({ sub: id }),
      jwt.sign({ sub: id }, { expiresIn: -1 }),
      `${unsigned}.`,
    ]) {
      await get('auth/me', token).expect(401);
    }
    await get('auth/me', jwt.sign({ sub: id })).expect(200);
  });
});

describe('roles', () => {
  const access = async (email: string) => {
    const { token } = await login(email);
    const status = async (path: string) =>
      (await post(path).set('Authorization', `Bearer ${token}`)).status;
    return { admin: await status('test-auth/admin'), pro: await status('test-auth/pro') };
  };

  it('cada rol entra solo a lo suyo', async () => {
    await createUser('paciente@cetis.test');
    await createProfessional('pro@cetis.test');
    await createUser('admin@cetis.test', 'ADMIN');

    expect(await access('paciente@cetis.test')).toEqual({ admin: 403, pro: 403 });
    expect(await access('pro@cetis.test')).toEqual({ admin: 403, pro: 201 });
    expect(await access('admin@cetis.test')).toEqual({ admin: 201, pro: 403 });
  });

  it('un ADMIN que también atiende usa las dos áreas', async () => {
    await createProfessional('ambas@cetis.test', 'ADMIN');
    expect(await access('ambas@cetis.test')).toEqual({ admin: 201, pro: 201 });
  });

  it('una profesional con el perfil inactivo no entra a /pro', async () => {
    await createProfessional('baja@cetis.test', 'PROFESSIONAL', { isActive: false });
    expect(await access('baja@cetis.test')).toEqual({ admin: 403, pro: 403 });
  });

  it('cambiar el rol o desactivar rige en el pedido siguiente', async () => {
    const { id } = await createUser('admin@cetis.test', 'ADMIN');
    const { token, cookie } = await login('admin@cetis.test');
    const admin = () => post('test-auth/admin').set('Authorization', `Bearer ${token}`);
    await admin().expect(201);

    await prisma.user.update({ where: { id }, data: { role: 'PATIENT' } });
    await admin().expect(403);
    await prisma.user.update({ where: { id }, data: { isActive: false } });
    await admin().expect(401);
    await refresh(cookie).expect(401);
  });
});

describe('login', () => {
  it('entrega la sesión, y el refresh token solo en una cookie httpOnly', async () => {
    await createProfessional('pro@cetis.test');
    const response = await post('auth/login', { email: ' PRO@cetis.test ', password: PASSWORD });

    const session = sessionSchema.parse(response.body);
    expect(session.user).toMatchObject({ firstName: 'Martina', role: 'PROFESSIONAL' });
    expect(session.user.professionalId).toBeTruthy();
    const [header] = response.get('Set-Cookie')!;
    expect(header).toMatch(/HttpOnly/);
    expect(header).toMatch(/SameSite=Lax/);
    expect(header).toMatch(/Path=\/api\/v1\/auth/);
    expect(JSON.stringify(response.body)).not.toContain(cookieOf(response).split('=')[1]);

    const me = await get('auth/me', session.accessToken).expect(200);
    expect(sessionUserSchema.parse(me.body)).toEqual(session.user);
  });

  it('todos los rechazos son iguales', async () => {
    await createUser('existe@cetis.test');
    await createUser('inactiva@cetis.test', 'PATIENT', { isActive: false });
    await createUser('sinverificar@cetis.test', 'PATIENT', { emailVerifiedAt: null });
    await createUser('invitada@cetis.test', 'PROFESSIONAL', { passwordHash: null });

    const responses = [
      await post('auth/login', { email: 'existe@cetis.test', password: 'incorrecta' }),
      await post('auth/login', { email: 'noexiste@cetis.test', password: PASSWORD }),
      await post('auth/login', { email: 'inactiva@cetis.test', password: PASSWORD }),
      await post('auth/login', { email: 'sinverificar@cetis.test', password: PASSWORD }),
      await post('auth/login', { email: 'invitada@cetis.test', password: PASSWORD }),
    ];
    expect(codeOf(responses[0]!)).toBe('INVALID_CREDENTIALS');
    for (const { status, body } of responses) {
      expect({ status, body }).toEqual({ status: 401, body: responses[0]!.body });
    }
  });

  it('tarda parecido exista o no el correo', async () => {
    const median = async (prefix: string) => {
      const times: number[] = [];
      for (let i = 0; i < 7; i++) {
        const start = performance.now();
        await post('auth/login', { email: `${prefix}${i}@cetis.test`, password: 'incorrecta' });
        times.push(performance.now() - start);
      }
      return times.sort((a, b) => a - b)[3]!;
    };
    for (let i = 0; i < 7; i++) await createUser(`existe${i}@cetis.test`);
    await median('calentar');
    const [missing, existing] = [await median('noexiste'), await median('existe')];
    // Sin la comparación señuelo la diferencia es de unas diez veces.
    expect(missing / existing).toBeGreaterThan(0.5);
    expect(missing / existing).toBeLessThan(2);
  });

  it('el sexto intento en un minuto responde 429, sin afectar a otra cuenta', async () => {
    await createUser('otra@cetis.test');
    const attempt = () =>
      post('auth/login', { email: 'victima@cetis.test', password: 'incorrecta' });
    for (let i = 0; i < 5; i++) expect((await attempt()).status).toBe(401);

    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(codeOf(blocked)).toBe('RATE_LIMITED');
    expect(Number(blocked.get('Retry-After'))).toBeGreaterThan(0);
    // Cambiar mayúsculas o espacios no saltea el límite.
    const disguised = { email: ' Victima@CETIS.test', password: 'x' };
    expect((await post('auth/login', disguised)).status).toBe(429);
    await login('otra@cetis.test');
  });

  it('frena a quien prueba muchos correos desde la misma IP', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) {
      statuses.push((await post('auth/forgot-password', { email: `u${i}@cetis.test` })).status);
    }
    expect(statuses.slice(0, 30).every((status) => status === 204)).toBe(true);
    expect(statuses[30]).toBe(429);
  });
});

describe('refresh', () => {
  beforeEach(() => createUser('a@cetis.test'));

  it('entrega una cookie nueva y anula la anterior', async () => {
    const { cookie } = await login('a@cetis.test');
    const response = await refresh(cookie).expect(200);
    expect(cookieOf(response)).not.toBe(cookie);
    await refresh(cookie).expect(401);
    await refresh(cookieOf(response)).expect(200);
  });

  it('dos pestañas a la vez: una gana, y la otra reintenta con la cookie nueva', async () => {
    const { cookie } = await login('a@cetis.test');
    const responses = await Promise.all([refresh(cookie), refresh(cookie)]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 401]);
    // La que perdió no borra la cookie que acaba de guardar la otra.
    expect(responses.find((r) => r.status === 401)!.get('Set-Cookie')).toBeUndefined();
    await refresh(cookieOf(responses.find((r) => r.status === 200)!)).expect(200);
  });

  it('reutilizar un token viejo cierra todas las sesiones de ese usuario, y solo de él', async () => {
    await createUser('b@cetis.test');
    const other = await login('b@cetis.test');
    const phone = await login('a@cetis.test');
    const laptop = await login('a@cetis.test');
    const renewed = cookieOf(await refresh(laptop.cookie));
    await age(31);

    await refresh(laptop.cookie).expect(401);
    await refresh(renewed).expect(401);
    await refresh(phone.cookie).expect(401);
    await refresh(other.cookie).expect(200);
  });

  it('volver con una sesión cerrada no cierra las demás', async () => {
    const closed = await login('a@cetis.test');
    await post('auth/logout').set('Cookie', closed.cookie).expect(204);
    const current = await login('a@cetis.test');
    await age(31);
    await refresh(closed.cookie).expect(401);
    await refresh(current.cookie).expect(200);
  });

  it('dura 30 días desde el último uso', async () => {
    const { cookie } = await login('a@cetis.test');
    const { expiresAt } = await prisma.refreshToken.findFirstOrThrow();
    expect(Math.round((expiresAt.getTime() - Date.now()) / 86_400_000)).toBe(30);
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date() } });
    await refresh(cookie).expect(401);
  });

  it('exige que el pedido venga de la web', async () => {
    const { cookie } = await login('a@cetis.test');
    await refresh(cookie).set('Origin', 'https://otro.test').expect(403);
    await refresh(cookie).unset('Origin').expect(403);
    await post('auth/logout').set('Cookie', cookie).set('Origin', 'null').expect(403);
    await refresh(cookie).expect(200);
  });

  it('sin cookie responde 401', async () => {
    await post('auth/refresh').expect(401);
  });
});

describe('registro', () => {
  it('crea la cuenta, que se usa recién al verificar el correo', async () => {
    await post('auth/register', REGISTER).expect(204);
    const token = await lastLink();
    expect(mails).toHaveLength(1);
    await post('auth/login', REGISTER).expect(401);

    await post('auth/verify-email', { token }).expect(204);
    await login(REGISTER.email);
    const again = await post('auth/verify-email', { token }).expect(422);
    expect(codeOf(again)).toBe('INVALID_TOKEN');

    const user = await prisma.user.findUniqueOrThrow({ where: { email: REGISTER.email } });
    expect(user).toMatchObject({ role: 'PATIENT', termsAcceptedAt: expect.any(Date) });
  });

  it('con un correo que ya tiene cuenta responde igual, no la toca y avisa a su dueño', async () => {
    const before = await createProfessional(REGISTER.email);
    const { status, body } = await post('auth/register', REGISTER);
    await app.get(BackgroundTasks).idle();

    expect({ status, body }).toEqual({ status: 204, body: {} });
    expect(mails.map((mail) => mail.subject)).toEqual(['Ya tenés una cuenta']);
    expect(await prisma.user.findUniqueOrThrow({ where: { id: before.id } })).toEqual(before);
  });

  it('no deja apropiarse de la cuenta de una profesional invitada', async () => {
    await createProfessional(REGISTER.email, 'PROFESSIONAL');
    await prisma.user.updateMany({ data: { passwordHash: null, emailVerifiedAt: null } });
    await post('auth/register', REGISTER).expect(204);
    await app.get(BackgroundTasks).idle();
    expect((await prisma.user.findFirstOrThrow()).passwordHash).toBeNull();
  });

  it('quien no verificó puede registrarse de nuevo: vale el último enlace', async () => {
    await post('auth/register', REGISTER);
    const first = await lastLink();
    await post('auth/register', { ...REGISTER, password: 'otra-clave-larga' });
    const second = await lastLink();

    await post('auth/verify-email', { token: first }).expect(422);
    await post('auth/verify-email', { token: second }).expect(204);
    await post('auth/login', { ...REGISTER, password: 'otra-clave-larga' }).expect(200);
  });

  it.each([
    ['sin aceptar los términos', { acceptTerms: false }, 'acceptTerms'],
    ['con una contraseña corta', { password: '123456789' }, 'password'],
  ])('%s responde 400', async (_name, data, path) => {
    const { body } = await post('auth/register', { ...REGISTER, ...data }).expect(400);
    expect(body.details).toEqual([expect.objectContaining({ path })]);
  });

  it('ignora un rol mandado a mano', async () => {
    await post('auth/register', { ...REGISTER, role: 'ADMIN' });
    await lastLink();
    expect((await prisma.user.findFirstOrThrow()).role).toBe('PATIENT');
  });
});

describe('recuperar la contraseña', () => {
  it('cambia la contraseña, cierra las demás sesiones y abre una nueva', async () => {
    await createUser('a@cetis.test');
    const old = await login('a@cetis.test');
    await post('auth/forgot-password', { email: 'a@cetis.test' }).expect(204);
    const body = { token: await lastLink(), password: 'clave-nueva-larga' };

    const response = await post('auth/reset-password', body).expect(200);
    await refresh(old.cookie).expect(401);
    await refresh(cookieOf(response)).expect(200);
    await post('auth/login', { email: 'a@cetis.test', password: PASSWORD }).expect(401);
    await post('auth/reset-password', body).expect(422);
  });

  it('con un correo sin cuenta o desactivado responde igual y no manda nada', async () => {
    await createUser('inactiva@cetis.test', 'PATIENT', { isActive: false });
    for (const email of ['noexiste@cetis.test', 'inactiva@cetis.test']) {
      await post('auth/forgot-password', { email }).expect(204);
    }
    await app.get(BackgroundTasks).idle();
    expect(mails).toHaveLength(0);
  });

  it('el enlace vence en una hora y no sirve para otra cosa', async () => {
    await createUser('a@cetis.test');
    await post('auth/forgot-password', { email: 'a@cetis.test' });
    const token = await lastLink();
    await post('auth/accept-invite', { token, password: PASSWORD }).expect(422);
    const { expiresAt } = await prisma.userToken.findFirstOrThrow();
    expect(Math.round((expiresAt.getTime() - Date.now()) / 60_000)).toBe(60);
    await prisma.userToken.updateMany({ data: { expiresAt: new Date() } });
    await post('auth/reset-password', { token, password: PASSWORD }).expect(422);
  });
});

describe('invitaciones', () => {
  const invite = async () => {
    const { id } = await createProfessional('pro@cetis.test');
    await prisma.user.update({
      where: { id },
      data: { passwordHash: null, emailVerifiedAt: null },
    });
    await app.get(AuthService).sendInvite(id);
    return { id, body: { token: await lastLink(), password: PASSWORD } };
  };

  it('sirve una sola vez, aunque lleguen dos pedidos juntos', async () => {
    const { body } = await invite();
    const accept = () => post('auth/accept-invite', body);
    const statuses = (await Promise.all([accept(), accept()])).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 422]);
    await login('pro@cetis.test');
  });

  it('vence a los 7 días', async () => {
    const { body } = await invite();
    const { expiresAt } = await prisma.userToken.findFirstOrThrow();
    expect(Math.round((expiresAt.getTime() - Date.now()) / 86_400_000)).toBe(7);
    await prisma.userToken.updateMany({ data: { expiresAt: new Date() } });
    await post('auth/accept-invite', body).expect(422);
  });

  it('reenviarla anula la anterior, y no se manda a quien ya tiene contraseña', async () => {
    const { id, body } = await invite();
    await app.get(AuthService).sendInvite(id);
    await post('auth/accept-invite', body).expect(422);
    await post('auth/accept-invite', { ...body, token: await lastLink() }).expect(200);
    await expect(app.get(AuthService).sendInvite(id)).rejects.toMatchObject({ code: 'P2025' });
  });
});

describe('secretos', () => {
  it('la base no guarda contraseñas ni tokens en claro', async () => {
    await post('auth/register', REGISTER);
    const token = await lastLink();
    await createUser('a@cetis.test');
    const { cookie } = await login('a@cetis.test');

    const dump = JSON.stringify([
      await prisma.user.findMany(),
      await prisma.userToken.findMany(),
      await prisma.refreshToken.findMany(),
    ]);
    for (const secret of [PASSWORD, token, cookie.split('=')[1]!]) {
      expect(dump).not.toContain(secret);
    }
    expect(dump).toContain('$argon2id$');
  });

  it('un JSON mal formado o un correo que falla no dejan secretos en los logs', async () => {
    const written: string[] = [];
    const capture = (chunk: unknown) => written.push(String(chunk)) > 0;
    const spies = [
      vi.spyOn(process.stdout, 'write').mockImplementation(capture),
      vi.spyOn(process.stderr, 'write').mockImplementation(capture),
    ];
    try {
      const broken = await post('auth/login')
        .set('Content-Type', 'application/json')
        .send(`{"email":"a@cetis.test","password":"${PASSWORD}"`);
      expect(broken.status).toBe(400);
      send.mockImplementationOnce((mail) => Promise.reject(new Error(`no salió: ${mail.text}`)));
      await post('auth/register', REGISTER).expect(204);
      await app.get(BackgroundTasks).idle();
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }
    const log = written.join('');
    expect(log).toContain('register falló');
    expect(log).not.toContain(PASSWORD);
    expect(log).not.toContain('#token=');
    expect(log).not.toContain(REGISTER.email);
  });

  it('purge-tokens borra solo lo vencido hace más de 30 días', async () => {
    const { id: userId } = await createUser('a@cetis.test');
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000);
    await prisma.refreshToken.createMany({
      data: [-31, -29, 1].map((d) => ({ userId, tokenHash: `t${d}`, expiresAt: day(d) })),
    });
    await app.get(SessionsService).purge();
    const left = await prisma.refreshToken.findMany({ orderBy: { expiresAt: 'asc' } });
    expect(left.map((token) => token.tokenHash)).toEqual(['t-29', 't1']);
  });
});
