import { OFFLINE_FILES, OFFLINE_PREFIX } from './offline-files.js';

const scope = new URL('../../', import.meta.url);
const cachePrefix = OFFLINE_PREFIX + scope.pathname + '-';

async function hasCompletePack() {
  const names = await caches.keys();
  for (const name of names.filter((entry) => entry.startsWith(cachePrefix))) {
    const cache = await caches.open(name);
    const responses = await Promise.all(OFFLINE_FILES.map((path) => cache.match(new URL(path, scope))));
    if (responses.every(Boolean)) return true;
  }
  return false;
}

function requestInstall(worker) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      reject(new Error('Tempo esgotado.'));
    }, 12000);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      channel.port1.close();
      if (data?.ready) resolve();
      else reject(new Error('Não foi possível guardar o acervo.'));
    };
    try {
      worker.postMessage({ action: 'save-pack' }, [channel.port2]);
    } catch (error) {
      clearTimeout(timer);
      channel.port1.close();
      reject(error);
    }
  });
}

export async function configureOffline() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return;
  const save = document.querySelector('#offline-save');
  const status = document.querySelector('#offline-status');
  save.hidden = false;
  try {
    if (await hasCompletePack()) status.textContent = 'Acervo local disponível offline neste navegador.';
  } catch {
    // Storage may be unavailable with browser privacy restrictions.
  }

  save.addEventListener('click', async () => {
    save.disabled = true;
    status.textContent = 'Guardando o acervo local…';
    let timer;
    try {
      await navigator.serviceWorker.register(new URL('offline.js', scope), { type: 'module' });
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => { timer = setTimeout(reject, 8000); }),
      ]);
      await requestInstall(registration.active);
      status.textContent = 'Acervo local disponível offline neste navegador.';
    } catch {
      status.textContent = 'Não foi possível guardar agora. Confira a conexão e tente novamente.';
    } finally {
      clearTimeout(timer);
      save.disabled = false;
    }
  });
}
