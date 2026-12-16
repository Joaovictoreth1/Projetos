import { PROJECTS } from './projects.js';
import { filterQuery, readFilters, resultsFor, searchIndex } from './filters.js';
import { browserStorage, createNotebook } from './storage.js';
import { configureOffline } from './offline-client.js';
import { mountEffects } from './effects.js';

const notebook = createNotebook(browserStorage());
const form = document.querySelector('#search-form');
const panel = document.querySelector('#filters');
const list = document.querySelector('#project-grid');
const entries = new Map([...list.children].map((element) => [element.dataset.project, element]));
const saveButtons = new Map([...list.querySelectorAll('[data-save]')].map((element) => [element.dataset.save, element]));
const index = searchIndex(PROJECTS);
const status = document.querySelector('#results-status');
const empty = document.querySelector('#empty');
const savesNote = document.querySelector('#saves-note');

let filters;

function updateButtons() {
  const saved = notebook.saved();
  for (const [id, button] of saveButtons) button.setAttribute('aria-pressed', String(saved.has(id)));
  return saved;
}

function render() {
  const saved = updateButtons();
  const results = resultsFor(index, filters, saved);
  const ids = new Set(results.map(({ id }) => id));
  for (const [id, entry] of entries) entry.hidden = !ids.has(id);
  const order = [...results.map(({ id }) => id), ...[...entries.keys()].filter((id) => !ids.has(id))];
  if (order.some((id, i) => list.children[i]?.dataset.project !== id)) {
    list.append(...order.map((id) => entries.get(id)));
  }
  const count = results.length;
  empty.hidden = count > 0;
  status.textContent = count === 1 ? '1 projeto encontrado' : count + ' projetos encontrados';
  if (!count) {
    const noSaved = filters.saved && !saved.size;
    document.querySelector('#empty-title').textContent = noSaved ? 'Nenhum projeto salvo' : 'Nenhum projeto corresponde';
    document.querySelector('#empty-copy').textContent = noSaved
      ? 'Limpe os filtros e salve um guia para encontrá-lo aqui.'
      : 'Tente outro termo ou amplie os filtros.';
  }
}

function syncForm() {
  for (const [name, value] of Object.entries(filters)) {
    const field = form.elements.namedItem(name);
    if (field.type === 'checkbox') field.checked = value;
    else field.value = value;
  }
}

function apply(next, { push = true, focus = false } = {}) {
  filters = readFilters(next);
  syncForm();
  const url = new URL(window.location.href);
  url.search = filterQuery(filters);
  if (push && url.href !== window.location.href) window.history.pushState(null, '', url);
  render();
  if (focus) form.elements.q.focus();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  apply(new FormData(form));
});

function clear() {
  panel.open = true;
  apply(new URLSearchParams(), { focus: true });
}

document.querySelector('#clear').addEventListener('click', clear);
document.querySelector('#empty-clear').addEventListener('click', clear);

for (const [id, button] of saveButtons) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const wasSaved = notebook.saved().has(id);
    const kept = notebook.setSaved(id, !wasSaved);
    if (!kept) savesNote.textContent = 'Armazenamento indisponível. Os salvos valem apenas nesta aba.';
    render();
    if (filters.saved && wasSaved) form.elements.saved.focus();
  });
}

window.addEventListener('storage', ({ key }) => {
  if (key === null || key === notebook.storageKey) render();
});
window.addEventListener('popstate', () => apply(new URLSearchParams(location.search), { push: false }));

panel.hidden = false;
savesNote.hidden = false;
apply(new URLSearchParams(location.search), { push: false });
configureOffline();
mountEffects();
