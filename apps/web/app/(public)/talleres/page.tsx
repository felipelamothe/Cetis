import type { Metadata } from 'next';
import { WorkshopList } from '@/components/workshop-list';

export const metadata: Metadata = { title: 'Talleres y cursos' };

/** W10 · Talleres y cursos. */
export default function WorkshopsPage() {
  return (
    <section className="mx-auto max-w-4xl px-5 py-8">
      <h1 className="text-2xl font-extrabold">Talleres y cursos</h1>
      <p className="mt-1 mb-5 text-muted">Para participar, consultá en el centro.</p>
      <WorkshopList />
    </section>
  );
}
