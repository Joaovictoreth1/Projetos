import { PROJECTS, guidePath } from './projects.js';

export const OFFLINE_PREFIX = 'projetos-offline-';

export const OFFLINE_FILES = [
  './',
  'index.html',
  'comparar.html',
  'catalog/mark.svg',
  'catalog/scene.svg',
  'catalog/css/base.css',
  'catalog/css/home.css',
  'catalog/css/guide.css',
  'catalog/css/workbench.css',
  'catalog/css/compare.css',
  'catalog/js/home.js',
  'catalog/js/guide.js',
  'catalog/js/projects.js',
  'catalog/js/filters.js',
  'catalog/js/storage.js',
  'catalog/js/effects.js',
  'catalog/js/scene.js',
  'catalog/js/offline-client.js',
  'catalog/js/offline-files.js',
  'catalog/js/source.js',
  'catalog/js/source-view.js',
  'catalog/js/compare.js',
  'catalog/js/comparison.js',
  'catalog/js/quizzes.js',
  'catalog/js/quiz-view.js',
  ...PROJECTS.map(guidePath),
  ...PROJECTS.filter((project) => !project.external).map(({ original }) => original),
];

export function cachedResource(url, scope, files = OFFLINE_FILES) {
  const request = new URL(url);
  const base = new URL(scope);
  if (request.origin !== base.origin) return null;
  request.search = '';
  request.hash = '';
  return files.some((path) => new URL(path, base).href === request.href) ? request.href : null;
}
