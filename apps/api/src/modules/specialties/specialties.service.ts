import { Injectable } from '@nestjs/common';
import type { SpecialtySummary } from '@cetis/shared';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class SpecialtiesService {
  constructor(private readonly prisma: PrismaService) {}

  async findActive(): Promise<SpecialtySummary[]> {
    const specialties = await this.prisma.specialty.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        // R12: una profesional inactiva no aparece en la web.
        _count: { select: { professionals: { where: { professional: { isActive: true } } } } },
      },
    });

    return specialties.map(({ _count, ...specialty }) => ({
      ...specialty,
      professionalCount: _count.professionals,
    }));
  }
}
