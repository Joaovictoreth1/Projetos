import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { PROJECTS } from '../catalog/js/projects.js';
import { QUIZZES } from '../catalog/js/quizzes.js';

const prefix = '/Projetos/';

test('source is fetched only on demand, never executed, searchable and copyable', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const paths = [];
  page.on('request', (request) => paths.push(new URL(request.url()).pathname));
  await page.goto(prefix + 'guias/calculadora.html');
  const source = page.locator('#source-view');
  expect(paths).not.toContain(prefix + '01_calculadora_simples.html');

  await source.getByRole('button', { name: 'Carregar código' }).click();
  await expect(source.getByRole('status')).toContainText('linhas exibidas');
  await expect(source.locator('.source-line').first()).toContainText('<!DOCTYPE html>');
  await expect(source.locator('pre script')).toHaveCount(0);
  await expect(source.locator('.syntax-keyword').filter({ hasText: 'function' }).first()).toBeVisible();

  await source.getByLabel('Termo no código').fill('display');
  await source.getByRole('button', { name: 'Localizar' }).click();
  const selected = source.locator('.current-match');
  await expect(selected).toContainText('display');
  const first = await selected.textContent();
  await source.getByRole('button', { name: 'Próxima' }).click();
  await expect(selected).not.toHaveText(first);
  await source.getByRole('button', { name: 'Anterior' }).click();
  await expect(selected).toHaveText(first);

  await source.getByRole('button', { name: 'Copiar código' }).click();
  await expect(source.getByRole('status')).toHaveText('Código copiado.');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  const original = await readFile(new URL('../01_calculadora_simples.html', import.meta.url), 'utf8');
  expect(clipboard).toBe(original.replace(/\r\n/g, '\n'));
});

test('source loading failure is recoverable and search controls stay hidden until it succeeds', async ({ page }) => {
  const path = '**/Projetos/01_calculadora_simples.html';
  await page.route(path, (route) => route.fulfill({ status: 503 }));
  await page.goto(prefix + 'guias/calculadora.html');
  const view = page.locator('#source-view');
  const load = view.getByRole('button', { name: 'Carregar código' });
  await load.click();
  await expect(view.getByRole('status')).toContainText('Tente novamente');
  await expect(view.getByLabel('Termo no código')).toBeHidden();
  await page.unroute(path);
  await load.click();
  await expect(view.getByLabel('Termo no código')).toBeFocused();
});

test('static reports and real source history remain usable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto(prefix + 'guias/gerador-de-senhas.html');
    const audit = page.getByRole('region', { name: 'Indícios de qualidade' });
    await expect(audit.locator('strong').getByText('Math.random no script', { exact: true })).toBeVisible();
    await expect(audit.getByText('Leitura estática do arquivo', { exact: false })).toBeVisible();
    const commit = page.getByRole('region', { name: 'Versões no Git' }).getByRole('link').first();
    await expect(commit).toHaveAttribute('href', /^https:\/\/github\.com\/Joaovictoreth1\/Projetos\/commit\/[a-f0-9]{40}$/);
    await expect(page.getByRole('link', { name: 'Baixar arquivo original' })).toHaveAttribute('download', '');
  } finally {
    await context.close();
  }
});

test('the static audit opens the exact cited line in the keyboard-accessible source viewer', async ({ page }) => {
  await page.goto(prefix + 'guias/gerador-de-senhas.html');
  const audit = page.getByRole('region', { name: 'Indícios de qualidade' });
  const finding = audit.getByRole('listitem').filter({ hasText: 'Math.random no script' });
  const action = finding.getByRole('button', { name: /Ver linha/ });
  const line = await action.getAttribute('data-source-line');
  await action.click();
  const source = page.locator('#source-view');
  await expect(source.locator('pre')).toBeFocused();
  await expect(source.locator('.current-match')).toContainText('Math.random');
  await expect(source.getByRole('status')).toHaveText('Linha ' + line + ' selecionada pela inspeção.');
});

