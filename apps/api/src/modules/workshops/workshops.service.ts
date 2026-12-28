import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Workshop, utcToLocal } from '@cetis/shared';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Columna `date`: Prisma la entrega como medianoche UTC. */
const toLocalDate = (value: Date | null) => value?.toISOString().slice(0, 10) ?? null;

@Injectable()
export class WorkshopsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async findPublished(): Promise<Workshop[]> {
    const timezone = this.config.get('APP_TIMEZONE', { infer: true });
    const today = new Date(`${utcToLocal(new Date(), timezone).date}T00:00:00Z`);

    const workshops = await this.prisma.workshop.findMany({
      // El último día se sigue mostrando: endDate es inclusive.
      where: { isPublished: true, OR: [{ endDate: null }, { endDate: { gte: today } }] },
      orderBy: [{ startDate: { sort: 'asc', nulls: 'last' } }, { title: 'asc' }],
      select: {
        id: true,
        kind: true,
        title: true,
        description: true,
        audience: true,
        scheduleText: true,
        modality: true,
        startDate: true,
        endDate: true,
      },
    });

    return workshops.map((workshop) => ({
      ...workshop,
      startDate: toLocalDate(workshop.startDate),
      endDate: toLocalDate(workshop.endDate),
    }));
  }
}
