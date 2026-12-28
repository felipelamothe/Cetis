# Cetis

Sistema de turnos y gestión para **Cetis – Centro Terapéutico de Intervención en Salud**: psicología, terapia ocupacional, fonoaudiología, psicopedagogía, musicoterapia y rehabilitación visual.

Reemplaza la gestión por WhatsApp, llamadas y planillas con tres aplicaciones conectadas a la misma base:

| Aplicación | Ruta | Para quién |
|---|---|---|
| **Web de reservas** | `/` | Pacientes y responsables: eligen profesional, ven horarios reales, piden turno y cancelan. También muestra talleres y cursos |
| **Agenda de profesionales** | `/pro` | Profesionales, desde el celular (Android o iPhone): su día, solicitudes de la web, turnos fijos, asistencia, horarios |
| **Panel** | `/admin` | Administración: todas las agendas, pacientes, salas, configuración |

## Estado

Está lista la **base técnica** (etapa 3, salvo las pantallas de cuenta), ajustada a lo que respondió el centro en el [relevamiento](docs/backlog.md#decisiones-cerradas). De las pantallas del MVP están el inicio, en parte, y Talleres.

| Funciona hoy | Falta |
|---|---|
| Monorepo, infraestructura local, lint, tests, build y CI en cada pull request | Pantallas de ingreso y registro: es **lo próximo** (E3-06) |
| Modelo de datos completo, con garantías contra turnos superpuestos | Proteger `main` (E3-07): necesita un plan pago de GitHub |
| Cuentas en la API: registro, ingreso, sesiones, recuperación, invitaciones y permisos por rol | Alta de profesionales y administradores desde el panel (E4.1) |
| API con validación, errores uniformes, Swagger y dos módulos públicos (`specialties`, `workshops`) | Los demás módulos del backend |
| Reglas del centro (edades, cargos, datos obligatorios) como funciones con tests | Los endpoints que las aplican (E4.2 y E4.3) |
| Web con design tokens, navegación de las tres áreas, e inicio y talleres conectados a la API | El resto de las pantallas: cada ruta indica qué ítem del backlog la resuelve |

> La API ya exige sesión, pero las páginas `/pro` y `/admin` todavía se abren sin ingresar. No muestran datos; igual, **no publicar el sitio antes de completar E3-06**.

## Cómo funciona el centro

Lo que más condiciona el código. El detalle y lo que falta definir, en el [backlog](docs/backlog.md#decisiones-cerradas).

- **No hay recepción:** cada profesional maneja sus turnos y pacientes, y un admin ve todo el centro.
- Una reserva web queda **pendiente** hasta que la profesional la acepta. Mientras tanto ocupa el horario. Si no responde, se cancela sola 24 horas antes, sin cargo.
- En cada sala trabaja una sola profesional a la vez.
- Los avisos al paciente salen por un botón que abre WhatsApp con el turno escrito.
- Se reserva por la web **hasta 48 horas antes**. Se cancela sin cargo **hasta 24 horas antes**; después, o si el paciente falta, la sesión se abona.
- Cada profesional define sus horarios, cuáles publica, qué edades atiende, si trabaja en feriados y si acepta obra social.
- La duración depende del área: de 30 a 60 minutos. La primera entrevista puede ser virtual.
- Para reservar hacen falta nacimiento, DNI, obra social y motivo de derivación. Si es menor, también un adulto referente.

## Arquitectura en breve

```mermaid
flowchart LR
  W["Next.js<br/>/ · /pro · /admin"] -->|REST /api/v1| A["NestJS<br/>monolito modular"]
  A --> D[("PostgreSQL 16")]
  A --> M["Correo"]
```

- Toda regla de negocio vive en el backend, y la base tiene la última palabra: dos personas no pueden reservar el mismo horario ni aunque toquen a la vez.
- Los instantes se guardan en UTC. Las reglas semanales, en hora local del centro.
- Los turnos fijos existen como filas reales con 12 semanas de anticipación, así la web los ve ocupados.

## Stack

| Capa | Tecnología |
|---|---|
| Monorepo | pnpm workspaces, Turborepo, TypeScript |
| Web | Next.js (App Router), React, Tailwind CSS, Radix / shadcn, TanStack Query, React Hook Form |
| API | NestJS, Prisma, Passport + JWT, argon2id, `@nestjs/schedule`, Swagger |
| Compartido | Zod (contratos), Luxon (fechas) |
| Base y correo | PostgreSQL 16, Nodemailer + React Email, Mailpit en desarrollo |
| Tests | Vitest, Supertest, Testcontainers, Playwright |

## Levantarlo en tu máquina

Necesitás **Node 22.12 o superior** (recomendado 24, el de `.nvmrc`), **pnpm** (`npm i -g pnpm`) y **Docker**.

```bash
git clone https://github.com/felipelamothe/Cetis.git
cd Cetis

cp .env.example .env     # 1. Variables de entorno: sirve tal cual para desarrollo
pnpm install             # 2. Dependencias
pnpm infra:up            # 3. PostgreSQL y Mailpit; espera a que estén listos
pnpm db:migrate          # 4. Tablas y constraints
pnpm db:seed             # 5. ADMIN, especialidades, salas, feriados, y profesionales y talleres de ejemplo
pnpm dev                 # 6. API y web, con recarga automática
```

| Qué | Dónde |
|---|---|
| Web | http://localhost:3000 |
| Talleres | http://localhost:3000/talleres |
| Agenda de profesionales | http://localhost:3000/pro |
| Panel | http://localhost:3000/admin |
| API | http://localhost:4000/api/v1/health |
| Swagger | http://localhost:4000/api/docs |
| Correos enviados | http://localhost:8025 |
| Explorar la base | `pnpm db:studio` |

Funciona si el inicio muestra las seis especialidades: vienen de la base, a través de la API.

> **¿Ya lo tenías levantado antes del relevamiento?** Corré `pnpm db:reset`: borra tu base local y la recrea con las salas, especialidades y políticas nuevas.

### Probar el ingreso

Mientras no estén las pantallas, se prueba desde [Swagger](http://localhost:4000/api/docs):

1. `POST /auth/login` con `admin@cetis.test` y `cetis-admin-local` (los de `.env.example`).
2. Copiá el `accessToken`, tocá **Authorize** y pegalo.
3. `GET /auth/me` devuelve quién sos.

Las profesionales de ejemplo no tienen contraseña. Para darle una: `POST /auth/forgot-password` con su correo (`alejandra.gonzalez@cetis.test`), abrí el mensaje en [Mailpit](http://localhost:8025) y mandá a `POST /auth/reset-password` el token que está en el enlace, después de `#token=`.

### Si algo falla

| Síntoma | Solución |
|---|---|
| `port is already allocated` (5432) | Ya tenés un Postgres corriendo. Apagalo, o cambiá el puerto en `docker/docker-compose.yml` y en `DATABASE_URL` |
| "Variables de entorno inválidas" | Falta `.env` o una variable nueva. Comparalo con `.env.example` |
| "No pudimos cargar las especialidades" | La API no está corriendo o no llega a la base. Probá `/api/v1/health` |
| `test:int`: "Log stream ended" (Fedora y otros con SELinux) | `TESTCONTAINERS_RYUK_DISABLED=true pnpm test:int` |
| `Cannot find module '../generated/prisma'` | `pnpm db:generate` |
| Prisma no puede bajar su motor | Descarga de `binaries.prisma.sh` la primera vez. Revisá proxy o firewall |

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | API y web en desarrollo |
| `pnpm check` | Lint, tipos, tests unitarios y formato. **Antes de cada commit** |
| `pnpm test` | Tests unitarios |
| `pnpm test:int` | Tests de integración. Levanta su propio Postgres con Docker |
| `pnpm test:e2e` | Playwright, con la base migrada y con seed. La primera vez: `pnpm --filter @cetis/web exec playwright install chromium` |
| `pnpm build` · `pnpm start` | Versión de producción |
| `pnpm format` | Formatea el código |
| `pnpm infra:up` · `infra:down` · `infra:logs` | PostgreSQL y Mailpit |
| `pnpm db:migrate` | Aplica migraciones, o crea una si cambió el schema |
| `pnpm db:reset` | **Borra la base**, la recrea y carga el seed |
| `pnpm db:seed` · `db:generate` · `db:studio` · `db:deploy` | Ver [database.md](docs/database.md#6-trabajar-con-migraciones) |

Para un solo paquete: `pnpm --filter @cetis/api test`.

## Estructura

```text
apps/api          NestJS: módulos, Prisma, migraciones, seed
apps/web          Next.js: web de pacientes, /pro y /admin
packages/shared   Contratos Zod, enums, errores, políticas y fechas
packages/config   ESLint, Prettier y tsconfig
docker            PostgreSQL y Mailpit para desarrollo
docs              Documentación
```

El árbol completo, con lo que existe y lo previsto, está en [architecture.md](docs/architecture.md#2-estructura-del-repositorio).

## Documentación

| Documento | Para qué |
|---|---|
| [docs/backlog.md](docs/backlog.md) | Qué sigue, con criterios de aceptación, decisiones cerradas y pendientes |
| [docs/architecture.md](docs/architecture.md) | Módulos, reglas R1–R18, disponibilidad, turnos fijos, API, seguridad |
| [docs/database.md](docs/database.md) | Schema, constraints, migraciones, seed |
| [docs/mockup.md](docs/mockup.md) | Cada pantalla, design tokens, textos, contratos |

## Cómo trabajar

1. Tomá un ítem del [backlog](docs/backlog.md) y creá una rama: `e4.2-01-calculo-horarios`.
2. Si hay endpoint nuevo, empezá por su esquema en `packages/shared`.
3. Copiá la estructura de `apps/api/src/modules/specialties`. Todo endpoint exige sesión: sumá `@Roles('ADMIN')` en `/admin`, `@ProfessionalOnly()` en `/pro`, o `@Public()` si es abierto.
4. Test de integración para cada regla que dependa de la base.
5. `pnpm check` en verde y pull request.
6. Mergear solo con el check `verificar` en verde. GitHub todavía no lo impide.

Convenciones: código en inglés, textos de interfaz y documentación en español. Fechas, solo con `packages/shared/src/time.ts`.

## Glosario

| Interfaz | Código |
|---|---|
| Turno | `Appointment` |
| Turno fijo, serie | `RecurringAppointment` |
| Paciente | `Patient` |
| Responsable, adulto referente | `guardian*` |
| Motivo de derivación | `referralReason` |
| Obra social | `healthInsurance` |
| Profesional | `Professional` |
| Especialidad | `Specialty` |
| Sala | `Room` |
| Primera entrevista | `AppointmentKind.INTERVIEW` |
| Taller, curso | `Workshop` |
| A abonar (falta, cancelación tardía) | `chargeReason` |
| Horario de atención | `AvailabilityRule` |
| Bloqueo, vacaciones, ausencia | `AvailabilityException` |
| Feriado | `Holiday` |
| Pendiente · Confirmado · Atendido · Ausente · Cancelado | `PENDING` · `CONFIRMED` · `ATTENDED` · `ABSENT` · `CANCELLED` |
| Auditoría | `AuditLog` |

## Privacidad

Que alguien se atienda en un centro terapéutico ya es información sensible, y el sistema ahora prevé guardar DNI, obra social y motivo de derivación. **No cargar datos reales antes del asesoramiento legal (E1-05).** Este repositorio **nunca** lleva datos reales de pacientes: ni en tests, ni en el seed, ni en capturas, ni en issues. Tampoco secretos: van en `.env`, que no se versiona. Detalle en [architecture.md](docs/architecture.md#13-seguridad-y-privacidad).
