import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { PROJECTS, guidePath } from '../catalog/js/projects.js';

const prefix = '/Projetos/';
async function violations(page) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return report.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]);
}

async function doubleFonts(page) {
  await page.evaluate(() => {
    const elements = [...document.body.querySelectorAll('*')];
    const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
    elements.forEach((element, index) => { element.style.fontSize = sizes[index] * 2 + 'px'; });
  });
}

async function expectLayout(page) {
  const result = await page.evaluate(() => {
    const limit = document.documentElement.clientWidth;
    return {
      limit,
      scrollWidth: document.documentElement.scrollWidth,
      labels: [...document.querySelectorAll('.field')].filter((label) => label.offsetWidth).map((label) => {
        const text = [...label.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
        const range = new Range();
        range.selectNode(text);
        return range.getBoundingClientRect().bottom - label.querySelector('input,select').getBoundingClientRect().top;
      }),
      headings: [...document.querySelectorAll('h1, .section-heading h2')].flatMap((heading) =>
        [...heading.childNodes, ...heading.querySelectorAll('em')].flatMap((node) => {
          const text = node.nodeType === Node.TEXT_NODE ? node : node.firstChild;
          if (!text || text.nodeType !== Node.TEXT_NODE) return [];
          return [...text.textContent.matchAll(/\S+/g)].map((word) => {
            const range = new Range();
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            const boxes = [...range.getClientRects()];
            return { word: word[0], lines: boxes.length, right: Math.max(...boxes.map((box) => box.right)) };
          });
        }),
      ),
    };
  });
  expect(result.scrollWidth).toBeLessThanOrEqual(result.limit + 1);
  for (const gap of result.labels) expect(gap).toBeLessThanOrEqual(1);
  for (const { word, lines, right } of result.headings) {
    expect(lines, word).toBe(1);
    expect(right, word).toBeLessThanOrEqual(result.limit + 1);
  }
}

test('visible focus, skip navigation, native form and guide pass accessibility checks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(prefix);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Pular para o conteúdo' });
  await expect(skip).toBeFocused();
  expect(await skip.evaluate((link) => getComputedStyle(link).outlineWidth)).toBe('3px');
  await page.keyboard.press('Enter');
  await expect(page.locator('#principal')).toBeFocused();
  expect(await violations(page)).toEqual([]);

  await page.getByRole('link', { name: 'Calculadora', exact: true }).click();
  expect(await violations(page)).toEqual([]);
});

test('360 px with per-element doubled text keeps display words whole and labels above controls', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(prefix);
  await expect(page.getByRole('search', { name: 'Projetos' })).toBeVisible();
  await doubleFonts(page);
  await expectLayout(page);
  await page.getByRole('link', { name: 'Gerador de senhas', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Salvar no acervo' })).toBeVisible();
  await doubleFonts(page);
  await expectLayout(page);
});

test('quiz alternatives stay inside all seven guides at 360 px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const project of PROJECTS) {
    await page.goto(prefix + guidePath(project));
    await expect(page.locator('#quiz-form')).toBeVisible();
    const dimensions = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('html, body, body *')].filter((element) => element instanceof HTMLElement);
      const sizes = nodes.map((element) => parseFloat(getComputedStyle(element).fontSize));
      nodes.forEach((element, index) => { element.style.fontSize = sizes[index] * 2 + 'px'; });
      return {
        width: document.documentElement.scrollWidth,
        right: Math.max(...[...document.querySelectorAll('.quiz legend, .quiz label span')].flatMap((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return [...range.getClientRects()].map(({ right }) => right);
        })),
      };
    });
    expect(dimensions.width, project.id).toBeLessThanOrEqual(361);
    expect(dimensions.right, project.id).toBeLessThanOrEqual(361);
  }
});

test('reduced motion and no JavaScript both keep the SVG fallback and real navigation', async ({ page, browser, baseURL }) => {
  const requested = [];
  page.on('request', (request) => requested.push(new URL(request.url())));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(prefix);
  await expect(page.locator('.scene-static')).toBeVisible();
  await expect(page.locator('.scene-live')).toHaveCount(0);
  expect(requested.some((url) => url.pathname.endsWith('/scene.js'))).toBe(false);
  expect(requested.every((url) => url.hostname === '127.0.0.1')).toBe(true);

  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const staticPage = await context.newPage();
    await staticPage.goto(prefix);
    await expect(staticPage.locator('.scene-static')).toBeVisible();
    await expect(staticPage.locator('.catalog-entry')).toHaveCount(7);
    await staticPage.getByRole('link', { name: 'Relógio digital', exact: true }).click();
    await expect(staticPage.getByRole('heading', { name: 'Como funciona' })).toBeVisible();
    await expect(staticPage.getByRole('link', { name: 'Abrir original' })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('the optional local scene appears near the viewport and reveal follows scroll', async ({ page }) => {
  await page.goto(prefix);
  await expect(page.locator('.scene-live')).toBeVisible();
  await expect(page.locator('.plate')).toHaveCount(3);
  const lab = page.locator('[data-reveal]');
  await expect(lab).not.toHaveClass(/is-revealed/);
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toHaveClass(/is-revealed/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.scene-static')).toBeVisible();
});
