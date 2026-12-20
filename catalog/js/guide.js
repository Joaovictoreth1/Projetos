import { projectById } from './projects.js';
import { browserStorage, createNotebook } from './storage.js';
import { mountSource } from './source-view.js';
import { mountQuiz } from './quiz-view.js';

const root = document.querySelector('[data-guide]');
const project = projectById(root.dataset.guide);
mountSource(project);
mountQuiz(project);
const notebook = createNotebook(browserStorage());
const save = document.querySelector('#guide-save');
const progress = document.querySelector('#progress');
const reset = document.querySelector('#reset-progress');
const summary = document.querySelector('#progress-count');
const steps = [...root.querySelectorAll('[data-step]')];
let ephemeral = false;

function update() {
  const completed = notebook.checked(project.id);
  for (const field of steps) field.checked = completed.has(field.dataset.step);
  progress.value = completed.size;
  reset.disabled = completed.size === 0;
  summary.textContent = completed.size + ' de ' + steps.length + (ephemeral ? ' · só nesta aba' : '');
  save.setAttribute('aria-pressed', String(notebook.saved().has(project.id)));
}

function store(result) {
  ephemeral ||= !result;
  update();
}

save.hidden = false;
save.addEventListener('click', () => {
  store(notebook.setSaved(project.id, !notebook.saved().has(project.id)));
});

for (const field of steps) {
  field.closest('label').hidden = false;
  field.addEventListener('change', () => {
    store(notebook.setChecked(project.id, field.dataset.step, field.checked));
  });
}
reset.addEventListener('click', () => {
  store(notebook.clearChecked(project.id));
  steps[0].focus();
});
document.querySelector('#progress-box').hidden = false;
window.addEventListener('storage', ({ key }) => {
  if (key === null || key === notebook.storageKey) update();
});
window.addEventListener('pageshow', update);
update();

const toggle = document.querySelector('#preview-toggle');
if (toggle && !project.external) {
  const host = document.querySelector('#preview-host');
  if (project.id === 'relogio-digital') host.classList.add('clock-frame');
  let frame;
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    if (frame) {
      frame.remove();
      frame = null;
      host.hidden = true;
      toggle.textContent = 'Carregar prévia';
      toggle.setAttribute('aria-expanded', 'false');
      return;
    }
    frame = document.createElement('iframe');
    frame.title = 'Prévia: ' + project.name;
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.src = '../' + project.original;
    host.append(frame);
    host.hidden = false;
    toggle.textContent = 'Fechar prévia';
    toggle.setAttribute('aria-expanded', 'true');
  });
}
