import { expect, test } from '@playwright/test';

test('el inicio muestra las especialidades que devuelve la API', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¿Con quién querés atenderte?');
  for (const name of [
    'Psicología',
    'Terapia ocupacional',
    'Fonoaudiología',
    'Psicopedagogía',
    'Musicoterapia',
    'Rehabilitación visual',
  ]) {
    await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible();
  }
});

test('el inicio avisa si la API no responde y permite reintentar', async ({ page }) => {
  await page.route('**/api/v1/specialties', (route) => route.abort());
  await page.goto('/');

  await expect(page.getByText('No pudimos cargar las especialidades.')).toBeVisible({
    timeout: 15_000,
  });
  await page.unroute('**/api/v1/specialties');
  await page.getByRole('button', { name: 'Probar de nuevo' }).click();
  await expect(page.getByRole('link', { name: /Psicología/ })).toBeVisible();
});

test('Talleres se abre desde la barra y muestra la cartelera', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Talleres' }).click();

  await expect(page).toHaveURL('/talleres');
  await expect(page.getByRole('heading', { name: 'Música y movimiento' })).toBeVisible();
  await expect(page.getByText('Desde el viernes 5 de marzo')).toBeVisible();
});

test('/pro se puede instalar y sus botones son grandes', async ({ page, request }) => {
  await page.goto('/pro');

  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ start_url: '/pro', display: 'standalone' });
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).ok()).toBe(true);
  }

  for (const label of ['Agenda', 'Pacientes', 'Bloquear']) {
    const box = await page.getByRole('link', { name: label }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(52);
  }
});

test('/admin navega entre secciones', async ({ page }) => {
  await page.goto('/admin');
  await page.getByRole('link', { name: 'Salas' }).click();

  await expect(page).toHaveURL('/admin/salas');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Salas');
  await expect(page.getByRole('link', { name: 'Salas' })).toHaveAttribute('aria-current', 'page');
});
