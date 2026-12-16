import { expect, test } from '@playwright/test';

const prefix = '/Projetos/';

test('offline bundle is opt-in and serves the catalog, guide and original under the project path', async ({ context, page }) => {
  await page.goto(prefix);
  const save = page.getByRole('button', { name: 'Guardar para uso offline' });
  await expect(save).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await save.click();
  await expect(page.locator('#offline-status')).toContainText('disponível offline');
  await page.waitForFunction(() => navigator.serviceWorker.controller);

  const installed = await page.evaluate(async () => {
    const name = (await caches.keys()).find((entry) => entry.startsWith('projetos-offline-'));
    return (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname);
  });
  expect(installed).toContain(prefix + 'guias/conscar.html');
  expect(installed).not.toContain(prefix + 'conscar-funilaria/index.html');

  await context.setOffline(true);
  await page.goto(prefix + '?q=cronometro#acervo');
  await expect(page.locator('#results-status')).toHaveText('1 projeto encontrado');
  await page.getByRole('link', { name: 'Cronômetro', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cronômetro.');
  await page.getByRole('button', { name: 'Carregar prévia' }).click();
  const preview = page.frameLocator('iframe[title="Prévia: Cronômetro"]');
  await preview.getByRole('button', { name: 'Iniciar' }).click();
  await expect(preview.locator('#display')).not.toHaveText('00:00:00');
  await page.getByRole('link', { name: 'Abrir original' }).click();
  await expect(page).toHaveURL(/06_cronometro\.html$/);
  await expect(page.locator('#display')).toHaveText('00:00:00');
});

test('a first attempt without a connection does not claim offline readiness', async ({ context, page }) => {
  await page.goto(prefix);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Guardar para uso offline' }).click();
  await expect(page.locator('#offline-status')).toHaveText(
    'Não foi possível guardar agora. Confira a conexão e tente novamente.',
  );
  await expect(page.getByRole('button', { name: 'Guardar para uso offline' })).toBeEnabled();
});
