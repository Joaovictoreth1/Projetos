import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { filterQuery, readFilters, resultsFor, searchIndex, textKey } from '../catalog/js/filters.js';
import { cachedResource, OFFLINE_FILES } from '../catalog/js/offline-files.js';
import { CATEGORIES, guidePath, PROJECTS, TOPICS } from '../catalog/js/projects.js';
import { catalog, escape, guide } from '../scripts/templates.js';

const index = searchIndex(PROJECTS);
const scope = 'https://example.test/Projetos/';
const params = (value) => new URLSearchParams(value);
const ids = (query, saved = []) => resultsFor(index, readFilters(params(query)), new Set(saved)).map(({ id }) => id);

test('all six original exercises and Conscar appear exactly once', () => {
  const root = new URL('../', import.meta.url);
  const exercises = readdirSync(root).filter((entry) => /^0\d_.*\.html$/.test(entry));
  const paths = PROJECTS.map(({ original }) => original);
  assert.equal(new Set(paths).size, paths.length);
  assert.deepEqual([...paths].sort(), [...exercises, 'conscar-funilaria/index.html'].sort());
  for (const project of PROJECTS) {
    assert.ok(readFileSync(new URL(project.original, root), 'utf8').includes('<title>'));
    assert.ok(project.checks.every(({ title, action, expected, insight }) => title && action && expected && insight));
    assert.ok(Object.hasOwn(CATEGORIES, project.category));
    assert.ok(project.topics.every((topic) => Object.hasOwn(TOPICS, topic)));
  }
});

test('accent normalization matches decomposed text, search is case insensitive', () => {
  assert.equal(textKey('  RELÓGIO DIGITAL  '), 'relogio digital');
  assert.deepEqual(ids({ q: 'RELOGIO DIGITAL' }), ['relogio-digital', 'cronometro']);
  assert.deepEqual(ids({ q: 'cronômetro decorrido' }), ['cronometro']);
});

test('category, topic and text conditions compose rather than override', () => {
  assert.deepEqual(ids({ q: 'tempo', category: 'utilities', topic: 'time' }), ['relogio-digital', 'cronometro']);
  assert.deepEqual(ids({ q: 'jogo', category: 'utilities' }), []);
  assert.deepEqual(ids({ category: 'games', topic: 'state' }), ['jogo-da-velha']);
});

test('saved-only results never include an item outside the active filter', () => {
  const saved = ['conscar', 'calculadora', 'missing'];
  assert.deepEqual(ids({ saved: '1' }, saved), ['calculadora', 'conscar']);
  assert.deepEqual(ids({ saved: '1', category: 'sites' }, saved), ['conscar']);
  assert.deepEqual(ids({ saved: '1', category: 'games' }, saved), []);
});

test('alphabetical order changes display order without modifying the index', () => {
  assert.deepEqual(ids({ sort: 'name' }), [
    'calculadora', 'conscar', 'cronometro', 'gerador-de-senhas', 'jogo-da-velha', 'lista-de-tarefas', 'relogio-digital',
  ]);
  assert.deepEqual(ids({}), PROJECTS.map(({ id }) => id));
});

test('malformed filter values are ignored and search is bounded', () => {
  assert.deepEqual(readFilters(params({
    q: ' é'.repeat(121), category: 'constructor', topic: '__proto__', sort: 'unknown', saved: 'true',
  })), { q: 'é '.repeat(60), category: '', topic: '', sort: '', saved: false });
});

test('catalog state round trips through a proper URL query', () => {
  const values = { q: 'a+b & relógio', category: 'utilities', topic: 'time', saved: '1', sort: 'name' };
  const filters = readFilters(params(values));
  assert.deepEqual(readFilters(params(filterQuery(filters))), filters);
  assert.equal(filterQuery(readFilters(params({}))), '');
});

test('the offline allowlist accepts only bundled in-scope resources', () => {
  assert.equal(cachedResource(scope + '?topic=time#heading', scope), scope);
  assert.equal(cachedResource(scope + 'guias/cronometro.html?v=1', scope), scope + 'guias/cronometro.html');
  assert.equal(cachedResource(scope + '06_cronometro.html', scope), scope + '06_cronometro.html');
  for (const url of [
    'https://cdn.example.test/catalog/scene.js',
    'https://example.test/catalog/scene.js',
    scope + 'offline.js',
    scope + 'not-a-page',
    scope + 'conscar-funilaria/index.html',
    scope + '%2e%2e/catalog/scene.js',
  ]) assert.equal(cachedResource(url, scope), null, url);
  assert.equal(new Set(OFFLINE_FILES).size, OFFLINE_FILES.length);
});

test('static guides preserve limitations, related links, and disable Conscar embedding', () => {
  for (const project of PROJECTS) {
    const html = guide(project);
    assert.match(html, /Limite do original/);
    assert.ok(html.includes('../' + project.original));
    for (const related of project.connections) assert.ok(html.includes('./' + related + '.html'));
    assert.equal(html.includes('id="preview-toggle"'), !project.external);
  }
  const html = catalog(PROJECTS);
  for (const project of PROJECTS) assert.ok(html.includes('./' + guidePath(project)));
});

test('HTML templating escapes text and attribute delimiters', () => {
  assert.equal(escape('<hello "visitor" & friends\'>'), '&lt;hello &quot;visitor&quot; &amp; friends&#39;&gt;');
});
