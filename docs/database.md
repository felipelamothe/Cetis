# Modelo de datos

PostgreSQL 16 con Prisma 7. El schema se aplica con dos migraciones: `init`, generada por Prisma, y `constraints`, escrita a mano.

> El schema y el SQL de este documento son una copia de lectura. Si difieren de los archivos, mandan `apps/api/prisma/schema.prisma` y `apps/api/prisma/migrations/`.

## Índice

1. [Vista general](#1-vista-general)
2. [Convenciones](#2-convenciones)
3. [Diferencias con el borrador del documento](#3-diferencias-con-el-borrador-del-documento)
4. [Constraints SQL](#4-constraints-sql)
5. [schema.prisma](#5-schemaprisma)
6. [Trabajar con migraciones](#6-trabajar-con-migraciones)
7. [Seed](#7-seed)
8. [Índices y consultas frecuentes](#8-índices-y-consultas-frecuentes)
9. [Conservación de datos](#9-conservación-de-datos)

---

## 1. Vista general

```mermaid
erDiagram
  User ||--o| Professional : "es"
  User ||--o{ Patient : "tiene a cargo"
  User ||--o{ RefreshToken : ""
  User ||--o{ UserToken : ""
  User ||--o{ AuditLog : "hizo"

  Professional }o--o{ Specialty : "ProfessionalSpecialty"
  Professional ||--o{ AvailabilityRule : "atiende"
  Professional ||--o{ AvailabilityException : "bloquea"
  Professional ||--o{ Appointment : ""
  Professional ||--o{ RecurringAppointment : ""
  Professional }o--o| Room : "sala habitual"

  Patient ||--o{ Appointment : ""
  Patient ||--o{ RecurringAppointment : ""
  Specialty ||--o{ Appointment : ""
  Room |o--o{ Appointment : ""

  RecurringAppointment |o--o{ Appointment : "genera"
  Appointment |o--o| Appointment : "reprograma"
  Appointment |o--o{ NotificationLog : ""
```

`Holiday` y `Setting` no se relacionan con otras tablas.

Lo que conviene tener claro:

- **`User` es una cuenta; `Patient` es una persona que se atiende.** Lucía (`User`) puede tener a cargo a Felipe y a Julia (`Patient`). Un paciente cargado por recepción no tiene cuenta: `accountUserId` es nulo.
- **`Professional` sí es una persona con cuenta**, uno a uno con `User`. Su nombre vive en `Professional`.
- **Un turno fijo son muchas filas de `Appointment`.** `RecurringAppointment` guarda la regla; los turnos concretos existen con 12 semanas de anticipación.
- **Nada se borra.** Los turnos se cancelan; pacientes, profesionales, especialidades y salas se desactivan con `isActive`.

---

## 2. Convenciones

| Tema | Convención |
|---|---|
| Nombres | Tablas, campos y enums en inglés. Textos de interfaz en español. Equivalencias en el glosario del [README](../README.md#glosario) |
| IDs | `cuid()`, texto. No revelan cantidad ni orden |
| Instantes | `DateTime @db.Timestamptz(3)`, siempre en UTC. **Obligatorio en todo campo nuevo** |
| Fechas sin hora | `DateTime @db.Date`. Prisma las entrega como medianoche UTC |
| Reglas semanales | `weekday` ISO (1 = lunes … 7 = domingo) y minutos desde medianoche, hora local |
| Descansos | Dos reglas el mismo día: 09:00–13:00 y 14:00–18:00 |
| Extremos | Los instantes usan `[inicio, fin)`. Las fechas `validTo` y `endDate` son inclusivas |
| Quién lo hizo | `createdById`, `cancelledById` y `attendanceMarkedById` son IDs sin clave foránea, para poder borrar un usuario sin tocar turnos. La trazabilidad formal está en `AuditLog` |
| Correos | En minúsculas y sin espacios antes de guardar. `User.email` es único |
| Enums | Duplicados en `packages/shared` para la web. Un test falla si se desincronizan |

---

## 3. Diferencias con el borrador del documento

El documento técnico presenta el schema como "borrador inicial". Estos son los cambios y su motivo.

### Necesarios para que funcione

| Cambio | Motivo |
|---|---|
| `@db.Timestamptz(3)` en todos los instantes | Prisma crea `timestamp(3)` sin zona por defecto. Con eso, las constraints de la sección 8.1 del documento fallan: `functions in index expression must be marked IMMUTABLE` |
| `url` sale del schema y va a `prisma.config.ts` | Prisma 7 |
| Generador `prisma-client` con `output` | Prisma 7. El cliente se genera en `apps/api/src/generated` y no se versiona |

### Datos que el documento o los bocetos piden y el borrador no guardaba

| Agregado | Para qué |
|---|---|
| `Appointment.rescheduledFromId` | "Guardando la referencia" al reprogramar. También alimenta "2 reasignados" del dashboard |
| `UserToken` | Invitaciones, recuperación de contraseña y verificación de correo. Guarda solo el hash |
| `User.firstName`, `User.lastName` | "Hola, Lucía" |
| `User.emailVerifiedAt` | Vincular de forma segura un paciente cargado sin cuenta |
| `User.termsAcceptedAt` | Constancia del consentimiento |
| `Patient.guardianRelationship` | "Llamar a la mamá" |
| `RecurringAppointment.modality` | Las instancias tienen que heredar la modalidad |

### Integridad

| Cambio | Motivo |
|---|---|
| Claves foráneas `specialtyId` y `roomId` en `RecurringAppointment` | En el borrador eran texto suelto: se podía apuntar a una especialidad inexistente |
| Índice en `Patient.accountUserId` | Se consulta en cada pedido de un paciente |

---

## 4. Constraints SQL

Prisma no puede expresar estas reglas, así que van en una migración manual. Son la garantía final contra turnos superpuestos.

```sql
-- Constraints que Prisma no expresa en schema.prisma (documento técnico §8.1).
-- Son la garantía final contra turnos superpuestos: la validación del servicio es una cortesía
-- para dar un buen mensaje, pero dos pedidos simultáneos solo se resuelven acá.
--
-- Requieren columnas timestamptz. Con `timestamp` sin zona, Postgres rechaza el índice con
-- "functions in index expression must be marked IMMUTABLE".

-- Permite combinar igualdad (=) y superposición (&&) en un mismo índice GiST.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Una profesional no puede tener dos turnos activos que se pisen.
-- El rango '[)' incluye el inicio y excluye el fin: 10:00–10:50 y 10:50–11:40 conviven.
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_no_overlap_professional
  EXCLUDE USING gist (
    "professionalId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  ) WHERE (status <> 'CANCELLED');

-- Una sala no puede tener dos turnos activos a la vez. Las sesiones virtuales no ocupan sala.
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_no_overlap_room
  EXCLUDE USING gist (
    "roomId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  ) WHERE (status <> 'CANCELLED' AND "roomId" IS NOT NULL);

ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_valid_range CHECK ("endsAt" > "startsAt");

ALTER TABLE "AvailabilityRule"
  ADD CONSTRAINT rule_valid CHECK (
    weekday BETWEEN 1 AND 7
    AND "startMinute" >= 0
    AND "endMinute" <= 1440
    AND "endMinute" > "startMinute"
  );
```

| Constraint | Impide | Código de Postgres | Respuesta de la API |
|---|---|---|---|
| `appointment_no_overlap_professional` | Dos turnos activos superpuestos de la misma profesional | `23P01` | `409 SLOT_TAKEN` |
| `appointment_no_overlap_room` | Dos turnos activos superpuestos en la misma sala | `23P01` | `409 SLOT_TAKEN` |
| `appointment_valid_range` | Turno que termina antes de empezar | `23514` | `500`: es un error de programación |
| `rule_valid` | Horario de atención con día o minutos inválidos | `23514` | `500`: el esquema Zod lo frena antes |
| `@@unique([recurringId, startsAt])` | Generar dos veces la misma instancia | `23505` | No llega: se usa `ON CONFLICT DO NOTHING` |
| `@@unique([appointmentId, type, channel])` | Dos recordatorios del mismo turno | `23505` | Ídem |

Aclaraciones:

- **`PENDING`, `ATTENDED` y `ABSENT` ocupan el horario.** Solo `CANCELLED` lo libera (R11).
- **Superponer turnos de un mismo paciente (R6) no está en la base.** Lo valida el servicio con un lock por paciente.
- **Superponer dos reglas de atención** de una profesional tampoco. Lo valida el servicio al guardar la grilla completa.
- **`btree_gist`** viene con Postgres y es una extensión de confianza: alcanza con tener permiso `CREATE` sobre la base, no hace falta superusuario. En un servicio administrado, verificar que esté habilitada.
- **Prisma no las ve como diferencia.** `prisma migrate dev` no intenta borrarlas.

---

## 5. schema.prisma

```prisma
// Cetis · modelo de datos
//
// Convenciones (detalle en docs/database.md):
//  - Tablas y campos en inglés; textos de interfaz en español.
//  - Todo instante es timestamptz en UTC. El `@db.Timestamptz(3)` no es opcional: sin él Prisma
//    crea `timestamp` sin zona y las constraints de superposición no se pueden crear.
//  - Las reglas semanales se guardan en minutos desde medianoche, hora local del centro.
//  - Las constraints que Prisma no expresa están en la migración `constraints`.

generator client {
  provider            = "prisma-client"
  output              = "../src/generated/prisma"
  moduleFormat        = "esm"
  importFileExtension = "js"
}

// La URL de conexión se define en prisma.config.ts.
datasource db {
  provider = "postgresql"
}

// ───────── Enums ─────────

enum Role {
  ADMIN
  RECEPTION
  PROFESSIONAL
  PATIENT
}

enum Modality {
  IN_PERSON
  VIRTUAL
}

enum AppointmentStatus {
  PENDING // requiere confirmación (si se usa ese flujo)
  CONFIRMED
  ATTENDED
  ABSENT
  CANCELLED
}

enum AppointmentSource {
  WEB // lo reservó el paciente
  PRO_APP // lo cargó la profesional
  RECEPTION // lo cargó recepción
  RECURRING // generado por una serie recurrente
}

enum ExceptionType {
  BLOCK // bloqueo puntual (reunión, trámite)
  VACATION
  ABSENCE
}

enum GuardianRelationship {
  MOTHER
  FATHER
  OTHER
}

enum NotificationChannel {
  EMAIL
  WHATSAPP
  PUSH
}

enum NotificationStatus {
  QUEUED
  SENT
  FAILED
}

enum UserTokenType {
  INVITE
  PASSWORD_RESET
  EMAIL_VERIFICATION
}

// ───────── Usuarios ─────────

model User {
  id              String    @id @default(cuid())
  email           String    @unique // siempre en minúsculas
  passwordHash    String? // argon2id; null si todavía no aceptó la invitación
  role            Role
  firstName       String? // "Hola, Lucía"; para profesionales manda Professional
  lastName        String?
  isActive        Boolean   @default(true)
  emailVerifiedAt DateTime? @db.Timestamptz(3)
  termsAcceptedAt DateTime? @db.Timestamptz(3) // consentimiento al registrarse (Ley 25.326)
  lastLoginAt     DateTime? @db.Timestamptz(3)
  createdAt       DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt       DateTime  @updatedAt @db.Timestamptz(3)

  professional  Professional?
  patients      Patient[]      @relation("AccountPatients") // pacientes a cargo de esta cuenta
  refreshTokens RefreshToken[]
  tokens        UserToken[]
  auditLogs     AuditLog[]
}

model RefreshToken {
  id        String    @id @default(cuid())
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String    @unique // SHA-256 del token opaco
  userAgent String?
  expiresAt DateTime  @db.Timestamptz(3)
  revokedAt DateTime? @db.Timestamptz(3)
  createdAt DateTime  @default(now()) @db.Timestamptz(3)

  @@index([userId])
}

/// Enlaces de un solo uso que viajan por correo.
model UserToken {
  id        String        @id @default(cuid())
  userId    String
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      UserTokenType
  tokenHash String        @unique // SHA-256; el token en claro solo existe en el correo
  expiresAt DateTime      @db.Timestamptz(3)
  usedAt    DateTime?     @db.Timestamptz(3)
  createdAt DateTime      @default(now()) @db.Timestamptz(3)

  @@index([userId, type])
}

// ───────── Pacientes ─────────

/// No guardar diagnósticos, notas clínicas ni historia clínica en el MVP.
/// DNI: solo si el centro lo necesita (minimización de datos).
model Patient {
  id                   String                @id @default(cuid())
  accountUserId        String? // cuenta que lo gestiona; null = cargado sin cuenta
  accountUser          User?                 @relation("AccountPatients", fields: [accountUserId], references: [id])
  firstName            String
  lastName             String
  birthDate            DateTime?             @db.Date
  phone                String?
  email                String?
  guardianName         String? // responsable si es menor
  guardianPhone        String?
  guardianRelationship GuardianRelationship? // "Llamar a la mamá"
  isActive             Boolean               @default(true)
  createdById          String?
  createdAt            DateTime              @default(now()) @db.Timestamptz(3)
  updatedAt            DateTime              @updatedAt @db.Timestamptz(3)

  appointments Appointment[]
  recurrences  RecurringAppointment[]

  @@index([lastName, firstName])
  @@index([accountUserId])
}

// ───────── Profesionales y especialidades ─────────

model Professional {
  id                  String     @id @default(cuid())
  userId              String     @unique
  user                User       @relation(fields: [userId], references: [id])
  firstName           String
  lastName            String
  title               String? // "Lic."
  bio                 String?
  photoUrl            String?
  modalities          Modality[]
  sessionMinutes      Int        @default(50)
  infoForPatients     String?
  canEditAvailability Boolean    @default(false)
  isActive            Boolean    @default(true)
  defaultRoomId       String?
  defaultRoom         Room?      @relation(fields: [defaultRoomId], references: [id])
  createdAt           DateTime   @default(now()) @db.Timestamptz(3)
  updatedAt           DateTime   @updatedAt @db.Timestamptz(3)

  specialties            ProfessionalSpecialty[]
  availabilityRules      AvailabilityRule[]
  availabilityExceptions AvailabilityException[]
  appointments           Appointment[]
  recurrences            RecurringAppointment[]
}

model Specialty {
  id          String  @id @default(cuid())
  name        String  @unique
  slug        String  @unique
  description String?
  isActive    Boolean @default(true)

  professionals ProfessionalSpecialty[]
  appointments  Appointment[]
  recurrences   RecurringAppointment[]
}

model ProfessionalSpecialty {
  professionalId String
  specialtyId    String
  professional   Professional @relation(fields: [professionalId], references: [id], onDelete: Cascade)
  specialty      Specialty    @relation(fields: [specialtyId], references: [id], onDelete: Cascade)

  @@id([professionalId, specialtyId])
}

// ───────── Salas ─────────

model Room {
  id       String  @id @default(cuid())
  name     String  @unique
  isActive Boolean @default(true)

  appointments  Appointment[]
  recurrences   RecurringAppointment[]
  professionals Professional[]
  rules         AvailabilityRule[]
}

// ───────── Disponibilidad ─────────

/// Los descansos se modelan como dos reglas el mismo día (09:00–13:00 y 14:00–18:00).
model AvailabilityRule {
  id             String       @id @default(cuid())
  professionalId String
  professional   Professional @relation(fields: [professionalId], references: [id], onDelete: Cascade)
  weekday        Int // 1 = lunes … 7 = domingo (ISO)
  startMinute    Int // 540 = 09:00 (hora local del centro)
  endMinute      Int // 1020 = 17:00
  roomId         String?
  room           Room?        @relation(fields: [roomId], references: [id])
  validFrom      DateTime     @db.Date
  validTo        DateTime?    @db.Date // inclusive; null = sin vencimiento

  @@index([professionalId, weekday])
}

model AvailabilityException {
  id             String        @id @default(cuid())
  professionalId String
  professional   Professional  @relation(fields: [professionalId], references: [id], onDelete: Cascade)
  type           ExceptionType
  startsAt       DateTime      @db.Timestamptz(3)
  endsAt         DateTime      @db.Timestamptz(3)
  reason         String?
  createdById    String?
  createdAt      DateTime      @default(now()) @db.Timestamptz(3)

  @@index([professionalId, startsAt])
}

model Holiday {
  date DateTime @id @db.Date
  name String
}

// ───────── Turnos ─────────

/// Turno fijo. Las sesiones concretas son filas de Appointment con source = RECURRING.
model RecurringAppointment {
  id              String       @id @default(cuid())
  professionalId  String
  professional    Professional @relation(fields: [professionalId], references: [id])
  patientId       String
  patient         Patient      @relation(fields: [patientId], references: [id])
  specialtyId     String
  specialty       Specialty    @relation(fields: [specialtyId], references: [id])
  weekday         Int // ISO 1–7
  startMinute     Int // hora local
  durationMinutes Int
  intervalWeeks   Int          @default(1) // 1 = semanal, 2 = quincenal
  modality        Modality     @default(IN_PERSON)
  roomId          String?
  room            Room?        @relation(fields: [roomId], references: [id])
  startDate       DateTime     @db.Date
  endDate         DateTime?    @db.Date // inclusive; null = indefinida
  generatedUntil  DateTime?    @db.Date // hasta dónde se materializaron instancias
  isActive        Boolean      @default(true)
  createdById     String?
  createdAt       DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt       DateTime     @updatedAt @db.Timestamptz(3)

  appointments Appointment[]

  @@index([professionalId, isActive])
}

model Appointment {
  id             String       @id @default(cuid())
  professionalId String
  professional   Professional @relation(fields: [professionalId], references: [id])
  patientId      String
  patient        Patient      @relation(fields: [patientId], references: [id])
  specialtyId    String
  specialty      Specialty    @relation(fields: [specialtyId], references: [id])
  roomId         String? // null en sesiones virtuales
  room           Room?        @relation(fields: [roomId], references: [id])

  startsAt DateTime          @db.Timestamptz(3)
  endsAt   DateTime          @db.Timestamptz(3)
  modality Modality          @default(IN_PERSON)
  status   AppointmentStatus @default(CONFIRMED)
  source   AppointmentSource

  recurringId String?
  recurring   RecurringAppointment? @relation(fields: [recurringId], references: [id])

  /// Reprogramar = cancelar + crear. El turno nuevo apunta al que reemplaza.
  rescheduledFromId String?      @unique
  rescheduledFrom   Appointment? @relation("Reschedule", fields: [rescheduledFromId], references: [id])
  rescheduledTo     Appointment? @relation("Reschedule")

  cancelledAt          DateTime? @db.Timestamptz(3)
  cancelledById        String?
  cancelReason         String?
  attendanceMarkedAt   DateTime? @db.Timestamptz(3)
  attendanceMarkedById String?

  createdById String?
  createdAt   DateTime @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime @updatedAt @db.Timestamptz(3)

  notifications NotificationLog[]

  @@unique([recurringId, startsAt]) // evita generar dos veces la misma instancia
  @@index([professionalId, startsAt])
  @@index([patientId, startsAt])
  @@index([status, startsAt])
}

// ───────── Notificaciones, auditoría, configuración ─────────

model NotificationLog {
  id            String              @id @default(cuid())
  appointmentId String?
  appointment   Appointment?        @relation(fields: [appointmentId], references: [id])
  channel       NotificationChannel
  type          String // BOOKING_CONFIRMED, REMINDER, CANCELLED… (lista en packages/shared)
  recipient     String
  status        NotificationStatus  @default(QUEUED)
  scheduledFor  DateTime?           @db.Timestamptz(3)
  sentAt        DateTime?           @db.Timestamptz(3)
  providerId    String?
  error         String?
  createdAt     DateTime            @default(now()) @db.Timestamptz(3)

  @@unique([appointmentId, type, channel]) // idempotencia: un recordatorio por turno
  @@index([status, scheduledFor])
}

model AuditLog {
  id          String   @id @default(cuid())
  actorUserId String? // null = sistema (cron)
  actor       User?    @relation(fields: [actorUserId], references: [id])
  action      String // APPOINTMENT_CREATED, APPOINTMENT_CANCELLED, USER_ROLE_CHANGED…
  entity      String
  entityId    String
  before      Json?
  after       Json?
  ip          String?
  createdAt   DateTime @default(now()) @db.Timestamptz(3)

  @@index([entity, entityId])
  @@index([createdAt])
}

/// Claves y valores por defecto en packages/shared/src/settings.ts
model Setting {
  key   String @id // "cancellation.minHours", "booking.minLeadMinutes"…
  value Json
}
```

---

## 6. Trabajar con migraciones

| Situación | Comando |
|---|---|
| Aplicar las pendientes en desarrollo | `pnpm db:migrate` |
| Crear una después de editar el schema | `pnpm db:migrate --name agrega_x` |
| Crear una para escribir SQL a mano | `pnpm db:migrate --create-only --name agrega_x`, editar, `pnpm db:migrate` |
| Regenerar el cliente | `pnpm db:generate` |
| Empezar de cero (**borra todo**) | `pnpm db:reset` |
| Staging y producción | `pnpm db:deploy` |

Reglas:

1. Una migración que ya llegó a `main` **no se edita**. Se corrige con otra.
2. Revisar siempre el SQL generado. Prisma resuelve un cambio de nombre como borrar y crear: se pierden los datos.
3. Cambios incompatibles, en dos despliegues: primero agregar y copiar, después borrar.
4. Toda columna `DateTime` nueva lleva `@db.Timestamptz(3)` o `@db.Date`.
5. Si la migración toca `Appointment`, correr `pnpm test:int`.

`migrate dev` crea una base temporal para comparar, así que el usuario de desarrollo necesita permiso para crear bases. El de `docker-compose.yml` lo tiene. En producción `migrate deploy` no lo necesita.

---

## 7. Seed

`pnpm db:seed` ejecuta `apps/api/prisma/seed.ts`. Se puede correr las veces que haga falta: **no duplica ni pisa** lo editado desde el panel.

| Qué | Contenido | Dónde |
|---|---|---|
| ADMIN | `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD`. Si ya existe, no cambia su contraseña | Todos los entornos |
| Especialidades | Psicología, Terapia ocupacional, Fonoaudiología, Psicopedagogía | Todos |
| Salas | Sala 1 a Sala 4 (las del boceto; confirmar con el centro) | Todos |
| Políticas | `DEFAULT_SETTINGS` de `packages/shared` | Todos |
| Feriados | Navidad de 2026 y los nacionales de 2027 | Todos |
| Profesionales de ejemplo | Cinco, con horarios y sala, sin contraseña | Solo con `SEED_DEMO=true` y fuera de producción |

Lineamientos para extenderlo:

- `upsert` con `update: {}`, o `createMany` con `skipDuplicates`.
- Correos de ejemplo con dominio `.test`, que nunca existe: un error de configuración no le escribe a nadie.
- **Nunca datos reales de pacientes**, ni siquiera en staging.
- En producción, el seed se niega a crear el ADMIN con la contraseña de ejemplo.

**Feriados de 2027.** Los trasladables están en su fecha de traslado. Al 15 de diciembre de 2026 falta confirmar el traslado del 20 de noviembre, que cae sábado, y los días no laborables con fines turísticos. Se cargan desde el panel cuando se publiquen. Hay que sumar los de 2028 antes de noviembre de 2027: las series se generan con 12 semanas de anticipación.

---

## 8. Índices y consultas frecuentes

| Consulta | Índice |
|---|---|
| Agenda de una profesional por rango | `Appointment(professionalId, startsAt)` |
| Mis turnos, última sesión de un paciente | `Appointment(patientId, startsAt)` |
| Dashboard y recordatorios | `Appointment(status, startsAt)` |
| Superposiciones | GiST de las constraints `EXCLUDE` |
| Buscar paciente por apellido | `Patient(lastName, firstName)` |
| Cola de correos | `NotificationLog(status, scheduledFor)` |
| Historial de una entidad | `AuditLog(entity, entityId)` |

Con el volumen de un centro (unos 200 turnos por semana, cerca de 10.000 por año) esto alcanza. No agregar índices sin un `EXPLAIN` que los pida.

La búsqueda sin tildes ("Martinez" encuentra "Martínez") necesita la extensión `unaccent`. Se agrega con su migración en E4.4-03.

### Recordatorios a encolar

```sql
INSERT INTO "NotificationLog" (id, "appointmentId", channel, type, recipient, "scheduledFor")
SELECT gen_random_uuid()::text, a.id, 'EMAIL', 'REMINDER', coalesce(u.email, p.email), now()
FROM "Appointment" a
JOIN "Patient" p ON p.id = a."patientId"
LEFT JOIN "User" u ON u.id = p."accountUserId"
WHERE a.status = 'CONFIRMED'
  AND a."startsAt" >  now() + interval '23 hours 45 minutes'
  AND a."startsAt" <= now() + interval '24 hours'
  AND coalesce(u.email, p.email) IS NOT NULL
ON CONFLICT ("appointmentId", type, channel) DO NOTHING;
```

### Salas ahora

```sql
SELECT r.name,
       actual.specialty AS ocupada_por,
       (SELECT min(n."startsAt")
        FROM "Appointment" n
        WHERE n."roomId" = r.id
          AND n."startsAt" > now()
          AND n."startsAt" < $1 -- fin del día en la zona del centro
          AND n.status IN ('PENDING', 'CONFIRMED')) AS proximo_turno
FROM "Room" r
LEFT JOIN LATERAL (
  SELECT s.name AS specialty
  FROM "Appointment" a
  JOIN "Specialty" s ON s.id = a."specialtyId"
  WHERE a."roomId" = r.id
    AND a."startsAt" <= now() AND a."endsAt" > now()
    AND a.status IN ('PENDING', 'CONFIRMED', 'ATTENDED')
) actual ON true
WHERE r."isActive"
ORDER BY r.name;
```

---

## 9. Conservación de datos

Propuesta a validar con el centro y su asesor legal:

| Dato | Se conserva |
|---|---|
| Turnos | Sin límite, para el historial |
| Pacientes inactivos | Hasta que pidan la supresión; ahí se **anonimizan** (nombre, contacto, nacimiento) y quedan los turnos |
| `AuditLog` | 24 meses |
| `NotificationLog` | 12 meses. `recipient` es un dato personal |
| `RefreshToken`, `UserToken` | 30 días después de vencer |
| Backups | 30 días, cifrados. Una supresión se completa cuando rotan |
