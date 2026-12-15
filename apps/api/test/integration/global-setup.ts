import { execFileSync } from 'node:child_process';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { config } from 'dotenv';

/**
 * Prepara una base Postgres real con todas las migraciones aplicadas.
 *
 * Por defecto levanta un contenedor descartable. Con TEST_DATABASE_URL usa esa base, y exige
 * "test" en el nombre porque los tests la vacían.
 */
export default async function setup(): Promise<() => Promise<void>> {
  const envPath = new URL('../../../../.env', import.meta.url);
  const examplePath = new URL('../../../../.env.example', import.meta.url);
  config({ path: [envPath, examplePath].map((url) => url.pathname), quiet: true });

  let url = process.env.TEST_DATABASE_URL;
  let stop = async () => {};

  if (url) {
    const database = new URL(url).pathname.slice(1);
    if (!database.includes('test')) {
      throw new Error(`TEST_DATABASE_URL apunta a "${database}": el nombre debe incluir "test".`);
    }
  } else {
    const container = await new PostgreSqlContainer('postgres:16').start();
    url = container.getConnectionUri();
    stop = async () => {
      await container.stop();
    };
  }

  process.env.DATABASE_URL = url;
  process.env.NODE_ENV = 'test';
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return stop;
}
