import { Module } from '@nestjs/common';
import { SpecialtiesController } from './specialties.controller.js';
import { SpecialtiesService } from './specialties.service.js';

/**
 * Especialidades del centro.
 *
 * Es el módulo de referencia: controlador fino, regla en el servicio, contrato Zod en
 * packages/shared y test de integración contra Postgres. Los demás siguen este esquema.
 */
@Module({
  controllers: [SpecialtiesController],
  providers: [SpecialtiesService],
  exports: [SpecialtiesService],
})
export class SpecialtiesModule {}
