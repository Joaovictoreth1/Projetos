import { CATEGORIES, TOPICS } from './projects.js';

const defaults = Object.freeze({ q: '', category: '', topic: '', sort: '', saved: false });
const alphabet = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

export function textKey(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function readFilters(values) {
  const category = values.get('category');
  const topic = values.get('topic');
  return {
    q: String(values.get('q') ?? '').trim().slice(0, 120),
    category: Object.hasOwn(CATEGORIES, category) ? category : '',
    topic: Object.hasOwn(TOPICS, topic) ? topic : '',
    sort: values.get('sort') === 'name' ? 'name' : '',
    saved: values.get('saved') === '1',
  };
}

export function filterQuery(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(defaults)) {
    if (filters[key] !== value && filters[key]) params.set(key, filters[key] === true ? '1' : filters[key]);
  }
  return params.toString();
}

export function searchIndex(projects) {
  return projects.map((project) => ({
    project,
    terms: textKey([
      project.name, project.summary, project.original, project.example, project.date,
      CATEGORIES[project.category], ...project.topics.map((topic) => TOPICS[topic]),
    ].join(' ')),
  }));
}

export function resultsFor(index, filters, saved) {
  const words = textKey(filters.q).split(/\s+/).filter(Boolean);
  const items = index.filter(({ project, terms }) =>
    (!filters.category || filters.category === project.category)
    && (!filters.topic || project.topics.includes(filters.topic))
    && (!filters.saved || saved.has(project.id))
    && words.every((word) => terms.includes(word)),
  ).map(({ project }) => project);

  if (filters.sort === 'name') items.sort((a, b) => alphabet.compare(a.name, b.name) || a.index.localeCompare(b.index));
  return items;
}
