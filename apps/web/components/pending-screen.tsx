/**
 * Pantalla todavía no implementada: indica qué ítem del backlog la resuelve y dónde está su
 * especificación. Al implementar la ruta se reemplaza. Cuando no quede ninguna, este archivo se
 * borra.
 */
export function PendingScreen({
  title,
  spec,
  backlog,
}: {
  title: string;
  /** Código de pantalla en docs/mockup.md, p. ej. "P2". */
  spec: string;
  /** Ítem de docs/backlog.md, p. ej. "E4.4-03". */
  backlog: string;
}) {
  return (
    <section className="max-w-xl px-5 py-8">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <div className="mt-5 rounded-card border-2 border-dashed border-line-strong p-5">
        <p className="font-bold">Pantalla pendiente</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-muted">
          <dt>Especificación</dt>
          <dd className="font-bold text-ink">docs/mockup.md, {spec}</dd>
          <dt>Backlog</dt>
          <dd className="font-bold text-ink">{backlog}</dd>
        </dl>
      </div>
    </section>
  );
}
