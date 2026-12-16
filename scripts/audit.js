import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sourceParts } from '../catalog/js/source.js';

const attrPattern = /([^\s="'<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;

function attributes(raw) {
  return Object.fromEntries([...raw.matchAll(attrPattern)].map(([, name, double, single, bare]) =>
    [name.toLowerCase(), double ?? single ?? bare ?? '']));
}

function tagsIn(part) {
  const tags = /<!--[\s\S]*?(?:-->|$)|<([a-z][\w:-]*)((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi;
  return [...part.text.matchAll(tags)].filter((match) => match[1]).map((match) => ({
    name: match[1].toLowerCase(),
    attributes: attributes(match[2]),
    offset: part.start + match.index,
  }));
}

const testRule = (id, label, predicate, evidence) => ({ id, label, predicate, evidence });
const rules = [
  testRule(
    'image-alt',
    'Imagem sem atributo alt',
    ({ name, attributes: attrs }) => name === 'img' && !Object.hasOwn(attrs, 'alt'),
    'Informe um texto alternativo quando a imagem transmite informação; use alt vazio só para decoração.',
  ),
  testRule(
    'frame-title',
    'Iframe sem título',
    ({ name, attributes: attrs }) => name === 'iframe' && !attrs.title?.trim(),
    'Dê ao quadro um título que diga o que ele incorpora.',
  ),
  testRule(
    'inline-handler',
    'Evento escrito no HTML',
    ({ attributes: attrs }) => Object.keys(attrs).some((key) => /^on[a-z]/.test(key)),
    'A ligação com o evento fica no documento. Considere separar a marcação do comportamento.',
  ),
  testRule(
    'interactive-generic',
    'Elemento genérico com clique inline',
    ({ name, attributes: attrs }) => ['div', 'span', 'li'].includes(name) && Object.hasOwn(attrs, 'onclick'),
    'Verifique sem mouse e prefira um controle nativo quando a ação for um botão.',
  ),
  testRule(
    'external',
    'Referência HTTP externa',
    ({ attributes: attrs }) => ['src', 'href', 'action'].some((key) => /^(?:https?:)?\/\//i.test(attrs[key] ?? '')),
    'Uma referência externa pode exigir rede. Confira separadamente se é um destino ou um recurso carregado.',
  ),
];

function sourceLine(source, offset) {
  return source.slice(0, offset).split(/\r\n|\n|\r/).length;
}

function entry(id, label, lines, evidence) {
  return { id, label, lines: [...new Set(lines)].sort((a, b) => a - b), evidence };
}

function labelsFor(tags) {
  return new Set(tags.filter(({ name, attributes }) => name === 'label' && attributes.for)
    .map(({ attributes }) => attributes.for));
}

function unverifiedControls(tags) {
  const labels = labelsFor(tags);
  const actionable = new Set(['button', 'submit', 'reset', 'hidden', 'image']);
  return tags.filter(({ name, attributes: attrs }) =>
    ['input', 'select', 'textarea'].includes(name) && !actionable.has(attrs.type)
    && !attrs['aria-label']?.trim() && !attrs['aria-labelledby']?.trim() && !labels.has(attrs.id));
}

export function inspect(source) {
  const parts = sourceParts(source);
  const tags = parts.filter(({ language }) => language === 'html').flatMap(tagsIn);
  const findings = [];
  for (const { id, label, predicate, evidence } of rules) {
    const matches = tags.filter(predicate);
    if (matches.length) findings.push(entry(id, label, matches.map(({ offset }) => sourceLine(source, offset)), evidence));
  }
  const controls = unverifiedControls(tags);
  if (controls.length) findings.push(entry(
    'explicit-label', 'Controle sem rótulo explícito encontrado',
    controls.map(({ offset }) => sourceLine(source, offset)),
    'A heurística procura label com for e nomes ARIA; confirme se há um label implícito envolvendo o campo.',
  ));
  for (const [id, label, pattern, explanation] of [
    ['math-random', 'Math.random no script', /\bMath\.random\s*\(/g, 'Serve para exemplos de aleatoriedade, não para credenciais reais.'],
    ['timer', 'Intervalo periódico', /\bsetInterval\s*\(/g, 'O navegador pode atrasar atualizações em segundo plano.'],
    ['dom-html', 'Atribuição a innerHTML', /\.innerHTML\s*=/g, 'Verifique de onde vem o texto atribuído. Texto constante não implica vulnerabilidade.'],
  ]) {
    const lines = parts.filter(({ language }) => language === 'js').flatMap(({ start, text }) =>
      [...text.matchAll(pattern)].map(({ index }) => sourceLine(source, start + index)));
    if (lines.length) findings.push(entry(id, label, lines, explanation));
  }
  const ids = new Map();
  for (const { attributes: attrs, offset } of tags) {
    if (!attrs.id) continue;
    if (!ids.has(attrs.id)) ids.set(attrs.id, []);
    ids.get(attrs.id).push(sourceLine(source, offset));
  }
  const duplicates = [...ids.values()].filter((lines) => lines.length > 1).flat();
  if (duplicates.length) findings.push(entry('duplicate-id', 'IDs repetidos', duplicates,
    'IDs identificam um elemento único. Duplicatas podem afetar seletores e referências ARIA.'));

  return {
    lines: source ? source.replace(/\r?\n$/, '').split(/\r\n|\r|\n/).length : 0,
    elements: tags.length,
    hasLanguage: tags.some(({ name, attributes }) => name === 'html' && attributes.lang?.trim()),
    hasViewport: tags.some(({ name, attributes }) => name === 'meta' && attributes.name?.toLowerCase() === 'viewport'),
    headings: tags.filter(({ name }) => /^h[1-6]$/.test(name)).map(({ name, offset }) => ({
      level: Number(name[1]), line: sourceLine(source, offset),
    })),
    findings,
  };
}

export function historyFor(root, path) {
  const output = execFileSync('git', [
    'log', '--follow', '-12', '--format=%H%x00%as%x00%s', '--', path,
  ], { cwd: fileURLToPath(root), encoding: 'utf8' });
  return output.trim().split('\n').filter(Boolean).map((line) => {
    const [hash, date, subject] = line.split('\0');
    return { hash, date, subject };
  });
}
