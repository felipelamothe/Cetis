import { Module } from '@nestjs/common';
import { WorkshopsController } from './workshops.controller.js';
import { WorkshopsService } from './workshops.service.js';

/** Cartelera de talleres y cursos. La carga desde el panel es E4.1-07. */
@Module({
  controllers: [WorkshopsController],
  providers: [WorkshopsService],
})
export class WorkshopsModule {}