test('all seven exercises grade live answers and the calculator permits a retry and reset', async ({ page }) => {
  for (const { id } of PROJECTS) {
    await page.goto(prefix + 'guias/' + id + '.html');
    const quiz = page.locator('#quiz-form');
    const submit = quiz.getByRole('button', { name: 'Conferir respostas' });
    if (id === 'calculadora') {
      await quiz.getByRole('radio', { name: '20', exact: true }).check();
      await submit.click();
      await expect(quiz.getByText('Ainda não.', { exact: false })).toBeVisible();
      await expect(quiz.getByText('Selecione uma resposta.')).toBeVisible();
    }
    for (const question of QUIZZES[id]) {
      const label = question.options.find(([option]) => option === question.correct)[1];
      await quiz.getByRole('radio', { name: label, exact: true }).check();
    }
    await submit.click();
    await expect(quiz.getByRole('status')).toHaveText('2 de 2 respostas corretas.');
    await expect(quiz.locator('[data-correct="true"]')).toHaveCount(2);
    await quiz.getByRole('button', { name: 'Limpar respostas' }).click();
    await expect(quiz.getByRole('status')).toHaveText('Respostas limpas.');
    await expect(quiz.locator(':checked')).toHaveCount(0);
  }
});

test('comparison can share, swap, restore history, and run two independent local previews', async ({ page }) => {
  await page.goto(prefix + 'comparar.html?left=relogio-digital&right=cronometro');
  const cards = page.locator('.compare-card');
  await expect(cards.getByRole('heading')).toHaveText(['Relógio digital', 'Cronômetro']);
  await expect(page.getByRole('status')).toContainText('Tempo');
  await expect(page.locator('iframe')).toHaveCount(0);

  await page.getByRole('button', { name: 'Carregar prévia: Relógio digital' }).click();
  await page.getByRole('button', { name: 'Carregar prévia: Cronômetro' }).click();
  await expect(page.locator('iframe')).toHaveCount(2);
  const clock = page.frameLocator('[title="Comparação: Relógio digital"]');
  const timer = page.frameLocator('[title="Comparação: Cronômetro"]');
  await expect(clock.locator('#tempo')).toHaveText(/\d{2}:\d{2}:\d{2}/);
  await expect(timer.locator('#display')).toHaveText('00:00:00');
  await timer.getByRole('button', { name: 'Iniciar' }).click();
  await expect(timer.locator('#display')).not.toHaveText('00:00:00');
  await page.getByRole('button', { name: 'Fechar prévia: Relógio digital' }).click();
  await expect(page.locator('iframe')).toHaveCount(1);

  await page.getByRole('button', { name: 'Trocar ordem' }).click();
  await expect(cards.getByRole('heading')).toHaveText(['Cronômetro', 'Relógio digital']);
  await expect(page).toHaveURL(/left=cronometro&right=relogio-digital/);
  await page.goBack();
  await expect(cards.getByRole('heading')).toHaveText(['Relógio digital', 'Cronômetro']);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('the complete digital time fits inside a narrow guide and comparison preview', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  for (const [path, button] of [
    ['guias/relogio-digital.html', 'Carregar prévia'],
    ['comparar.html?left=relogio-digital&right=cronometro', 'Carregar prévia: Relógio digital'],
  ]) {
    await page.goto('/Projetos/' + path);
    await page.getByRole('button', { name: button, exact: true }).click();
    const time = page.frameLocator('iframe').locator('#tempo');
    await expect(time).toBeVisible();
    expect(await time.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, right } = range.getBoundingClientRect();
      return left >= 0 && right <= innerWidth;
    })).toBe(true);
    const bounds = await page.locator('iframe').boundingBox();
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(360);
  }
});

test('comparison omits the mixed-network preview and rejects selecting the same project twice', async ({ page }) => {
  await page.goto(prefix + 'comparar.html?left=conscar&right=jogo-da-velha');
  const conscar = page.locator('.compare-card').filter({ has: page.getByRole('heading', { name: 'Conscar Funilaria' }) });
  await expect(conscar.getByRole('button')).toHaveCount(0);
  await expect(conscar.getByRole('link', { name: 'Original: Conscar Funilaria' })).toHaveAttribute('href', 'conscar-funilaria/index.html');
  await page.locator('select[name="right"]').selectOption('conscar');
  await page.getByRole('button', { name: 'Comparar agora' }).click();
  await expect(page.getByRole('status')).toHaveText('Escolha dois projetos diferentes.');
  await expect(page.locator('.compare-card')).toHaveCount(0);
});
