import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { specialtySummarySchema, type SpecialtySummary } from '@cetis/shared';
import { Public } from '../../common/decorators/auth.decorators.js';
import { SpecialtiesService } from './specialties.service.js';

@ApiTags('catálogo')
@Public()
@Controller('specialties')
export class SpecialtiesController {
  constructor(private readonly specialties: SpecialtiesService) {}

  /** Especialidades activas con la cantidad de profesionales que las atienden. */
  @Get()
  @ApiOkResponse({ standardSchema: specialtySummarySchema.array() })
  findAll(): Promise<SpecialtySummary[]> {
    return this.specialties.findActive();
  }
}
