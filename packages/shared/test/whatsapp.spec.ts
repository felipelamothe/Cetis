import { describe, expect, it } from 'vitest';
import { appointmentMessage, whatsappNumber, whatsappUrl } from '../src/index.js';

describe('whatsappNumber', () => {
  it.each([
    ['+54 9 11 5555-0100', '5491155550100'],
    ['+54 11 5555-0100', '5491155550100'],
    ['54 11 5555 0100', '5491155550100'],
    ['011 5555-0100', '5491155550100'],
    ['(11) 5555-0100', '5491155550100'],
    ['+598 94 123 456', '59894123456'],
    ['15 5555-0100', null],
    ['5555-0100', null],
  ])('%s → %s', (phone, expected) => {
    expect(whatsappNumber(phone)).toBe(expected);
  });
});

describe('mensaje del turno', () => {
  const appointment = {
    startsAt: new Date('2027-01-05T17:00:00Z'),
    modality: 'IN_PERSON',
    professionalName: 'Lic. Martina Sosa',
    status: 'CONFIRMED',
  } as const;
  const text = appointmentMessage(appointment);

  it('dice fecha, hora local, profesional y modalidad', () => {
    expect(text).toBe(
      'Tu turno en Cetis: Martes 5 de enero a las 14:00 hs, con Lic. Martina Sosa. Presencial.',
    );
  });

  it('si está pendiente no lo da por confirmado', () => {
    const pending = appointmentMessage({ ...appointment, status: 'PENDING' });
    expect(pending).toMatch(/^Pediste un turno .* Falta que la profesional lo confirme\.$/);
  });

  it('va codificado en el enlace, con o sin número', () => {
    const url = new URL(whatsappUrl(text, '11 5555-0100'));
    expect(url.pathname).toBe('/5491155550100');
    expect(url.searchParams.get('text')).toBe(text);
    expect(new URL(whatsappUrl(text)).pathname).toBe('/');
  });
});
