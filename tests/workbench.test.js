import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PROJECTS } from '../catalog/js/projects.js';
import { comparisonQuery, comparisonValues } from '../catalog/js/comparison.js';
import { grade, QUIZZES } from '../catalog/js/quizzes.js';
import { highlight, lex, matchingLines, sourceParts } from '../catalog/js/source.js';
import { historyFor, inspect } from '../scripts/audit.js';

const root = new URL('../', import.meta.url);
const sourceOf = (project) => readFileSync(new URL(project.original, root), 'utf8');
const flatten = (tokens) => tokens.map(({ text }) => text).join('');

test('source segmentation enters raw-text style and script blocks and ignores fake tags in comments', () => {
  const source = '<!-- <script> -->\r\n<style>.test { color: red; }</style>\n<script>const n = 2</script>';
  const parts = sourceParts(source);
  assert.deepEqual(parts.map(({ language }) => language), ['html', 'css', 'html', 'js', 'html']);
  assert.equal(flatten(parts), source);
  for (const part of parts) assert.equal(source.slice(part.start, part.start + part.text.length), part.text);
});

test('highlight retains every line and character of every actual demo', () => {
  for (const project of PROJECTS) {
    const source = sourceOf(project);
    assert.equal(highlight(source).map(flatten).join('\n'), source.replace(/\r\n|\r/g, '\n'), project.id);
  }
});

test('highlighter preserves strings, highlights JS keywords and CSS properties, and keeps unknown grammar as plain text', () => {
  assert.deepEqual(lex('const x = "<b>";', 'js').filter(({ kind }) => kind).map(({ kind, text }) => [kind, text]), [
    ['keyword', 'const'],
    ['operator', '='],
    ['string', '"<b>"'],
    ['operator', ';'],
  ]);
  assert.ok(lex('color: #ff0', 'css').some(({ kind, text }) => kind === 'property' && text === 'color'));
  assert.deepEqual(lex('<b>', '__proto__'), [{ kind: '', text: '<b>' }]);
});

test('line search is case-insensitive across token boundaries without treating the query as regex', () => {
  const lines = highlight('<script>\nconst found = 7;\n// CONST FOUND is repeated\n</script>');
  assert.deepEqual(matchingLines(lines, ' Const Found '), [2, 3]);
  assert.deepEqual(matchingLines(lines, '.*'), []);
  assert.deepEqual(matchingLines(lines, ' '), []);
});

test('source audit reports matching locations and ignores comments and JS strings as markup', () => {
  const source = [
    '<html lang="pt-BR">',
    '<meta name="viewport"><h1>Título</h1>',
    '<!-- <img src="fake.jpg"> -->',
    '<img src="example.jpg"><img src="decor.jpg" alt="">',
    '<script>const snippet = "<img src=x>";</script>',
    '<button id="dup">Testar</button>',
    '<span id="dup" onclick="action()">Teste</span>',
    '<label for="mail">E-mail</label><input id="mail">',
    '<input id="anonymous">',
  ].join('\n');
  const audit = inspect(source);
  const findings = Object.fromEntries(audit.findings.map(({ id, lines }) => [id, lines]));
  assert.equal(audit.lines, 9);
  assert.equal(audit.hasLanguage, true);
  assert.equal(audit.hasViewport, true);
  assert.deepEqual(audit.headings, [{ level: 1, line: 2 }]);
  assert.deepEqual(findings, {
    'image-alt': [4],
    'inline-handler': [7],
    'interactive-generic': [7],
    'explicit-label': [9],
    'duplicate-id': [6, 7],
  });
});

test('original security caveats and external references remain evidence, not an audit score', () => {
  const random = inspect(sourceOf(PROJECTS.find(({ id }) => id === 'gerador-de-senhas')));
  const conscar = inspect(sourceOf(PROJECTS.find(({ id }) => id === 'conscar')));
  assert.ok(random.findings.some(({ id }) => id === 'math-random'));
  assert.ok(conscar.findings.some(({ id }) => id === 'external'));
  assert.equal(Object.hasOwn(conscar, 'score'), false);
});

test('all tracked demo timelines resolve to commit hashes and dates from Git', () => {
  for (const project of PROJECTS) {
    const entries = historyFor(root, project.original);
    assert.ok(entries.length >= 1 && entries.length <= 12, project.original);
    assert.equal(new Set(entries.map(({ hash }) => hash)).size, entries.length);
    for (const { hash, date, subject } of entries) {
      assert.match(hash, /^[a-f0-9]{40}$/);
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(subject);
    }
  }
});

test('every original has distinct choices and automatically gradeable questions', () => {
  assert.deepEqual(Object.keys(QUIZZES).sort(), PROJECTS.map(({ id }) => id).sort());
  for (const [id, questions] of Object.entries(QUIZZES)) {
    assert.equal(new Set(questions.map((question) => question.id)).size, questions.length, id);
    for (const question of questions) {
      assert.ok(question.why, id);
      assert.equal(question.options.filter(([option]) => option === question.correct).length, 1, id);
      assert.equal(new Set(question.options.map(([option]) => option)).size, question.options.length, id);
    }
    const answers = new Map(questions.map(({ id, correct }) => [id, correct]));
    assert.equal(grade(questions, answers).every(({ answered, correct }) => answered && correct), true);
  }
});

test('grading distinguishes absent, unexpected, and incorrect options', () => {
  const questions = QUIZZES.calculadora;
  const reasons = grade(questions, new Map([['precedence', 'unexpected'], ['expression', 'calculate']]));
  assert.deepEqual(reasons.map(({ answered, correct }) => [answered, correct]), [[false, false], [true, false]]);
});

test('comparison accepts only catalog IDs and preserves left and right', () => {
  const params = new URLSearchParams(comparisonQuery('cronometro', 'relogio-digital'));
  assert.deepEqual(comparisonValues(params), ['cronometro', 'relogio-digital']);
  assert.deepEqual(comparisonValues(new URLSearchParams('left=conscar&right=../../index')), ['conscar', '']);
  assert.equal(comparisonQuery('missing', 'conscar'), 'right=conscar');
});
