import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { type Workshop, workshopSchema } from '@cetis/shared';
import { Public } from '../../common/decorators/auth.decorators.js';
import { WorkshopsService } from './workshops.service.js';

@ApiTags('catálogo')
@Public()
@Controller('workshops')
export class WorkshopsController {
  constructor(private readonly workshops: WorkshopsService) {}

  /** Talleres y cursos publicados que todavía no terminaron, el más próximo primero. */
  @Get()
  @ApiOkResponse({ standardSchema: workshopSchema.array() })
  findAll(): Promise<Workshop[]> {
    return this.workshops.findPublished();
  }
}
