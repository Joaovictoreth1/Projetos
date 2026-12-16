import { highlight, matchingLines } from './source.js';

const newElement = (tag, text) => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
};

function renderLines(box, lines) {
  const fragment = document.createDocumentFragment();
  const rows = [];
  lines.forEach((tokens, index) => {
    const row = newElement('span');
    row.className = 'source-line';
    const number = newElement('span', String(index + 1));
    number.className = 'line-number';
    number.setAttribute('aria-hidden', 'true');
    const code = newElement('span');
    for (const { kind, text } of tokens) {
      if (!kind) code.append(document.createTextNode(text));
      else {
        const span = newElement('span', text);
        span.className = 'syntax-' + kind;
        code.append(span);
      }
    }
    row.append(number, code);
    fragment.append(row);
    rows.push(row);
  });
  box.replaceChildren(fragment);
  return rows;
}

export function mountSource(project) {
  const view = document.querySelector('#source-view');
  if (!view) return;
  const load = view.querySelector('[data-source-load]');
  const status = view.querySelector('[data-source-status]');
  const copy = view.querySelector('[data-source-copy]');
  const form = view.querySelector('form');
  const input = form.elements.namedItem('line-search');
  const next = form.querySelector('[data-source-next]');
  const previous = form.querySelector('[data-source-previous]');
  const box = view.querySelector('pre');
  let source;
  let lines;
  let rows = [];
  let matches = [];
  let current = 0;
  let loading;

  function showLine(line) {
    const row = rows[line - 1];
    if (!row) return false;
    for (const item of rows) item.classList.remove('current-match');
    row.classList.add('current-match');
    box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    return true;
  }

  function updateMatch() {
    previous.disabled = next.disabled = matches.length < 2;
    if (!showLine(matches[current])) {
      for (const row of rows) row.classList.remove('current-match');
      status.textContent = input.value.trim() ? 'Nenhuma linha correspondente.' : 'Busca limpa.';
      return;
    }
    status.textContent = 'Linha ' + matches[current] + ' · ' + (current + 1) + ' de ' + matches.length;
  }

  function move(delta) {
    if (!matches.length) return;
    current = (current + delta + matches.length) % matches.length;
    updateMatch();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    matches = matchingLines(lines, input.value);
    const matched = new Set(matches);
    rows.forEach((row, index) => row.classList.toggle('matched', matched.has(index + 1)));
    current = 0;
    updateMatch();
  });
  next.addEventListener('click', () => move(1));
  previous.addEventListener('click', () => move(-1));

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(source);
      status.textContent = 'Código copiado.';
    } catch {
      status.textContent = 'Não foi possível copiar. Use o link do arquivo original ou selecione o código.';
    }
  });

  load.hidden = false;
  async function loadSource() {
    load.disabled = true;
    status.textContent = 'Carregando código…';
    try {
      const response = await fetch('../' + project.original);
      if (!response.ok) throw new Error('Código indisponível');
      source = await response.text();
      lines = highlight(source);
      rows = renderLines(box.querySelector('code'), lines);
      box.hidden = false;
      form.hidden = false;
      copy.hidden = !navigator.clipboard?.writeText;
      load.hidden = true;
      status.textContent = lines.length + ' linhas exibidas.';
      return true;
    } catch {
      status.textContent = 'O código não está disponível agora. Tente novamente.';
      load.disabled = false;
      return false;
    }
  }

  function ensureSource() {
    if (lines) return Promise.resolve(true);
    loading ??= loadSource().finally(() => { loading = null; });
    return loading;
  }

  load.addEventListener('click', async () => {
    if (await ensureSource()) input.focus();
  });

  for (const control of document.querySelectorAll('[data-source-line]')) control.hidden = false;
  document.querySelector('#audit-title').closest('section').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-source-line]');
    if (!button) return;
    const line = Number(button.dataset.sourceLine);
    if (await ensureSource() && showLine(line)) {
      box.focus();
      status.textContent = 'Linha ' + line + ' selecionada pela inspeção.';
    } else {
      load.focus();
    }
  });
}
