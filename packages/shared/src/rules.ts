/**
 * Reglas del centro como funciones puras: sin base, sin reloj propio y con tests unitarios.
 * La API decide con ellas. La web las usa solo para avisar antes de enviar.
 *
 * Los números R… son los de docs/architecture.md, sección 4.
 */
import type {
  AppointmentKind,
  AppointmentSource,
  AppointmentStatus,
  CancellationKind,
  ChargeReason,
  Modality,
} from './enums.js';
import { type LocalDate, ageOn } from './time.js';

export const ADULT_AGE = 18;

export function isMinor(birthDate: LocalDate, on: LocalDate): boolean {
  return ageOn(birthDate, on) < ADULT_AGE;
}

/**
 * R16: rango de edad que atiende una profesional, en años cumplidos y con ambos extremos incluidos.
 * `maxAge: 3` acepta hasta el día antes de cumplir 4. Se evalúa a la fecha del turno.
 */
export function acceptsAge(
  professional: { minAge: number | null; maxAge: number | null },
  birthDate: LocalDate,
  on: LocalDate,
): boolean {
  const age = ageOn(birthDate, on);
  return age >= (professional.minAge ?? 0) && age <= (professional.maxAge ?? Infinity);
}

/** Las primeras entrevistas son virtuales salvo que se elija otra cosa; las sesiones, presenciales. */
export function defaultModality(kind: AppointmentKind): Modality {
  return kind === 'INTERVIEW' ? 'VIRTUAL' : 'IN_PERSON';
}

/** R4: justo en el límite todavía está a tiempo. */
export function isLateCancellation(startsAt: Date, cancelledAt: Date, minHours: number): boolean {
  return startsAt.getTime() - cancelledAt.getTime() < minHours * 3_600_000;
}

/**
 * R15: qué se debe al cancelar. Nada si cancela el centro, ni si la profesional todavía no había
 * aceptado la reserva.
 */
export function chargeOnCancellation(params: {
  /** Estado antes de cancelar. */
  status: AppointmentStatus;
  cancellationKind: CancellationKind;
  startsAt: Date;
  cancelledAt: Date;
  minHours: number;
}): ChargeReason | null {
  const { status, cancellationKind, startsAt, cancelledAt, minHours } = params;
  if (cancellationKind !== 'PATIENT' || status !== 'CONFIRMED') return null;
  return isLateCancellation(startsAt, cancelledAt, minHours) ? 'LATE_CANCELLATION' : null;
}

/**
 * R14: una reserva web sin respuesta se da por cancelada. Los turnos fijos pendientes por feriado no
 * vencen: los resuelve la profesional con el paciente.
 */
export function isRequestExpired(
  appointment: { status: AppointmentStatus; source: AppointmentSource; startsAt: Date },
  now: Date,
  expiryHours: number,
): boolean {
  return (
    appointment.status === 'PENDING' &&
    appointment.source === 'WEB' &&
    appointment.startsAt.getTime() - now.getTime() <= expiryHours * 3_600_000
  );
}

/** Datos de un paciente que importan para reservar por la web. */
export interface PatientBookingData {
  birthDate?: LocalDate | null;
  documentNumber?: string | null;
  healthInsurance?: string | null;
  referralReason?: string | null;
  phone?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  guardianRelationship?: string | null;
}

/**
 * R17: qué le falta a un paciente para reservar por la web. Vacío = puede.
 *
 * Hace falta aparte de `registerPatientSchema` porque las profesionales cargan pacientes
 * con nombre y teléfono, y después esa ficha se puede vincular a una cuenta.
 */
export function missingPatientData(
  patient: PatientBookingData,
  on: LocalDate,
): Array<keyof PatientBookingData> {
  const required: Array<keyof PatientBookingData> = [
    'birthDate',
    'documentNumber',
    'healthInsurance',
    'referralReason',
  ];
  if (patient.birthDate) {
    required.push(
      ...(isMinor(patient.birthDate, on)
        ? (['guardianName', 'guardianPhone', 'guardianRelationship'] as const)
        : (['phone'] as const)),
    );
  }
  return required.filter((field) => !patient[field]);
}
