import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';

/**
 * Trabajo que sigue después de responder. Se usa cuando el tiempo de respuesta delataría algo: si
 * recuperar la contraseña tardara más con un correo registrado, revelaría quién tiene cuenta.
 *
 * Es en memoria: si el proceso se corta, se pierde. Para lo que no se puede perder está la cola de
 * NotificationLog.
 */
@Injectable()
export class BackgroundTasks implements OnModuleDestroy {
  private readonly logger = new Logger(BackgroundTasks.name);
  private readonly pending = new Set<Promise<void>>();

  run(name: string, task: () => Promise<void>): void {
    const promise = task()
      // Solo el tipo de error: el mensaje puede traer el correo o el enlace con el token.
      .catch((error: unknown) => {
        const { name: type, code } = error as { name?: string; code?: string };
        this.logger.error(`${name} falló: ${type ?? 'error'} ${code ?? ''}`.trimEnd());
      })
      .finally(() => this.pending.delete(promise));
    this.pending.add(promise);
  }

  /** Espera lo que esté en curso. Al apagar, y en los tests. */
  async idle(): Promise<void> {
    while (this.pending.size > 0) await Promise.all(this.pending);
  }

  async onModuleDestroy(): Promise<void> {
    await this.idle();
  }
}
