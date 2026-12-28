-- Constraints de los campos que se agregaron con las respuestas del centro.

-- Una sesión se debe solo por dos motivos: el paciente faltó, o canceló tarde (R15).
-- "IS TRUE" evita que un cancellationKind nulo deje pasar la fila: un CHECK acepta NULL.
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_charge_valid CHECK (
    "chargeReason" IS NULL
    OR ("chargeReason" = 'NO_SHOW' AND status = 'ABSENT')
    OR ("chargeReason" = 'LATE_CANCELLATION' AND status = 'CANCELLED'
        AND "cancellationKind" = 'PATIENT') IS TRUE
  );

-- Edades en años cumplidos, ambas inclusive. Un extremo nulo no limita (R16).
ALTER TABLE "Professional"
  ADD CONSTRAINT professional_ages_valid CHECK (
    ("minAge" IS NULL OR "minAge" >= 0)
    AND ("maxAge" IS NULL OR "maxAge" >= 0)
    AND ("minAge" IS NULL OR "maxAge" IS NULL OR "minAge" <= "maxAge")
  );

ALTER TABLE "Professional"
  ADD CONSTRAINT professional_minutes_valid CHECK (
    "sessionMinutes" > 0
    AND ("slotStepMinutes" IS NULL OR "slotStepMinutes" >= 5)
  );

ALTER TABLE "Specialty"
  ADD CONSTRAINT specialty_minutes_valid CHECK (
    "minSessionMinutes" > 0
    AND "minSessionMinutes" <= "maxSessionMinutes"
    AND "interviewMinutes" > 0
  );

ALTER TABLE "Workshop"
  ADD CONSTRAINT workshop_dates_valid CHECK (
    "startDate" IS NULL OR "endDate" IS NULL OR "startDate" <= "endDate"
  );
