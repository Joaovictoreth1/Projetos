import { PROJECTS } from './projects.js';

const key = 'projetos-catalog-v1';

function sanitize(value, projects) {
  const records = projects.map(({ id, checks }) => [id, new Set(checks.map((check) => check.id))]);
  const ids = new Set(records.map(([id]) => id));
  const saved = Array.isArray(value?.saved) ? value.saved : [];
  const completed = value?.completed ?? {};
  return {
    saved: [...new Set(saved.filter((id) => ids.has(id)))],
    completed: Object.fromEntries(records.flatMap(([id, steps]) => {
      const values = completed[id];
      const valid = Array.isArray(values) ? [...new Set(values.filter((step) => steps.has(step)))] : [];
      return valid.length ? [[id, valid]] : [];
    })),
  };
}

export function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function createNotebook(storage, projects = PROJECTS) {
  function read(fallback) {
    try {
      const text = storage?.getItem(key);
      if (text !== undefined) return sanitize(JSON.parse(text), projects);
    } catch {
      // Entries remain usable in memory if storage is blocked.
    }
    return fallback;
  }

  let cache = read(sanitize(null, projects));
  let available = Boolean(storage);

  function get() {
    if (available) cache = read(cache);
    return cache;
  }

  function write(value) {
    cache = sanitize(value, projects);
    if (available) {
      try {
        storage.setItem(key, JSON.stringify(cache));
      } catch {
        available = false;
      }
    }
    return available;
  }

  return {
    storageKey: key,
    saved: () => new Set(get().saved),
    checked: (id) => new Set(get().completed[id] ?? []),
    setSaved(id, on) {
      const state = get();
      const saved = state.saved.filter((item) => item !== id);
      return write({ ...state, saved: on ? [...saved, id] : saved });
    },
    setChecked(id, step, on) {
      const state = get();
      const remaining = (state.completed[id] ?? []).filter((item) => item !== step);
      return write({
        ...state,
        completed: { ...state.completed, [id]: on ? [...remaining, step] : remaining },
      });
    },
    clearChecked(id) {
      const state = get();
      const completed = { ...state.completed };
      delete completed[id];
      return write({ ...state, completed });
    },
  };
}
