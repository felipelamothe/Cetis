import type { Mail } from '../notifications/mail.service.js';

type Content = Omit<Mail, 'to'>;

interface Template {
  subject: string;
  intro: string;
  action: string;
  url: string;
  outro: string;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** Provisorio: las plantillas con React Email son E4.7-02. */
function render({ subject, intro, action, url, outro }: Template): Content {
  return {
    subject,
    text: `Hola:\n\n${intro}\n\n${action}: ${url}\n\n${outro}\n\nCetis`,
    html: `<p>Hola:</p><p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(url)}">${escapeHtml(action)}</a></p><p>${escapeHtml(outro)}</p><p>Cetis</p>`,
  };
}

/**
 * El token va después de `#`: el navegador no manda esa parte al servidor, así que no queda en los
 * logs ni en el header Referer.
 */
const link = (origin: string, path: string, token: string) => `${origin}${path}#token=${token}`;

const IGNORE = 'Si no fuiste vos, ignorá este correo: no va a pasar nada.';

export const verificationEmail = (origin: string, token: string) =>
  render({
    subject: 'Confirmá tu correo',
    intro: 'Para terminar de crear tu cuenta en Cetis, confirmá tu correo.',
    action: 'Confirmar mi correo',
    url: link(origin, '/verificar', token),
    outro: `El enlace sirve una sola vez y vence en 24 horas. ${IGNORE}`,
  });

/** Alguien quiso registrarse con un correo que ya tiene cuenta. La pantalla no lo dice; esto sí. */
export const alreadyRegisteredEmail = (origin: string) =>
  render({
    subject: 'Ya tenés una cuenta',
    intro:
      'Quisieron crear una cuenta en Cetis con este correo, pero ya tenés una. Ingresá con tu contraseña o, si no la recordás, pedí una nueva.',
    action: 'Recuperar mi contraseña',
    url: `${origin}/recuperar`,
    outro: IGNORE,
  });

export const passwordResetEmail = (origin: string, token: string) =>
  render({
    subject: 'Cambiá tu contraseña',
    intro: 'Pediste cambiar tu contraseña de Cetis.',
    action: 'Elegir una contraseña nueva',
    url: link(origin, '/restablecer', token),
    outro: `El enlace sirve una sola vez y vence en 1 hora. ${IGNORE}`,
  });

export const inviteEmail = (origin: string, token: string) =>
  render({
    subject: 'Te invitaron a Cetis',
    intro: 'Ya tenés una cuenta en Cetis. Elegí tu contraseña para empezar a usarla.',
    action: 'Elegir mi contraseña',
    url: link(origin, '/invitacion', token),
    outro: 'El enlace sirve una sola vez y vence en 7 días.',
  });
