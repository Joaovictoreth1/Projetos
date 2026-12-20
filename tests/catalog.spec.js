import { expect, test } from '@playwright/test';
import { PROJECTS } from '../catalog/js/projects.js';

const root = '/Projetos/';
const results = (page) => page.locator('#project-grid > li:visible');
const search = (page) => page.getByRole('search', { name: 'Projetos' });
const apply = (page) => search(page).getByRole('button', { name: 'Aplicar' }).click();

test('each catalog card links to a substantive guide and its untouched original', async ({ page, request }) => {
  await page.goto(root);
  await expect(results(page)).toHaveCount(PROJECTS.length);
  for (const project of PROJECTS) {
    const entry = page.locator('[data-project="' + project.id + '"]');
    await expect(entry.getByRole('link', { name: project.name, exact: true })).toHaveAttribute('href', './guias/' + project.id + '.html');
    const original = await entry.getByRole('link', { name: 'Original: ' + project.name, exact: true }).getAttribute('href');
    expect(original).toBe('./' + project.original);
    expect((await request.get(root + project.original)).ok()).toBe(true);

    await entry.getByRole('link', { name: project.name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(project.name + '.');
    await expect(page.getByRole('heading', { name: 'Teste e observe' })).toBeVisible();
    await expect(page.locator('.practice > li')).toHaveCount(project.checks.length);
    await expect(page.getByRole('link', { name: 'Abrir original' })).toHaveAttribute('href', '../' + project.original);
    await page.goBack();
  }
});

test('filters combine, persist through reload, and support history navigation', async ({ page }) => {
  await page.goto(root + '#acervo');
  const fields = search(page);
  await fields.getByLabel('Busca').fill('RELOGIO dispositivo');
  await fields.getByLabel('Categoria').selectOption('utilities');
  await fields.getByLabel('Conceito').selectOption('time');
  await apply(page);
  await expect(results(page)).toHaveCount(1);
  await expect(results(page).getByRole('heading')).toHaveText('Relógio digital');
  await expect(page).toHaveURL(/q=RELOGIO\+dispositivo&category=utilities&topic=time/);

  await page.reload();
  await expect(fields.getByLabel('Busca')).toHaveValue('RELOGIO dispositivo');
  await expect(fields.getByLabel('Conceito')).toHaveValue('time');

  await fields.getByLabel('Busca').fill('sem resultado');
  await apply(page);
  await expect(page.getByText('Nenhum projeto corresponde')).toBeVisible();
  await page.goBack();
  await expect(results(page).getByRole('heading')).toHaveText('Relógio digital');
  await page.goForward();
  await expect(page.getByText('Nenhum projeto corresponde')).toBeVisible();
  await page.getByRole('button', { name: 'Ver o acervo completo' }).click();
  await expect(results(page)).toHaveCount(7);
  await expect(fields.getByLabel('Busca')).toBeFocused();
});

test('a save made on a guide can be filtered in the catalog and removed without lost focus', async ({ page, context }) => {
  await page.goto(root + '?saved=1#acervo');
  await expect(page.getByText('Nenhum projeto salvo')).toBeVisible();
  const other = await context.newPage();
  await other.goto(root + 'guias/cronometro.html');
  await other.getByRole('button', { name: 'Salvar no acervo' }).click();
  await expect(other.getByRole('button', { name: 'Salvar no acervo' })).toHaveAttribute('aria-pressed', 'true');
  await expect(results(page).getByRole('heading')).toHaveText('Cronômetro');

  const saved = page.getByRole('button', { name: 'Salvar Cronômetro', exact: true });
  await expect(saved).toHaveAttribute('aria-pressed', 'true');
  await saved.click();
  await expect(page.getByText('Nenhum projeto salvo')).toBeVisible();
  await expect(search(page).getByLabel('Só salvos')).toBeFocused();
  await expect(other.getByRole('button', { name: 'Salvar no acervo' })).toHaveAttribute('aria-pressed', 'false');
});

test('preview loads only on request, works, and closes without granting storage access', async ({ page }) => {
  const originalRequests = [];
  page.on('request', (request) => {
    if (request.url().endsWith('01_calculadora_simples.html')) originalRequests.push(request.url());
  });
  await page.goto(root + 'guias/calculadora.html');
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(originalRequests).toEqual([]);
  const load = page.getByRole('button', { name: 'Carregar prévia' });
  await load.click();

  const iframe = page.locator('iframe');
  await expect(iframe).toHaveAttribute('sandbox', 'allow-scripts');
  const preview = page.frameLocator('iframe[title="Prévia: Calculadora"]');
  for (const key of ['7', '*', '8', '=']) {
    await preview.getByRole('button', { name: key, exact: true }).click();
  }
  await expect(preview.locator('#display')).toHaveValue('56');
  expect(originalRequests).toHaveLength(1);

  const close = page.getByRole('button', { name: 'Fechar prévia' });
  await close.click();
  await expect(load).toBeFocused();
  await expect(load).toHaveAttribute('aria-expanded', 'false');
  await expect(iframe).toHaveCount(0);
});

test('practice marks persist, advanced explanations open, and reset is isolated to one guide', async ({ page }) => {
  await page.goto(root + 'guias/calculadora.html');
  const check = page.getByRole('checkbox', { name: /Execute uma expressão/ });
  await check.check();
  await page.locator('.practice > li').first().getByText('Por que isso acontece?').click();
  await expect(page.getByText(/Cada clique modifica a string/)).toBeVisible();
  await expect(page.locator('#progress-count')).toHaveText('1 de 3');
  await page.reload();
  await expect(check).toBeChecked();

  await page.goto(root + 'guias/cronometro.html');
  await page.getByRole('checkbox', { name: /Comece pelo zero/ }).check();
  await page.goto(root + 'guias/calculadora.html');
  await page.getByRole('button', { name: 'Limpar marcações' }).click();
  await expect(check).not.toBeChecked();
  await expect(check).toBeFocused();
  await page.goto(root + 'guias/cronometro.html');
  await expect(page.getByRole('checkbox', { name: /Comece pelo zero/ })).toBeChecked();
});

test('Conscar is described but never embedded or loaded in the background', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push(new URL(request.url())));
  await page.goto(root + 'guias/conscar.html');
  await expect(page.getByText(/não é incorporada/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Carregar prévia' })).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(requests.every((url) => url.hostname === '127.0.0.1')).toBe(true);
  expect(requests.some((url) => url.pathname.includes('conscar-funilaria'))).toBe(false);
});
