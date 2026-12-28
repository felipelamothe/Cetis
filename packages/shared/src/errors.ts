import { z } from 'zod';

/**
 * Códigos de error de la API. El frontend decide qué hacer según `code`, nunca según
 * `message`, que es texto para mostrar y puede cambiar.
 */
export const ERROR_CODES = {
  VALIDATION_ERROR: { status: 400, message: 'Revisá los datos ingresados.' },
  UNAUTHENTICATED: { status: 401, message: 'Tu sesión venció. Ingresá de nuevo.' },
  /** También para un correo sin verificar o una cuenta desactivada: no se revela que existe. */
  INVALID_CREDENTIALS: {
    status: 401,
    message:
      'El correo o la contraseña no son correctos. Si recién creaste tu cuenta, abrí el enlace que te enviamos por correo.',
  },
  FORBIDDEN: { status: 403, message: 'No tenés permiso para hacer esto.' },
  NOT_FOUND: { status: 404, message: 'No encontramos lo que buscás.' },
  CONFLICT: { status: 409, message: 'Ya existe un registro con esos datos.' },
  SLOT_TAKEN: { status: 409, message: 'Ese horario acaba de ser reservado.' },
  PATIENT_OVERLAP: { status: 409, message: 'El paciente ya tiene un turno en ese horario.' },
  INVALID_TRANSITION: { status: 409, message: 'El turno ya no se puede modificar.' },
  SLOT_UNAVAILABLE: { status: 422, message: 'Ese horario no está disponible.' },
  LEAD_TIME_TOO_SHORT: {
    status: 422,
    message: 'Ese horario está muy próximo. Elegí uno más adelante.',
  },
  BEYOND_HORIZON: { status: 422, message: 'Todavía no se puede reservar para esa fecha.' },
  MAX_UPCOMING_REACHED: {
    status: 422,
    message: 'Llegaste al máximo de turnos reservados. Para sumar otro, contactá a la profesional.',
  },
  PATIENT_AGE_NOT_ACCEPTED: {
    status: 422,
    message: 'Esta profesional no atiende pacientes de esa edad.',
  },
  PATIENT_DATA_INCOMPLETE: {
    status: 422,
    message: 'Faltan datos del paciente. Completalos para poder reservar.',
  },
  CANCELLATION_WINDOW_CLOSED: {
    status: 422,
    message:
      'Falta poco para el turno y la sesión se abona igual. Para cancelarlo, contactá a la profesional.',
  },
  ATTENDANCE_TOO_EARLY: {
    status: 422,
    message: 'Vas a poder marcar la asistencia cuando empiece el turno.',
  },
  INVALID_TOKEN: { status: 422, message: 'El enlace venció o ya se usó. Pedí uno nuevo.' },
  RATE_LIMITED: { status: 429, message: 'Demasiados intentos. Esperá un momento.' },
  INTERNAL: { status: 500, message: 'Algo salió mal. Probá de nuevo en unos minutos.' },
} as const satisfies Record<string, { status: number; message: string }>;

export type ErrorCode = keyof typeof ERROR_CODES;

export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  code: z.enum(Object.keys(ERROR_CODES) as [ErrorCode, ...ErrorCode[]]),
  message: z.string(),
  details: z.unknown().optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
