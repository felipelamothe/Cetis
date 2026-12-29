# Arquitectura

Cómo está armado Cetis y por qué. La fuente de alcance y reglas es el **Documento técnico v0.1 (diciembre 2026)**. Donde este documento se aparta de aquel, está dicho y justificado en [Diferencias con el documento técnico](#15-diferencias-con-el-documento-técnico).

Documentos relacionados: [modelo de datos](database.md) · [pantallas y design tokens](mockup.md) · [backlog](backlog.md)

## Índice

1. [Vista general](#1-vista-general)
2. [Estructura del repositorio](#2-estructura-del-repositorio)
3. [Módulos del backend](#3-módulos-del-backend)
4. [Reglas de negocio (R1–R18)](#4-reglas-de-negocio-r1r18)
5. [Fechas y zona horaria](#5-fechas-y-zona-horaria)
6. [Cálculo de disponibilidad](#6-cálculo-de-disponibilidad)
7. [Turnos: reserva, concurrencia y estados](#7-turnos-reserva-concurrencia-y-estados)
8. [Turnos fijos (recurrentes)](#8-turnos-fijos-recurrentes)
9. [Tareas programadas y notificaciones](#9-tareas-programadas-y-notificaciones)
10. [API REST](#10-api-rest)
11. [Autenticación y autorización](#11-autenticación-y-autorización)
12. [Frontend](#12-frontend)
13. [Seguridad y privacidad](#13-seguridad-y-privacidad)
14. [Testing y despliegue](#14-testing-y-despliegue)
15. [Diferencias con el documento técnico](#15-diferencias-con-el-documento-técnico)

---

## 1. Vista general

Tres experiencias, una API y una base. Lo que se carga en una aparece en las otras porque todas leen y escriben las mismas filas: no hay sincronización.

```mermaid
flowchart TD
  P["Paciente o responsable"] --> W1["/ · Web de reservas"]
  PR["Profesional"] --> W2["/pro · PWA en el celular"]
  R["Administración"] --> W3["/admin · Panel"]

  subgraph WEB["apps/web · Next.js"]
    W1
    W2
    W3
  end

  WEB -->|"HTTPS · REST /api/v1"| API

  subgraph API["apps/api · NestJS (monolito modular)"]
    direction LR
    M1["auth · users"]
    M2["patients · professionals · specialties · rooms"]
    M3["availability · appointments · recurrences"]
    M4["notifications · reports · audit · settings"]
  end

  API --> DB[("PostgreSQL 16")]
  API -->|SMTP| MAIL["Proveedor de correo<br/>(Mailpit en desarrollo)"]
  CRON["Tareas programadas<br/>dentro de la API"] --> API
```

Principios que ordenan el resto:

- **Toda regla de negocio vive en el backend.** El frontend nunca decide si un horario está libre: pregunta.
- **La base tiene la última palabra.** El servicio valida para dar un buen mensaje; las constraints garantizan que no haya dos turnos superpuestos.
- **Un contrato, dos lados.** Los esquemas Zod de `packages/shared` validan la entrada en la API, tipan el cliente web y generan Swagger.
- **Monolito modular.** Un solo proceso, un solo despliegue. Con el volumen de un centro, separar servicios agregaría fallas sin resolver ningún problema.

### Un turno, visto desde las tres aplicaciones

```mermaid
sequenceDiagram
  actor L as Lucía (web)
  participant API
  participant DB as PostgreSQL
  actor M as Profesional (/pro)
  actor R as ADMIN (/admin)

  L->>API: GET /professionals/:id/availability
  API-->>L: horarios FREE y TAKEN
  L->>API: POST /me/appointments
  API->>DB: INSERT turno + auditoría + correo en cola (una transacción)
  DB-->>API: ok
  API-->>L: 201 · "Solicitud enviada" (PENDING)
  M->>API: GET /pro/agenda (al volver a la app o cada 60 s)
  API-->>M: "Julia S. · Reservó por la web · Pendiente"
  M->>API: POST /pro/appointments/:id/confirm
  API->>DB: CONFIRMED + aviso al paciente en cola
  R->>API: GET /admin/dashboard (cada 60 s)
  API-->>R: turnos del día + 1
```

No hay WebSockets en el MVP. TanStack Query vuelve a pedir los datos al recuperar el foco y cada 60 segundos en agendas y dashboard. Si alguien actúa sobre datos viejos, la API responde 409 y la pantalla se actualiza.

---

## 2. Estructura del repositorio

`●` existe y funciona · `○` previsto, se crea en el bloque del backlog indicado

```text
cetis/
├─ apps/
│  ├─ api/                              NestJS · puerto 4000
│  │  ├─ prisma/
│  │  │  ├─ schema.prisma               ●
│  │  │  ├─ migrations/                 ● init + constraints SQL
│  │  │  └─ seed.ts                     ●
│  │  ├─ src/
│  │  │  ├─ main.ts                     ● arranque
│  │  │  ├─ configure-app.ts            ● prefijo, CORS, helmet, validación, Swagger
│  │  │  ├─ app.module.ts               ●
│  │  │  ├─ config/env.ts               ● variables de entorno validadas
│  │  │  ├─ prisma/                     ● PrismaService
│  │  │  ├─ common/
│  │  │  │  ├─ errors/                  ● ApiException, errores de Postgres
│  │  │  │  ├─ filters/                 ● formato uniforme de error
│  │  │  │  ├─ guards/                  ● JwtAuthGuard, RolesGuard
│  │  │  │  ├─ decorators/              ● @Public, @Roles, @ProfessionalOnly, @CurrentUser
│  │  │  │  └─ background/              ● trabajo después de responder
│  │  │  └─ modules/
│  │  │     ├─ health/                  ●
│  │  │     ├─ specialties/             ● módulo de referencia, con endpoint y tests
│  │  │     ├─ workshops/               ● cartelera pública de talleres y cursos
│  │  │     ├─ auth/                    ● cuentas y sesiones
│  │  │     └─ users/ patients/ professionals/ availability/ appointments/
│  │  │        recurrences/ rooms/ notifications/ reports/ audit/ settings/
│  │  │                                 ● registrados, vacíos (E4.1 a E4.8); notifications ya envía correos
│  │  └─ test/
│  │     ├─ unit/                       ●
│  │     └─ integration/                ● contra Postgres real
│  └─ web/                              Next.js · puerto 3000
│     ├─ app/
│     │  ├─ (public)/                   ● inicio, talleres · ○ especialidades, profesionales, equipo
│     │  ├─ (patient)/                  ○ reservar, mis-turnos, perfil
│     │  ├─ (auth)/                     ○ login, registro, recuperar
│     │  ├─ pro/                        ● estructura y navegación · ○ pantallas
│     │  ├─ admin/                      ● estructura y navegación · ○ pantallas
│     │  └─ globals.css                 ● design tokens
│     ├─ components/                    ● ui/, nav/, specialty-grid, workshop-list
│     ├─ lib/api-client.ts              ●
│     ├─ proxy.ts                       ○ redirección por rol (E3-06)
│     ├─ public/manifest.webmanifest    ● con el isotipo en icons/
│     └─ e2e/                           ● prueba de humo
├─ packages/
│  ├─ shared/                           ● Zod, enums, códigos de error, políticas, reglas, fechas, WhatsApp
│  └─ config/                           ● eslint, prettier, tsconfig
├─ docker/
│  ├─ docker-compose.yml                ● PostgreSQL 16 + Mailpit
│  └─ docker-compose.prod.yml           ○ (E5-05)
├─ docs/
│  ├─ architecture.md · backlog.md · database.md · mockup.md
├─ .github/                             ● CI y Dependabot
├─ .env.example · .gitignore · .nvmrc · .editorconfig
└─ package.json · pnpm-workspace.yaml · turbo.json
```

Todas las rutas web que lista el documento técnico ya existen. Las que falta implementar muestran una pantalla que dice qué ítem del backlog las resuelve.

---

## 3. Módulos del backend

| Módulo | Responsabilidad | Depende de |
|---|---|---|
| `auth` | Registro, login, refresh, logout, recuperación, invitaciones | `users`, `notifications` |
| `users` | Usuarios, roles, activación | `audit` |
| `patients` | Pacientes con o sin cuenta, responsables, contacto | `audit` |
| `professionals` | Perfiles, especialidades, permisos propios | `users`, `audit` |
| `specialties` | Especialidades del centro | — |
| `rooms` | Salas y su ocupación | — |
| `workshops` | Cartelera de talleres y cursos. No maneja inscripciones ni ocupa la sala en la agenda | — |
| `settings` | Políticas del centro, con caché en memoria | `audit` |
| `availability` | Reglas horarias, bloqueos, feriados, horarios libres | `settings` |
| `appointments` | Reservas, cancelaciones, reprogramaciones, estados, asistencia | `availability`, `settings`, `notifications`, `audit` |
| `recurrences` | Series, materialización, cron diario | `appointments`, `settings` |
| `notifications` | Cola de correos, plantillas, recordatorios | `settings` |
| `reports` | Indicadores del dashboard (solo lectura) | — |
| `audit` | Registro de cambios | — |

Reglas entre módulos:

- Un módulo usa a otro **a través de su servicio exportado**, nunca consultando sus tablas. `reports` es la excepción: solo lee, y sus consultas cruzan tablas por naturaleza.
- Las dependencias van en un solo sentido. Si aparece un ciclo, la lógica compartida está en el módulo equivocado.
- Estructura de cada uno: `<modulo>.module.ts`, `.controller.ts` (fino: valida, autoriza, delega), `.service.ts` (reglas) y, si hace falta, funciones puras en archivos aparte para poder testearlas sin base. `specialties` es el ejemplo a copiar.

---

## 4. Reglas de negocio (R1–R18)

Los valores se guardan en la tabla `Setting` y se editan desde `/admin/configuracion`. Claves, tipos y valores por defecto están en `packages/shared/src/settings.ts`. Lo que cambia según la profesional vive en su perfil. Las reglas que son cálculo puro (R4, R15, R16, R17) están en `packages/shared/src/rules.ts`, con tests.

| # | Regla | Valor por defecto | Clave en `Setting` | Dónde se aplica | A quién |
|---|---|---|---|---|---|
| R1 | Zona horaria del centro | `America/Argentina/Buenos_Aires` | — (`APP_TIMEZONE`) | Toda conversión de fechas | Todos |
| R2 | Anticipación mínima online | 48 horas | `booking.minLeadMinutes` | `availability` + `appointments` | Paciente |
| R3 | Horizonte máximo online | 60 días | `booking.maxHorizonDays` | `availability` + `appointments` | Paciente |
| R4 | Cancelación sin cargo | Hasta 24 h antes | `cancellation.minHours` | `appointments` | Paciente |
| R5 | Cancelación tardía | El paciente no cancela online: le escribe a la profesional, y la sesión se abona (R15) | — | `appointments` → `CANCELLATION_WINDOW_CLOSED` | Paciente |
| R6 | Un paciente no tiene dos turnos superpuestos | — | — | `appointments`, con lock por paciente | Todos |
| R7 | Máximo de turnos futuros por la web | Sin límite | `booking.maxUpcomingPerPatient` | `appointments` | Paciente |
| R8 | Horizonte de los turnos fijos | 12 semanas | `recurrence.horizonWeeks` | `recurrences` | Sistema |
| R9 | `ATTENDED`, `ABSENT` y `CANCELLED` son finales | — | — | `appointments` | Solo ADMIN los revierte |
| R10 | Marcar asistencia | Desde la hora de inicio | — | `appointments` → `ATTENDANCE_TOO_EARLY` | Todos |
| R11 | Un turno cancelado libera el horario | — | — | Constraints (`WHERE status <> 'CANCELLED'`) | Todos |
| R12 | Profesional inactiva no aparece en la web | — | — | Consultas del catálogo; al desactivar se resuelven sus turnos futuros | Paciente |
| R13 | Feriados | Se atienden solo si la profesional lo indica | `Professional.worksHolidays` | `availability`, `recurrences` | Paciente, sistema |
| R14 | Una reserva web queda pendiente | `PENDING` hasta que la profesional responde. Ocupa el horario. Sin respuesta, se cancela 24 h antes | `booking.requestExpiryHours` | `appointments` | Paciente, sistema |
| R15 | Se abona la sesión si el paciente falta o cancela tarde | `NO_SHOW`, `LATE_CANCELLATION` | — (`Appointment.chargeReason`) | `appointments` + constraint | Paciente |
| R16 | Edades que atiende cada profesional | Sin límite | `Professional.minAge`, `maxAge` | `appointments` → `PATIENT_AGE_NOT_ACCEPTED` | Paciente |
| R17 | Datos completos para reservar | Nacimiento, DNI, obra social, motivo de derivación, contacto; adulto referente si es menor | — | `patients`, `appointments` → `PATIENT_DATA_INCOMPLETE` | Paciente |
| R18 | La web ofrece solo los horarios que la profesional publica | Publicado | `AvailabilityRule.onlineBooking` | `availability` | Paciente |

Políticas que el documento deja abiertas y tienen valor por defecto: `booking.slotStepMinutes` (60, si la profesional no definió el suyo) y `notifications.remindRecurring` (sí).

**A quién limitan.** R2, R3, R16, R17 y R18 son para la web. La profesional y ADMIN pueden agendar igual: ya hablaron con el paciente.

**R2 y R14 van juntas.** La solicitud vence 24 h antes y se reserva hasta 48 h antes, así que la profesional tiene al menos un día para responder. `settingsSchema` rechaza un vencimiento igual o mayor que la anticipación.

**R15 registra, no cobra.** `chargeReason` dice que una sesión se debe y por qué. No genera cargo lo que cancela el centro (`CENTER`), lo que la profesional rechaza (`REJECTED`) o no responde (`EXPIRED`), ni lo que todavía estaba en `PENDING`. Quien cancela en nombre del paciente puede perdonarlo (`waiveCharge`).

**Relación obligatoria entre R3 y R8.** Los turnos fijos se generan a 12 semanas (84 días) y la web reserva hasta 60 días. Si la web llegara más lejos, un paciente podría tomar un horario fijo que todavía no existe como fila. `settingsSchema` rechaza esa combinación.

---

## 5. Fechas y zona horaria

Tres representaciones que no se mezclan:

| Qué | Ejemplo | Dónde se usa |
|---|---|---|
| **Instante** | `2026-12-15T17:00:00Z` | Turnos, bloqueos, auditoría. `timestamptz` en la base, `Date` en código |
| **Fecha local** | `2026-12-15` | Feriados, vigencia de reglas, inicio y fin de series. Columna `date` |
| **Minuto local** | `840` (14:00) | Horarios de atención y series. Entero de 0 a 1440 |

Reglas de trabajo:

1. Se convierte solo con las funciones de `packages/shared/src/time.ts` (Luxon). Nunca sumar ni restar 3 horas a mano.
2. "Qué día es" se calcula en la zona del centro, no en la del servidor. A las 22:30 del martes en Buenos Aires, en UTC ya es miércoles.
3. La API recibe y devuelve ISO 8601 con `Z` u offset. Una fecha sin zona se rechaza con 400.
4. Para pasar de regla semanal a instante se **fija la hora de reloj**, no se suman minutos a la medianoche. Argentina hoy no cambia la hora, pero en un día con cambio de horario sumar 540 minutos no da las 09:00.
5. Las columnas `date` llegan de Prisma como medianoche UTC. Se leen con `toISOString().slice(0, 10)`, nunca con métodos que usen la zona del servidor.

R1 se fija al instalar con `APP_TIMEZONE` y no se edita desde el panel: cambiarla con turnos cargados movería de hora todas las agendas.

---

## 6. Cálculo de disponibilidad

`AvailabilityService.getSlots()` tiene dos modos. La parte que arma y filtra horarios es una función pura, para cubrirla con tests unitarios.

| | Web (paciente) | `/pro` y `/admin` |
|---|---|---|
| R2 anticipación, R3 horizonte | Se aplican | No |
| R13 feriados | Solo si la profesional atiende feriados | Se muestran, con aviso |
| R18 franjas sin publicar | No se ofrecen | Se muestran |
| Sala ocupada por otra profesional | El horario figura ocupado | Se muestra libre y avisa al guardar |
| Agendar fuera del horario de atención | No | Sí, con confirmación (`allowOutsideHours`) |

Algoritmo, para una profesional y un rango `[desde, hasta]`:

```text
para cada día del rango, en la zona del centro:
  si es feriado y la profesional no atiende feriados → siguiente día       (R13, solo web)
  para cada regla vigente ese día (validFrom ≤ día ≤ validTo, mismo weekday):
    si la regla no se publica → siguiente regla                            (R18, solo web)
    inicio = regla.startMinute
    mientras inicio + sesión ≤ regla.endMinute:
      horario = [inicio, inicio + sesión)
      si cumple R2 y R3 (solo web):
        ocupado si se superpone con un turno no cancelado de la profesional,
                   con un bloqueo, o con un turno de otra profesional en la misma sala
        agregar { start, end, FREE | TAKEN }
      inicio += professional.slotStepMinutes ?? booking.slotStepMinutes
```

- **Duración.** Cada especialidad tiene un rango (`minSessionMinutes` a `maxSessionMinutes`) y una duración de primera entrevista (`interviewMinutes`). La profesional elige la suya dentro del rango (`sessionMinutes`). La consulta recibe `kind`, porque una entrevista de 60 minutos entra en menos lugares que una sesión de 45.
- **Paso entre horarios.** Avanzar de a 45 minutos daría 09:00, 09:45, 10:30. Por eso el paso es un dato aparte: 60 por defecto, para empezar en punto, y cada profesional puede cambiarlo. Con sesiones de 30 minutos conviene 30.
- **Sala efectiva.** `regla.roomId`, si no `professional.defaultRoomId`. En sesiones virtuales no hay sala.
- **`TAKEN` sin motivo.** La pantalla de reserva muestra los ocupados tachados. La API nunca dice si es un turno, un bloqueo o la sala.
- **Próximo disponible** (perfil de la profesional) es el primer `FREE` dentro de R3.
- Todas las lecturas del rango se hacen en una sola tanda de consultas, no una por día.

---

## 7. Turnos: reserva, concurrencia y estados

### Reservar desde la web

`POST /me/appointments`, en orden. El primer paso que falla corta con su código de error.

1. El paciente pertenece a la cuenta → si no, `NOT_FOUND` (no se revela que existe).
2. La profesional está activa y atiende la especialidad → `NOT_FOUND`.
3. R2, R3, R16 y R17 → `LEAD_TIME_TOO_SHORT`, `BEYOND_HORIZON`, `PATIENT_AGE_NOT_ACCEPTED`, `PATIENT_DATA_INCOMPLETE`.
4. El horario existe en la disponibilidad → `SLOT_UNAVAILABLE`.
5. Se abre la transacción y se toma un lock por paciente: `SELECT pg_advisory_xact_lock(hashtextextended($patientId, 0))`.
6. R6 y R7, ya dentro del lock → `PATIENT_OVERLAP`, `MAX_UPCOMING_REACHED`.
7. `INSERT` del turno en `PENDING` (R14), del `AuditLog` y del `NotificationLog` en cola. Se confirma todo junto o nada.
8. Si Postgres devuelve `23P01` → `409 SLOT_TAKEN`. El frontend avisa y vuelve a pedir los horarios.

El lock del paso 5 cubre lo que las constraints no ven: dos pedidos simultáneos del mismo paciente con profesionales distintas.

### Dos personas, el mismo horario

```mermaid
sequenceDiagram
  participant A as Paciente A
  participant API
  participant DB as PostgreSQL
  participant B as Paciente B

  A->>API: POST 14:00
  B->>API: POST 14:00
  Note over API: Ambos ven el horario libre
  API->>DB: INSERT (A)
  API->>DB: INSERT (B)
  DB-->>API: ok (A)
  DB-->>API: 23P01 (B)
  API-->>A: 201
  API-->>B: 409 SLOT_TAKEN
  B->>API: GET availability (refresca)
```

Las dos constraints `EXCLUDE` (por profesional y por sala) están en [database.md](database.md#4-constraints-sql). El rango es `[inicio, fin)`: un turno que termina 10:50 y otro que empieza 10:50 conviven. No hay bloqueo temporal del horario mientras el paciente elige; con este volumen, el 409 alcanza.

**Cómo llega el error.** Prisma no tiene un código propio para `EXCLUDE`: lo entrega como `P2039` con el `23P01` en `meta.driverAdapterError.cause`. `common/errors/database-errors.ts` lo resuelve y el filtro global lo convierte en `SLOT_TAKEN`, indicando en `details.resource` si chocó la profesional o la sala.

### Estados

```mermaid
stateDiagram-v2
  [*] --> PENDING: reserva web, o turno fijo en feriado
  [*] --> CONFIRMED: alta manual o serie
  PENDING --> CONFIRMED: la profesional acepta
  PENDING --> CANCELLED: rechaza, no responde, o el paciente desiste
  CONFIRMED --> ATTENDED: "Vino", desde la hora de inicio
  CONFIRMED --> ABSENT: "No vino", desde la hora de inicio
  CONFIRMED --> CANCELLED
  ATTENDED --> CONFIRMED: solo ADMIN
  ABSENT --> CONFIRMED: solo ADMIN
  CANCELLED --> CONFIRMED: solo ADMIN, si sigue libre
```

- **Pendiente ocupa el horario.** Si no, dos personas podrían pedir el mismo y la profesional tendría que elegir. Nadie más puede tomarlo mientras espera respuesta.
- **Sin respuesta, vence.** La tarea `expire-requests` la pasa a `CANCELLED` con `cancellationKind = EXPIRED`, sin cargo. Aceptar también revisa `isRequestExpired()`, por si la tarea todavía no corrió. Los turnos fijos pendientes por feriado no vencen.
- **Rechazar es cancelar** con `cancellationKind = REJECTED`. No hay un estado aparte, para no tocar las constraints, y los indicadores de cancelaciones lo excluyen.
- Aceptar guarda `confirmedAt` y `confirmedById`. Un `PENDING` no recibe recordatorio ni se le marca asistencia.
- Corregir "Vino" por "No vino" es frecuente (un toque equivocado). Quien marcó puede cambiarlo el mismo día; después, solo ADMIN. Cada cambio queda en auditoría.
- Reabrir un turno cancelado puede fallar con `SLOT_TAKEN` si otro ocupó el horario.

### Reprogramar

Es **cancelar y crear en la misma transacción**, en ese orden. Cancelar primero libera el horario, así que se puede mover un turno de 14:00 a 14:30 sin que choque consigo mismo. Si el nuevo horario está ocupado, se revierte todo y el turno original queda intacto.

El turno nuevo guarda `rescheduledFromId`. Con eso se arma el historial, se cuentan los "reprogramados" del dashboard y se manda un solo correo (`RESCHEDULED`) en lugar de una cancelación más una confirmación.

**No genera cargo**, aunque falten menos de 24 h: lo hace la profesional (D-18). El turno original se cancela con `chargeReason` nulo, sin pasar por `chargeOnCancellation()`.

---

## 8. Turnos fijos (recurrentes)

Una serie (`RecurringAppointment`) más **turnos reales** (`Appointment` con `source = RECURRING`). Al existir como filas, la web los ve ocupados y las constraints los protegen sin lógica especial.

### Crear la serie

Cuando la profesional elige repetir todas las semanas o cada 15 días, en una transacción:

1. Se crea la serie y se calculan las fechas con `weeklyDates()`: 12 semanas desde la primera.
2. En los feriados, si la profesional los atiende, la fecha se crea en `PENDING`: ocupa el horario hasta que se habla con el paciente. Si no los atiende, se descarta.
3. Se insertan todas juntas con `createManyAndReturn({ skipDuplicates: true })`, que genera `INSERT … ON CONFLICT DO NOTHING`. Las fechas ocupadas se saltean y vuelven solo las creadas.
4. Si la fecha que la profesional tocó está ocupada, se revierte todo con `SLOT_TAKEN`.
5. Se guarda `generatedUntil`, la auditoría y **un solo** correo (`SERIES_CONFIRMED`).
6. La respuesta detalla lo que faltó: *"Se agendaron 11 de 12 fechas. El martes 2/2 ya estaba ocupado."* Las fechas en feriado vuelven en `toConfirm`.

Más de una vez por semana son dos series, una por día.

> **Por qué no un `try/catch` por fecha.** Es lo que sugiere el pseudocódigo del documento técnico, pero no funciona dentro de una transacción: el primer `23P01` la aborta y los `INSERT` siguientes fallan con *"current transaction is aborted"*. `ON CONFLICT DO NOTHING`, sin indicar columnas, cubre tanto la clave única como las constraints `EXCLUDE`. Está probado en `test/integration/constraints.spec.ts`.

### Extenderla: cron diario, 03:00 hora del centro

Para cada serie activa genera las fechas posteriores a `generatedUntil`, hasta hoy + 12 semanas, con el mismo `INSERT`. Es idempotente por dos vías: `generatedUntil` y `@@unique([recurringId, startsAt])`.

- Una instancia **cancelada no se regenera**: la fila existe.
- Una fecha **salteada por colisión no se reintenta**. Se informa una vez, en el dashboard y a la profesional.
- La quincena se cuenta siempre desde `startDate`, así extender la serie no cambia qué semanas tocan.
- Margen ante fallas: la web reserva a 60 días y las series llegan a 84. El cron puede estar caído hasta 24 días antes de que un horario fijo quede expuesto.

### Operaciones

| En la app | Efecto |
|---|---|
| **Cancelar solo esta semana** | Esa instancia pasa a `CANCELLED`. La serie sigue. |
| **Cambiar día u horario** → solo esta vez | Cancela la instancia y crea un turno suelto (`source = PRO_APP`, `rescheduledFromId`). |
| **Cambiar día u horario** → de acá en adelante | La serie actual termina el día anterior, se cancelan sus instancias futuras y se crea otra serie desde esa fecha. |
| **Dejar de repetir este turno** | El turno abierto se mantiene: la app manda `fromDate` = día siguiente (D-11). `endDate` = día anterior a `fromDate`; se cancelan las instancias `CONFIRMED` o `PENDING` desde `fromDate`. Si no quedan futuras, `isActive = false`. |
| **Vacaciones** | Al crear el bloqueo, la API devuelve los turnos que caen adentro y ofrece cancelarlos con aviso a los pacientes. Nunca los cancela sola. |

---

## 9. Tareas programadas y notificaciones

| Tarea | Frecuencia | Qué hace |
|---|---|---|
| `extend-series` | 03:00 | Extiende los turnos fijos |
| `enqueue-reminders` | Cada 15 min | Encola recordatorios de 24 h |
| `send-notifications` | Cada minuto | Envía la cola de correos |
| `expire-requests` | Cada 15 min | Cancela las solicitudes web sin respuesta (R14) |
| `purge-tokens` | 04:00 | Borra tokens vencidos hace más de 30 días |

Corren dentro de la API con `@nestjs/schedule`, con `timeZone: APP_TIMEZONE`. Cada tarea toma `pg_try_advisory_lock` al empezar: si mañana hay dos réplicas, corre una sola.

### Cola de correos

El servicio de turnos no manda correos: inserta un `NotificationLog` en `QUEUED` dentro de su transacción. El envío es aparte, así que un proveedor caído no rompe una reserva.

- `send-notifications` toma filas con `FOR UPDATE SKIP LOCKED`, de a 20.
- Ante una falla transitoria la fila sigue en `QUEUED` con `scheduledFor` más adelante. Pasa a `FAILED` a las 6 horas, o cuando empieza el turno si es un recordatorio.
- Si el turno se canceló antes del envío, el recordatorio no sale.

| Tipo | Disparador | Destinatario |
|---|---|---|
| `BOOKING_REQUESTED` | Reserva web enviada | Paciente o responsable |
| `BOOKING_REQUESTED_PROFESSIONAL` | Reserva web enviada | Profesional |
| `BOOKING_CONFIRMED` | Reserva aceptada, o turno único creado por el centro | Paciente o responsable |
| `BOOKING_REJECTED` | Reserva rechazada | Paciente o responsable |
| `BOOKING_EXPIRED` | Solicitud vencida sin respuesta | Paciente o responsable |
| `SERIES_CONFIRMED` | Serie creada (uno solo) | Paciente o responsable |
| `REMINDER` | 24 h antes | Paciente o responsable |
| `CANCELLED` | Turno cancelado | Paciente o responsable |
| `CANCELLED_PROFESSIONAL` | Lo canceló el paciente | Profesional |
| `RESCHEDULED` | Turno reprogramado | Paciente o responsable |
| `INVITE`, `PASSWORD_RESET`, `EMAIL_VERIFICATION` | Cuentas | Usuario |

Los tres de cuentas **no pasan por la cola**. Llevan un token que en la base solo existe como hash, así que se envían en el momento. Si fallan, el usuario o el admin pide el reenvío.

**Sin correo no hay aviso.** El alta rápida de `/pro` pide nombre y teléfono, no correo. Esos pacientes no reciben nada automático. El detalle del turno lo muestra ("Sin correo: avisale por WhatsApp").

**WhatsApp.** Es lo que usan los pacientes, y el centro todavía no tiene dominio ni correo institucional: mientras tanto, el correo solo funciona en desarrollo. Un botón abre WhatsApp con el turno ya escrito (E4.7-05), sin costo ni trámites. El paciente lo usa para guardarse el turno o escribirle a la profesional; ella, para avisarle que lo aceptó. Alguien tiene que tocarlo: no sale nada solo. El enlace y el texto están en `packages/shared/src/whatsapp.ts`.

### Recordatorios

Cada 15 minutos se buscan turnos `CONFIRMED` con `startsAt` entre `now + 20h` y `now + 24h` sin un `NotificationLog` de tipo `REMINDER`. El alta usa `ON CONFLICT DO NOTHING` sobre `@@unique([appointmentId, type, channel])`, y por eso correr dos veces no duplica.

Dos consecuencias de esa ventana:

- Un turno creado con menos de 20 h no recibe recordatorio. Es razonable: acaba de recibir la confirmación. Entre 20 y 24 h, lo recibe enseguida.
- Si la API está caída hasta unas 4 horas, los recordatorios de ese lapso salen al volver (D-07). Los de una caída más larga se pierden en parte.

---

## 10. API REST

Base `/api/v1`, JSON. Swagger en `/api/docs` cuando `SWAGGER_ENABLED=true`.

Todo error tiene la misma forma. El frontend decide según `code`; `message` es texto para mostrar.

```json
{
  "statusCode": 409,
  "code": "SLOT_TAKEN",
  "message": "Ese horario acaba de ser reservado.",
  "details": { "resource": "professional" }
}
```

La lista de códigos está en `packages/shared/src/errors.ts`. En el código: `throw new ApiException('CANCELLATION_WINDOW_CLOSED')`.

La validación es declarativa y con los esquemas compartidos:

```ts
@Post()
book(@Body({ schema: bookAppointmentSchema }) body: BookAppointmentInput) { … }
```

### Auth

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/auth/register` | Público | Registro de paciente. No abre sesión: primero se verifica el correo |
| POST | `/auth/login` | Público | Access token + cookie de refresh |
| POST | `/auth/refresh` | Cookie | Renueva el access token |
| POST | `/auth/logout` | Cookie | Cierra la sesión, aunque el access token esté vencido |
| POST | `/auth/forgot-password` | Público | Correo de recuperación |
| POST | `/auth/reset-password` | Público | Nueva contraseña con token. Cierra las demás sesiones y abre una |
| POST | `/auth/accept-invite` | Público | La profesional o un ADMIN define su contraseña |
| POST | `/auth/verify-email` | Público | Confirma el correo con token |
| GET | `/auth/me` | Autenticado | Usuario actual |

### Catálogo público

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/specialties` | Especialidades activas con cantidad de profesionales ● |
| GET | `/professionals?specialty=&q=` | Profesionales activas |
| GET | `/professionals/:id` | Perfil |
| GET | `/professionals/:id/availability?from=&to=&modality=&kind=` | Horarios libres y ocupados |
| GET | `/workshops` | Talleres y cursos publicados que no terminaron ● |

### Paciente

| Método | Ruta | Descripción |
|---|---|---|
| GET · POST | `/me/patients` | Pacientes a cargo. El alta exige los datos de R17 (`registerPatientSchema`) |
| PATCH | `/me/patients/:id` | Editar datos de contacto |
| GET | `/me/appointments?scope=upcoming\|past` | Mis turnos |
| POST | `/me/appointments` | Reservar `{ professionalId, patientId, startsAt, specialtyId?, kind?, modality? }`. Queda en `PENDING` |
| GET | `/me/appointments/:id` | Detalle (pantalla de confirmación) |
| POST | `/me/appointments/:id/cancel` | Cancelar (R4) |

### Profesional

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/pro/agenda?date=` | Agenda del día |
| GET | `/pro/agenda/week?start=` | Vista semanal |
| GET · POST | `/pro/patients?q=` | Sus pacientes y alta rápida |
| GET | `/pro/requests` | Turnos en `PENDING`, el más próximo primero |
| POST | `/pro/appointments` | Agendar `{ patientId, startsAt, kind?, durationMinutes?, repeat? }` |
| GET | `/pro/appointments/:id` | Detalle |
| POST | `/pro/appointments/:id/attendance` | `{ status: "ATTENDED" \| "ABSENT" }` |
| POST | `/pro/appointments/:id/confirm` · `/:id/reject` | Aceptar o rechazar (R14) |
| POST | `/pro/appointments/:id/cancel` | Solo esta instancia `{ requestedBy, waiveCharge?, reason? }` |
| POST | `/pro/appointments/:id/reschedule` | `{ startsAt, scope: "this" \| "following" }` |
| POST | `/pro/recurrences/:id/end` | Dejar de repetir `{ fromDate }` |
| GET · POST · DELETE | `/pro/exceptions` · `/pro/exceptions/:id` | Bloqueos y vacaciones |
| GET · PUT | `/pro/availability-rules` | PUT solo si `canEditAvailability` |

### Panel

Todo `/admin` es solo para `ADMIN`.

| Recurso | Endpoints |
|---|---|
| Dashboard | GET `/admin/dashboard?date=` |
| Turnos | GET `/admin/appointments?professionalId=&specialtyId=&status=&charge=&from=&to=&page=` · POST · PATCH `/:id` · POST `/:id/confirm` · `/:id/reject` · `/:id/cancel` · `/:id/reschedule` · `/:id/attendance` |
| Agendas | GET `/admin/agenda?date=&view=day\|week` |
| Turnos fijos | GET · POST `/admin/recurrences` · POST `/:id/end` |
| Pacientes | GET · POST `/admin/patients` · PATCH `/:id` · GET `/:id/appointments` |
| Salas | GET · POST `/admin/rooms` · PATCH `/:id` · GET `/admin/rooms/occupancy?at=` |
| Talleres | GET · POST `/admin/workshops` · PATCH `/:id` |
| Feriados | GET · POST `/admin/holidays` · DELETE `/:date` |
| Profesionales | GET · POST `/admin/professionals` · PATCH `/:id` · POST `/:id/invite` · PUT `/:id/availability-rules` · POST `/:id/activate` · `/:id/deactivate` |
| Especialidades | GET · POST `/admin/specialties` · PATCH `/:id` |
| Usuarios | GET · POST `/admin/users` · PATCH `/:id` |
| Configuración | GET · PUT `/admin/settings` |
| Auditoría | GET `/admin/audit?entity=&entityId=&page=` |

---

## 11. Autenticación y autorización

### Sesión

| | Access token | Refresh token |
|---|---|---|
| Formato | JWT firmado, `{ sub, role }` | Opaco, 32 bytes aleatorios |
| Duración | 15 minutos | 30 días, se renueva con el uso |
| En el cliente | En memoria, header `Authorization` | Cookie `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/v1/auth` |
| En la base | No se guarda | Solo su SHA-256 (`RefreshToken.tokenHash`) |

- **Rotación.** Cada `/auth/refresh` revoca el token usado y entrega otro. Los 30 días se cuentan desde el último uso: una profesional que abre la app todas las semanas no vuelve a ingresar.
- **Reutilización.** Un token ya revocado que reaparece indica robo: se revocan todas las sesiones del usuario. Excepción: si se revocó hace menos de 30 segundos son dos pestañas renovando a la vez. Responde 401 y el cliente reintenta una vez, porque la cookie ya es la nueva.
- **Salir o cambiar la contraseña** borra las filas de `RefreshToken`; `revokedAt` queda solo para los tokens ya cambiados. Si se marcaran igual, un celular viejo que vuelve con su cookie parecería un robo y cerraría las sesiones buenas.
- **Cambiar la contraseña** no anula los access token ya emitidos: valen hasta 15 minutos más.
- **Recarga de página.** El access token vive en memoria y se pierde. La app llama a `/auth/refresh` al iniciar.
- **Desactivar un usuario** lo saca enseguida: la estrategia JWT consulta `isActive` y `role` en cada pedido. Es una lectura por clave primaria.
- **CSRF.** Solo `/auth/refresh` y `/auth/logout` usan la cookie. `SameSite=Lax`, método POST y verificación del header `Origin` los cubren.

### Cuentas

- Contraseñas con **argon2id**. Mínimo 10 caracteres, sin reglas de composición.
- Los endpoints de cuentas llevan un límite propio: por IP y correo, 5 intentos por minuto y 20 por hora; por IP, 30 por minuto. No hay un límite por correo solo, porque dejaría que alguien bloquee la cuenta de otra persona fallando a propósito. Se cuenta en memoria: con más de una réplica hay que pasarlo a la base o a Redis.
- Registro y recuperación responden igual exista o no el correo. En un centro terapéutico, confirmar que alguien tiene cuenta ya es revelar un dato sensible. El trabajo se hace después de responder (`BackgroundTasks`), así tampoco lo delata la demora. Si el correo ya tenía cuenta, el aviso le llega a su dueño.
- **Sin verificar el correo no se ingresa**, y el error es el mismo que con una contraseña incorrecta. Uno propio diría si el correo ya estaba registrado.
- Profesionales y administradores **no se registran**: ADMIN los crea y reciben una invitación.
- Enlaces por correo de un solo uso (`UserToken`): invitación 7 días, verificación 24 horas, recuperación 1 hora. Vale solo el último enviado. El token va después de `#`, que el navegador no manda al servidor: no queda en logs ni en `Referer`.
- Si alguien se registra con el correo de un paciente cargado sin cuenta, se le ofrece vincularlo **recién después de verificar el correo**.

### Autorización

Dos capas, y siempre las dos:

1. **Rol**, en el controlador. Un guard global exige sesión en todo endpoint salvo los marcados `@Public()`, y `@Roles(...)` limita por rol. `@ProfessionalOnly()` exige un perfil profesional activo. Olvidarse el decorador deja el endpoint cerrado, no abierto.
2. **Pertenencia**, en el servicio. La consulta filtra por dueño; no se busca por ID y se compara después. Un recurso ajeno responde 404.

| Rol | Alcance |
|---|---|
| `PATIENT` | Sus pacientes a cargo y los turnos de ellos |
| `PROFESSIONAL` | Sus turnos, series y bloqueos. Pacientes con los que tiene o tuvo turnos, **o que cargó ella** (si no, no podría agendar a un paciente nuevo) |
| `ADMIN` | Todo el centro, desde `/admin` |

**No hay recepción.** El documento técnico prevé un rol `RECEPTION`; en el centro no existe y se quitó. Las profesionales manejan sus agendas, y alguien con `ADMIN` ve el conjunto.

**ADMIN que también atiende.** Es el caso probable en un centro chico. Los endpoints de `/pro` no piden el rol `PROFESSIONAL` sino tener un perfil `Professional` activo: un ADMIN con perfil usa las dos áreas con la misma cuenta.

---

## 12. Frontend

### Rutas

| Ruta | Acceso | Pantalla |
|---|---|---|
| `/` · `/especialidades/[slug]` · `/profesionales/[id]` · `/equipo` · `/talleres` | Público | Catálogo |
| `/login` · `/registro` · `/recuperar` | Público | Cuentas |
| `/restablecer` · `/invitacion` · `/verificar` | Público, con token | Destino de los enlaces por correo (se crean en E3-06) |
| `/reservar/[professionalId]` · `/reservar/confirmado/[id]` · `/mis-turnos` · `/perfil` | Paciente | Reservas |
| `/pro` · `/pro/agendar?start=` · `/pro/turno/[id]` · `/pro/pacientes` · `/pro/bloquear` · `/pro/solicitudes` · `/pro/horarios` | Profesional | PWA |
| `/admin` y sus secciones | ADMIN | Panel |

### Protección de rutas

`proxy.ts` (en Next.js 16 reemplaza a `middleware.ts`, que quedó obsoleto) redirige a `/login` o al área que corresponde al rol. No puede leer el refresh token, que es opaco y tiene otro `Path`. Usa una cookie no sensible, `cetis_area`, que la web escribe al ingresar.

Esa cookie **solo evita mostrar una pantalla vacía**. Cualquiera puede editarla y no gana nada: los datos los protege la API.

### Datos

- `lib/api-client.ts` es el único lugar que hace `fetch`. Valida cada respuesta contra su esquema y convierte errores en `ApiError` con `code`.
- TanStack Query maneja caché, reintentos (solo red y 5xx) y refresco. Los 409 invalidan la consulta de horarios.
- Formularios con React Hook Form y `zodResolver`, reutilizando el esquema de la API.
- Toda pantalla tiene estado de carga, vacío y error con reintento. `components/specialty-grid.tsx` es el ejemplo.

### PWA de profesionales

- `manifest.webmanifest` se enlaza solo desde `/pro`. Su `scope` es `/` y no `/pro`, para que `/login` abra dentro de la app y no en una pestaña del navegador.
- Service worker con **Serwist**, que cachea la estructura de la app. Los datos siempre vienen de la API: una agenda vieja mostrada sin avisar es peor que un mensaje de "sin conexión".
- En iPhone la app instalada no comparte sesión con Safari: hay que ingresar una vez dentro de ella. Va en el instructivo.

---

## 13. Seguridad y privacidad

Que alguien se atienda en un centro terapéutico ya es información sensible, aunque el sistema no guarde nada clínico.

### Minimización

El MVP **no guarda** diagnósticos, notas de sesión, historia clínica ni dirección.

El centro pidió tres datos que al principio se habían dejado afuera (D-10):

| Dato | Para qué | Cuidados |
|---|---|---|
| DNI (`documentNumber`) | Identificar al paciente y detectar duplicados | Sin clave única: rechazar un DNI repetido le revelaría a cualquiera que esa persona ya es paciente. El aviso de duplicado lo ve solo ADMIN |
| Obra social (`healthInsurance`) | Saber si la profesional trabaja con ella | — |
| Motivo de derivación (`referralReason`) | Que la profesional decida si acepta la solicitud | **Dato de salud.** Lo ven la profesional, el de sus pacientes, y ADMIN (D-16). Se pide solo en la ficha: nunca en agendas, listados, correos, WhatsApp, logs ni `AuditLog` |

Ninguna consulta de `Patient` se hace sin `select`: así `referralReason` no se filtra por accidente a un listado. **No cargar datos reales antes de cerrar E1-05.** Antes de agregar un campo a `Patient` hay que poder responder quién lo usa y para qué.

Cuidado con los **textos libres**: `referralReason`, `cancelReason` y `AvailabilityException.reason` pueden terminar con datos clínicos. Son cortos, llevan una aclaración en pantalla y el motivo de un bloqueo nunca se muestra al paciente.

### Checklist técnico

| Control | Estado |
|---|---|
| Contraseñas con argon2id | ● |
| `helmet`, CORS limitado a `WEB_ORIGIN` | ● |
| Límite general de pedidos por IP, y uno estricto en cuentas | ● |
| Validación de toda entrada en el backend | ● infraestructura · cada endpoint declara su esquema |
| Reservas duplicadas impedidas por la base | ● |
| Logs sin datos personales | ● Los errores de base registran código y constraint. El detalle de Postgres incluye la fila completa |
| La API no arranca en producción con secretos de ejemplo | ● |
| Rol y pertenencia en cada endpoint | ● sesión obligatoria y rol · la pertenencia se resuelve en cada servicio (E4) |
| Auditoría de turnos, roles, usuarios y configuración | ○ E4.3-06 |
| HTTPS con certificado automático | ○ E5-05 |
| Usuario de base con permisos mínimos, Postgres sin puerto público | ○ E5-05 |
| Backup diario cifrado fuera del servidor, con restauración probada | ○ E5-06 |
| Dependencias al día | ● Dependabot, semanal · ○ alertas de seguridad, se activan en GitHub |

`AuditLog.before` y `after` guardan solo los campos que cambiaron, nunca el registro completo. Si cambia `referralReason`, se registra que cambió, sin el texto.

### Marco legal (Argentina)

> Guía técnica, no asesoramiento legal. El centro tiene que validarla con un profesional del derecho antes del piloto.

- **Ley 25.326 de Protección de Datos Personales.** Vigente a diciembre de 2026, con proyectos de reforma en el Congreso. Considera sensibles los datos de salud. A resolver: consentimiento informado al registrarse (se guarda en `User.termsAcceptedAt`), finalidad, derechos de acceso, rectificación y supresión, e inscripción de la base ante la AAIP.
- **Dónde se alojan los datos.** La ley restringe transferir datos personales a países sin protección adecuada. Consultarlo antes de elegir servidor, proveedor de correo y monitoreo de errores.
- **Ley 26.529 de Derechos del Paciente.** Aplica si se incorporan historias clínicas, que exigen un diseño propio. Por eso quedan fuera del MVP.
- **Menores.** Los datos los gestiona el responsable.
- **Supresión contra historial.** Borrar un paciente con turnos rompe agendas y estadísticas. La propuesta es anonimizar: reemplazar nombre y contacto y conservar los turnos. A validar.

---

## 14. Testing y despliegue

### Tests

| Nivel | Qué cubre | Herramienta | Comando |
|---|---|---|---|
| Unitario | Disponibilidad, recurrencias, transiciones, políticas, zona horaria | Vitest | `pnpm test` |
| Integración | Endpoints y constraints contra Postgres real, permisos, pertenencia | Vitest + Supertest + Testcontainers | `pnpm test:int` |
| E2E | Recorridos completos, en tamaño celular y escritorio | Playwright | `pnpm test:e2e` |

La base **nunca se simula**: las garantías importantes están en Postgres. Sin Docker, `test:int` acepta `TEST_DATABASE_URL`.

Los seis casos obligatorios del documento técnico están en el [backlog](backlog.md#casos-clave-de-prueba), con el test que cubre cada uno.

### Despliegue

Propuesta para empezar: **un VPS con Docker Compose**. Caddy (HTTPS automático) delante de `web` y `api`, y Postgres en la red interna sin puerto público o administrado. La alternativa es una PaaS con Postgres administrado: menos mantenimiento, más costo.

- Web y API bajo el **mismo dominio** (`cetis.…` y `cetis.…/api`, o `api.cetis.…`). Con dominios distintos, `SameSite=Lax` bloquea la cookie de sesión.
- Entornos `staging` y `production`, con bases separadas. Staging nunca lleva datos reales de pacientes.
- Orden en CI/CD: lint → typecheck → tests → imágenes → `prisma migrate deploy` → despliegue.
- Las migraciones tienen que ser compatibles con la versión anterior de la API: agregar primero, borrar en el despliegue siguiente.
- `GET /api/v1/health` responde 200 solo si hay base. Es el control para Caddy y para el monitoreo externo.

### Versiones fijadas a propósito

| Paquete | Versión | Por qué no la última |
|---|---|---|
| `typescript` | 6.0 | La 7 todavía no es compatible con `typescript-eslint` ni con Nest CLI |
| `prisma`, `@prisma/client` | 7.10.1 exacta | En npm, `prisma@latest` apunta a una candidata de la 8. Las dos versiones tienen que coincidir |

---

## 15. Diferencias con el documento técnico

Cambios que hicieron falta para que funcione, o que los bocetos piden y el documento no contempla. Los del modelo de datos se detallan en [database.md](database.md#3-diferencias-con-el-borrador-del-documento).

| Documento v0.1 | Acá | Motivo |
|---|---|---|
| `DateTime` sin tipo nativo | `@db.Timestamptz(3)` | Sin eso Prisma crea `timestamp` sin zona y Postgres **rechaza** las constraints `EXCLUDE` |
| `try/catch` por instancia al crear la serie | `INSERT … ON CONFLICT DO NOTHING` | El primer error aborta la transacción |
| Los horarios avanzan de a `sessionMinutes` | Paso configurable por profesional, 60 por defecto | Los bocetos muestran sesiones que empiezan en punto |
| `availability` devuelve solo libres | Devuelve `FREE` y `TAKEN` | El boceto de reserva muestra los ocupados tachados |
| R1 editable en `Setting` | Solo `APP_TIMEZONE` | Cambiarla con turnos cargados mueve todas las agendas |
| Un tipo `CANCELLED` | `CANCELLED` y `CANCELLED_PROFESSIONAL` | La clave única impide dos correos del mismo tipo por turno |
| `middleware.ts` | `proxy.ts` | Next.js 16 lo renombró |
| `url` en `schema.prisma` | `prisma.config.ts` | Prisma 7 la movió |
| `POST /me/appointments` sin especialidad | `specialtyId` opcional, obligatorio si atiende más de una | `Appointment.specialtyId` no admite nulo |
| Profesional ve pacientes con turnos | También los que cargó ella | Si no, no puede agendar al paciente nuevo |
| R2 de 2 horas, R7 de 4 turnos | 48 horas, sin límite | Respuesta del centro |
| La reserva web se confirma sola | Queda `PENDING` hasta que la profesional la acepta | Respuesta del centro (D-02) |
| R13: feriados sin reserva online | Según la profesional | Respuesta del centro (D-03) |
| Rol `RECEPTION` | No existe | En el centro no hay recepción |
| Sin DNI, obra social ni motivo | Obligatorios para reservar por la web | Respuesta del centro (D-10) |
