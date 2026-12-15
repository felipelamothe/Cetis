import { z } from 'zod';

export const idSchema = z.string().min(1);

/** Instante ISO 8601 con `Z` u offset. Sin zona se rechaza: sería ambiguo. */
export const instantSchema = z.iso.datetime({ offset: true });

/** Día del calendario del centro: `YYYY-MM-DD`. */
export const localDateSchema = z.iso.date();
