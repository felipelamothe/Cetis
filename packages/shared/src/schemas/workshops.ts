import { z } from 'zod';
import { modalitySchema, workshopKindSchema } from '../enums.js';
import { idSchema, localDateSchema } from './common.js';

/** GET /workshops: talleres y cursos publicados que todavía no terminaron. */
export const workshopSchema = z.object({
  id: idSchema,
  kind: workshopKindSchema,
  title: z.string(),
  description: z.string(),
  /** "Niños de 6 a 10 años" */
  audience: z.string().nullable(),
  /** "Miércoles de 18 a 19:30" */
  scheduleText: z.string().nullable(),
  modality: modalitySchema,
  startDate: localDateSchema.nullable(),
  /** Último día, inclusive. null = sin fecha de fin. */
  endDate: localDateSchema.nullable(),
});
export type Workshop = z.infer<typeof workshopSchema>;
