import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Une clases de Tailwind; si dos se pisan, gana la última. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
