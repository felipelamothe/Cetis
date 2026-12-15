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
