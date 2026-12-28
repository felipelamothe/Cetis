/**
 * Botón de WhatsApp: abre un chat con el turno ya escrito. No envía nada solo, así que no necesita
 * la API de WhatsApp Business ni tiene costo.
 */
import { MODALITY_LABEL, type Modality } from './enums.js';
import { DEFAULT_TIMEZONE, formatLongDate, formatMinute, utcToLocal } from './time.js';

/**
 * Número en el formato de wa.me: código de país y solo dígitos. Los celulares argentinos llevan un
 * 9 después del 54. Devuelve null si no se puede saber cuál es, p. ej. con el "15" y sin área.
 */
export function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  const argentina = /^549?(\d{10})$/.exec(digits);
  if (argentina) return `549${argentina[1]}`;
  if (phone.trim().startsWith('+')) return digits;
  const local = digits.replace(/^0/, '');
  // Ningún código de área empieza con 15: es el prefijo viejo de celular, sin el área.
  return local.length === 10 && !local.startsWith('15') ? `549${local}` : null;
}

/** Sin un número utilizable, WhatsApp pregunta a quién mandárselo. */
export function whatsappUrl(text: string, phone?: string | null): string {
  const number = phone ? whatsappNumber(phone) : null;
  return `https://wa.me/${number ?? ''}?text=${encodeURIComponent(text)}`;
}

/**
 * "Tu turno en Cetis: Martes 5 de enero a las 14:00 hs, con Lic. Martina Sosa. Presencial."
 *
 * No lleva especialidad ni sala: los nombres de las salas son los de las áreas, y el mensaje se lee
 * en la pantalla bloqueada.
 */
export function appointmentMessage(
  appointment: {
    startsAt: Date;
    modality: Modality;
    professionalName: string;
    status: 'PENDING' | 'CONFIRMED';
  },
  timezone: string = DEFAULT_TIMEZONE,
): string {
  const { date, minuteOfDay } = utcToLocal(appointment.startsAt, timezone);
  const when = `${formatLongDate(date)} a las ${formatMinute(minuteOfDay)} hs`;
  const modality = MODALITY_LABEL[appointment.modality];
  const detail = `${when}, con ${appointment.professionalName}. ${modality}.`;
  return appointment.status === 'PENDING'
    ? `Pediste un turno en Cetis: ${detail} Falta que la profesional lo confirme.`
    : `Tu turno en Cetis: ${detail}`;
}
