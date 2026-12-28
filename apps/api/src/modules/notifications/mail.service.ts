import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import type { Env } from '../../config/env.js';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Envío directo por SMTP. En desarrollo todo cae en Mailpit: http://localhost:8025 */
@Injectable()
export class MailService {
  private readonly from: string;
  private readonly transport: ReturnType<typeof createTransport>;

  constructor(config: ConfigService<Env, true>) {
    const get = <K extends keyof Env>(key: K): Env[K] => config.get(key, { infer: true });
    const port = get('SMTP_PORT');
    const user = get('SMTP_USER');
    this.from = get('MAIL_FROM');
    this.transport = createTransport({
      host: get('SMTP_HOST'),
      port,
      secure: port === 465,
      // En producción nunca se manda un enlace de cuenta sin cifrar.
      requireTLS: get('NODE_ENV') === 'production' && port !== 465,
      ...(user && { auth: { user, pass: get('SMTP_PASS') ?? '' } }),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  async send(mail: Mail): Promise<void> {
    await this.transport.sendMail({ from: this.from, ...mail });
  }
}
