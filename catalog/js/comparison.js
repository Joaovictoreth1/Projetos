import { CATEGORIES, PROJECTS, TOPICS, guidePath, projectById } from './projects.js';

export function comparisonValues(params) {
  return [params.get('left'), params.get('right')].map((id) => projectById(id)?.id ?? '');
}

export function comparisonQuery(left, right) {
  const params = new URLSearchParams();
  if (projectById(left)) params.set('left', left);
  if (projectById(right)) params.set('right', right);
  return params.toString();
}

function node(tag, value) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  return element;
}

function link(text, url) {
  const anchor = node('a', text);
  anchor.href = url;
  return anchor;
}

function card(project) {
  const article = node('article');
  article.className = 'compare-card';
  article.append(node('p', CATEGORIES[project.category]));
  article.append(node('h2', project.name), node('p', project.summary));
  const topics = node('ul');
  topics.className = 'tags';
  topics.setAttribute('aria-label', 'Conceitos');
  for (const topic of project.topics) topics.append(node('li', TOPICS[topic]));
  article.append(topics, node('p', project.limitation));
  article.append(link('Guia: ' + project.name, guidePath(project)));
  article.append(link('Original: ' + project.name, project.original));
  if (project.external) {
    article.append(node('p', 'A página externa ao pacote abre pelo link original.'));
    return article;
  }
  const button = node('button', 'Carregar prévia: ' + project.name);
  button.className = 'button button-outline';
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  let frame;
  const host = project.id === 'relogio-digital' ? node('div') : article;
  if (host !== article) host.className = 'clock-frame';
  button.addEventListener('click', () => {
    if (frame) {
      frame.remove();
      frame = null;
      if (host !== article) host.remove();
    } else {
      frame = node('iframe');
      frame.title = 'Comparação: ' + project.name;
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.referrerPolicy = 'no-referrer';
      frame.src = project.original;
      host.append(frame);
      if (host !== article) article.append(host);
    }
    button.setAttribute('aria-expanded', String(Boolean(frame)));
    button.textContent = (frame ? 'Fechar prévia: ' : 'Carregar prévia: ') + project.name;
  });
  article.append(button);
  return article;
}

const previous = new Set(PROJECTS.map(({ id }) => id));

export function mountComparison() {
  const form = document.querySelector('#comparison-form');
  if (!form) return;
  const grid = document.querySelector('#comparison-grid');
  const status = document.querySelector('#comparison-status');
  const fields = ['left', 'right'].map((name) => form.elements.namedItem(name));

  function render([left, right]) {
    fields[0].value = left;
    fields[1].value = right;
    if (!previous.has(left) || !previous.has(right) || left === right) {
      status.textContent = left && left === right
        ? 'Escolha dois projetos diferentes.'
        : 'Selecione dois projetos para comparar.';
      grid.replaceChildren();
      return;
    }
    const first = projectById(left);
    const second = projectById(right);
    grid.replaceChildren(card(first), card(second));
    const shared = first.topics.filter((topic) => second.topics.includes(topic));
    status.textContent = shared.length
      ? 'Conceitos em comum: ' + shared.map((topic) => TOPICS[topic]).join(', ') + '.'
      : 'Não há conceitos em comum na classificação do acervo.';
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const url = new URL(location.href);
    url.search = comparisonQuery(...fields.map((field) => field.value));
    if (url.href !== location.href) history.pushState(null, '', url);
    render(comparisonValues(url.searchParams));
  });
  const swap = document.querySelector('#comparison-swap');
  swap.addEventListener('click', () => {
    [fields[0].value, fields[1].value] = [fields[1].value, fields[0].value];
    form.requestSubmit();
  });
  window.addEventListener('popstate', () => render(comparisonValues(new URLSearchParams(location.search))));
  form.hidden = false;
  render(comparisonValues(new URLSearchParams(location.search)));
}
