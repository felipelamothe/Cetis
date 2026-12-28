import { Module } from '@nestjs/common';
import { MailService } from './mail.service.js';

/** Envío de correos. Faltan la cola, las plantillas y los recordatorios. Backlog: E4.7. */
@Module({ providers: [MailService], exports: [MailService] })
export class NotificationsModule {}
