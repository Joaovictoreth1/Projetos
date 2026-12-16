import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createNotebook } from '../catalog/js/storage.js';

function storage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

test('saved projects are independent of verified guide steps', () => {
  const browser = storage();
  const notebook = createNotebook(browser);
  assert.equal(notebook.setSaved('calculadora', true), true);
  notebook.setChecked('calculadora', 'expression', true);
  notebook.setSaved('calculadora', false);
  const reread = createNotebook(browser);
  assert.deepEqual([...reread.saved()], []);
  assert.deepEqual([...reread.checked('calculadora')], ['expression']);
});

test('two notebook instances merge changes from shared storage', () => {
  const shared = storage();
  const first = createNotebook(shared);
  const second = createNotebook(shared);
  first.setSaved('conscar', true);
  second.setChecked('cronometro', 'start', true);
  first.setChecked('cronometro', 'pause', true);
  assert.deepEqual([...second.saved()], ['conscar']);
  assert.deepEqual([...second.checked('cronometro')], ['start', 'pause']);
});

test('clearing steps does not touch another guide or favorites', () => {
  const notebook = createNotebook(storage());
  notebook.setSaved('cronometro', true);
  notebook.setChecked('cronometro', 'start', true);
  notebook.setChecked('calculadora', 'expression', true);
  notebook.clearChecked('cronometro');
  assert.deepEqual([...notebook.saved()], ['cronometro']);
  assert.deepEqual([...notebook.checked('calculadora')], ['expression']);
  assert.equal(notebook.checked('cronometro').size, 0);
});

test('malformed storage cannot inject project IDs or unknown check IDs', () => {
  const browser = storage();
  const notebook = createNotebook(browser);
  browser.setItem(notebook.storageKey, JSON.stringify({
    saved: ['calculadora', 'unknown', 'calculadora', '__proto__', 1],
    completed: { calculadora: ['expression', 'wrong', 'expression'], unknown: ['step'] },
  }));
  assert.deepEqual([...notebook.saved()], ['calculadora']);
  assert.deepEqual([...notebook.checked('calculadora')], ['expression']);
  assert.equal(notebook.checked('unknown').size, 0);
});

test('blocked writes activate the in-memory fallback for this tab', () => {
  const notebook = createNotebook({
    getItem: () => null,
    setItem() { throw new DOMException('quota exceeded'); },
  });
  assert.equal(notebook.setSaved('calculadora', true), false);
  assert.equal(notebook.setChecked('calculadora', 'expression', true), false);
  assert.equal(notebook.saved().has('calculadora'), true);
  assert.equal(notebook.checked('calculadora').has('expression'), true);
});

test('corrupt JSON does not prevent reading or making local changes', () => {
  const browser = storage();
  const notebook = createNotebook(browser);
  browser.setItem(notebook.storageKey, 'not json');
  assert.equal(notebook.saved().size, 0);
  notebook.setSaved('relogio-digital', true);
  assert.deepEqual([...notebook.saved()], ['relogio-digital']);
});
