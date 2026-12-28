'use client';

import { specialtySummarySchema } from '@cetis/shared';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Eye,
  Hand,
  Heart,
  type LucideIcon,
  MessageCircle,
  Music,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';

/** Ícono y color por especialidad. Las que se sumen usan el genérico hasta tener el suyo. */
const APPEARANCE: Record<string, { icon: LucideIcon; tone: string }> = {
  psicologia: { icon: Heart, tone: 'bg-coral-soft text-coral-strong' },
  'terapia-ocupacional': { icon: Hand, tone: 'bg-warning-soft text-warning' },
  fonoaudiologia: { icon: MessageCircle, tone: 'bg-info-soft text-info' },
  psicopedagogia: { icon: BookOpen, tone: 'bg-success-soft text-success' },
  musicoterapia: { icon: Music, tone: 'bg-coral-wash text-coral-dark' },
  'rehabilitacion-visual': { icon: Eye, tone: 'bg-neutral-soft text-neutral' },
};
const GENERIC = { icon: Stethoscope, tone: 'bg-neutral-soft text-neutral' };

export function SpecialtyGrid() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['specialties'],
    queryFn: ({ signal }) =>
      api('/specialties', { schema: specialtySummarySchema.array(), signal }),
  });

  if (isPending) {
    return (
      <div role="status" className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <span className="sr-only">Cargando especialidades…</span>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-card bg-neutral-soft" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-card border border-line bg-surface p-5">
        <p className="font-bold">No pudimos cargar las especialidades.</p>
        <Button variant="secondary" className="mt-3" onClick={() => void refetch()}>
          Probar de nuevo
        </Button>
      </div>
    );
  }

  if (data.length === 0) {
    return <p className="text-muted">Todavía no hay especialidades publicadas.</p>;
  }

  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {data.map(({ id, name, slug, professionalCount }) => {
        const { icon: Icon, tone } = APPEARANCE[slug] ?? GENERIC;
        return (
          <li key={id}>
            <Link
              href={`/especialidades/${slug}`}
              className="flex h-full flex-col rounded-card border border-line bg-surface p-4 transition-colors hover:border-line-strong"
            >
              <span className={cn('grid size-11 place-items-center rounded-control', tone)}>
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="mt-3 font-extrabold hyphens-auto">{name}</span>
              <span className="text-sm text-muted">
                {professionalCount} {professionalCount === 1 ? 'profesional' : 'profesionales'}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
