/**
 * Enums compartidos entre la API y la web.
 *
 * Tienen que coincidir con los de apps/api/prisma/schema.prisma. El test
 * apps/api/test/unit/enums.spec.ts falla si se desincronizan.
 */
import { z } from 'zod';

export const ROLES = ['ADMIN', 'PROFESSIONAL', 'PATIENT'] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

export const MODALITIES = ['IN_PERSON', 'VIRTUAL'] as const;
export const modalitySchema = z.enum(MODALITIES);
export type Modality = z.infer<typeof modalitySchema>;

export const APPOINTMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'ATTENDED',
  'ABSENT',
  'CANCELLED',
] as const;
export const appointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);
export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

export const APPOINTMENT_SOURCES = ['WEB', 'PRO_APP', 'ADMIN', 'RECURRING'] as const;
export const appointmentSourceSchema = z.enum(APPOINTMENT_SOURCES);
export type AppointmentSource = z.infer<typeof appointmentSourceSchema>;

export const APPOINTMENT_KINDS = ['SESSION', 'INTERVIEW'] as const;
export const appointmentKindSchema = z.enum(APPOINTMENT_KINDS);
export type AppointmentKind = z.infer<typeof appointmentKindSchema>;

export const CANCELLATION_KINDS = ['PATIENT', 'CENTER', 'REJECTED', 'EXPIRED'] as const;
export const cancellationKindSchema = z.enum(CANCELLATION_KINDS);
export type CancellationKind = z.infer<typeof cancellationKindSchema>;

export const CHARGE_REASONS = ['LATE_CANCELLATION', 'NO_SHOW'] as const;
export const chargeReasonSchema = z.enum(CHARGE_REASONS);
export type ChargeReason = z.infer<typeof chargeReasonSchema>;

export const WORKSHOP_KINDS = ['WORKSHOP', 'COURSE'] as const;
export const workshopKindSchema = z.enum(WORKSHOP_KINDS);
export type WorkshopKind = z.infer<typeof workshopKindSchema>;

export const EXCEPTION_TYPES = ['BLOCK', 'VACATION', 'ABSENCE'] as const;
export const exceptionTypeSchema = z.enum(EXCEPTION_TYPES);
export type ExceptionType = z.infer<typeof exceptionTypeSchema>;

export const GUARDIAN_RELATIONSHIPS = ['MOTHER', 'FATHER', 'OTHER'] as const;
export const guardianRelationshipSchema = z.enum(GUARDIAN_RELATIONSHIPS);
export type GuardianRelationship = z.infer<typeof guardianRelationshipSchema>;

export const NOTIFICATION_CHANNELS = ['EMAIL', 'WHATSAPP', 'PUSH'] as const;
export const notificationChannelSchema = z.enum(NOTIFICATION_CHANNELS);
export type NotificationChannel = z.infer<typeof notificationChannelSchema>;

export const NOTIFICATION_STATUSES = ['QUEUED', 'SENT', 'FAILED'] as const;
export const notificationStatusSchema = z.enum(NOTIFICATION_STATUSES);
export type NotificationStatus = z.infer<typeof notificationStatusSchema>;

export const USER_TOKEN_TYPES = ['INVITE', 'PASSWORD_RESET', 'EMAIL_VERIFICATION'] as const;
export const userTokenTypeSchema = z.enum(USER_TOKEN_TYPES);
export type UserTokenType = z.infer<typeof userTokenTypeSchema>;

/**
 * Valores de NotificationLog.type (en la base es texto libre).
 *
 * El aviso de cancelación tiene dos tipos porque la clave única es
 * (appointmentId, type, channel): con uno solo, el correo a la profesional chocaría con el
 * del paciente. La reserva web se avisa a los dos por el mismo motivo.
 */
export const NOTIFICATION_TYPES = [
  'BOOKING_REQUESTED',
  'BOOKING_REQUESTED_PROFESSIONAL',
  'BOOKING_CONFIRMED',
  'BOOKING_REJECTED',
  'BOOKING_EXPIRED',
  'SERIES_CONFIRMED',
  'REMINDER',
  'CANCELLED',
  'CANCELLED_PROFESSIONAL',
  'RESCHEDULED',
  'INVITE',
  'PASSWORD_RESET',
  'EMAIL_VERIFICATION',
] as const;
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

// ───────── Textos de interfaz ─────────

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  ATTENDED: 'Atendido',
  ABSENT: 'Ausente',
  CANCELLED: 'Cancelado',
};

export const MODALITY_LABEL: Record<Modality, string> = {
  IN_PERSON: 'Presencial',
  VIRTUAL: 'Virtual',
};

export const APPOINTMENT_KIND_LABEL: Record<AppointmentKind, string> = {
  SESSION: 'Sesión',
  INTERVIEW: 'Primera entrevista',
};

export const CHARGE_REASON_LABEL: Record<ChargeReason, string> = {
  LATE_CANCELLATION: 'Canceló fuera de plazo',
  NO_SHOW: 'Faltó',
};

export const WORKSHOP_KIND_LABEL: Record<WorkshopKind, string> = {
  WORKSHOP: 'Taller',
  COURSE: 'Curso',
};

/** Texto del botón de llamada en el detalle del turno de /pro. */
export const CALL_GUARDIAN_LABEL: Record<GuardianRelationship, string> = {
  MOTHER: 'Llamar a la mamá',
  FATHER: 'Llamar al papá',
  OTHER: 'Llamar al responsable',
};
