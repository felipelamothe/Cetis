import { SpecialtyGrid } from '@/components/specialty-grid';

/** W1 · Inicio. Faltan el buscador y "Tu próximo turno" (backlog E4.6-01). */
export default function HomePage() {
  return (
    <>
      <header className="on-coral rounded-b-sheet bg-coral px-5 pt-8 pb-10 text-white">
        <div className="mx-auto max-w-4xl">
          <p className="font-display text-3xl font-bold">Cetis</p>
          <h1 className="mt-4 max-w-md font-display text-3xl font-bold">
            ¿Con quién querés atenderte?
          </h1>
        </div>
      </header>
      <div className="px-5 py-6">
        <section className="mx-auto max-w-4xl" aria-labelledby="especialidades">
          <h2 id="especialidades" className="mb-3 text-xl font-extrabold">
            Especialidades
          </h2>
          <SpecialtyGrid />
        </section>
      </div>
    </>
  );
}
