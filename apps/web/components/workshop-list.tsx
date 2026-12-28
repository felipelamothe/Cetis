'use client';

import {
  MODALITY_LABEL,
  type Workshop,
  WORKSHOP_KIND_LABEL,
  formatLongDate,
  workshopSchema,
} from '@cetis/shared';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';

function dates({ startDate, endDate }: Workshop): string | null {
  if (startDate && startDate === endDate) return formatLongDate(startDate);
  const parts = [
    startDate && `Desde el ${formatLongDate(startDate).toLowerCase()}`,
    endDate && `hasta el ${formatLongDate(endDate).toLowerCase()}`,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  const text = parts.join(' ');
  return text[0]!.toUpperCase() + text.slice(1);
}

export function WorkshopList() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['workshops'],
    queryFn: ({ signal }) => api('/workshops', { schema: workshopSchema.array(), signal }),
  });

  if (isPending) {
    return (
      <div role="status" className="grid gap-3 md:grid-cols-2">
        <span className="sr-only">Cargando talleres…</span>
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-card bg-neutral-soft" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-card border border-line bg-surface p-5">
        <p className="font-bold">No pudimos cargar los talleres.</p>
        <Button variant="secondary" className="mt-3" onClick={() => void refetch()}>
          Probar de nuevo
        </Button>
      </div>
    );
  }

  if (data.length === 0) {
    return <p className="text-muted">Por ahora no hay talleres ni cursos programados.</p>;
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {data.map((workshop) => (
        <li key={workshop.id} className="rounded-card border border-line bg-surface p-5">
          <p className="text-sm font-bold text-coral-dark">
            {WORKSHOP_KIND_LABEL[workshop.kind]} · {MODALITY_LABEL[workshop.modality]}
          </p>
          <h2 className="mt-1 text-xl font-extrabold">{workshop.title}</h2>
          <p className="mt-2">{workshop.description}</p>
          <ul className="mt-3 text-sm text-muted">
            {[workshop.audience, workshop.scheduleText, dates(workshop)]
              .filter((line) => line !== null)
              .map((line) => (
                <li key={line}>{line}</li>
              ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
