import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { PROJECTS, CATEGORIES, TOPICS, guidePath } from '../catalog/js/projects.js';
import { catalog, comparison, guide } from './templates.js';
import { inspect, historyFor } from './audit.js';

const root = new URL('../', import.meta.url);
const checking = process.argv.includes('--check');
const used = new Set();
const paths = new Set();
const pattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

for (const project of PROJECTS) {
  assert.match(project.id, pattern);
  assert.ok(!used.has(project.id), 'Duplicate project ID: ' + project.id);
  assert.ok(!paths.has(project.original), 'Duplicate original: ' + project.original);
  used.add(project.id);
  paths.add(project.original);
  assert.ok(Object.hasOwn(CATEGORIES, project.category));
  assert.ok(project.topics.every((topic) => Object.hasOwn(TOPICS, topic)));
  assert.ok(project.checks.length > 0);
  assert.equal(new Set(project.checks.map(({ id }) => id)).size, project.checks.length);
  for (const { id } of project.checks) assert.match(id, pattern);
  assert.ok(readFileSync(new URL(project.original, root), 'utf8').includes('<title>'));
  assert.ok(project.connections.every((id) => id !== project.id && PROJECTS.some((entry) => entry.id === id)));
}

const files = new Map([['index.html', catalog(PROJECTS)], ['comparar.html', comparison(PROJECTS)]]);
for (const project of PROJECTS) {
  const source = readFileSync(new URL(project.original, root), 'utf8');
  files.set(guidePath(project), guide(project, inspect(source), historyFor(root, project.original)));
}

for (const [path, contents] of files) {
  const target = new URL(path, root);
  if (checking) {
    assert.equal(readFileSync(target, 'utf8'), contents, path + ' is stale; run npm run build');
  } else {
    writeFileSync(target, contents);
  }
}
console.log((checking ? 'Verified' : 'Built') + ' ' + files.size + ' catalog pages against ' + paths.size + ' original demos.');
