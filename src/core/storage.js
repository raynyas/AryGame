const NAMESPACE = 'arygame';
const SCHEMA = 1;

const memoryBackend = (() => {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
})();

function detectBackend() {
  if (typeof window === 'undefined') return memoryBackend;
  try {
    const probe = `${NAMESPACE}:probe`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memoryBackend;
  }
}

/**
 * Small versioned wrapper around localStorage. Falls back to an in-memory
 * backend when storage is unavailable (private mode, disabled cookies).
 */
export function createStorage(backend = detectBackend()) {
  const read = (key, fallback) => {
    try {
      const raw = backend.getItem(`${NAMESPACE}:${key}`);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.schema !== SCHEMA) {
        return fallback;
      }
      return parsed.data;
    } catch {
      return fallback;
    }
  };

  const write = (key, data) => {
    try {
      backend.setItem(`${NAMESPACE}:${key}`, JSON.stringify({ schema: SCHEMA, data }));
      return true;
    } catch {
      return false;
    }
  };

  const storage = {
    read,
    write,

    getHighScore(gameId) {
      const record = read(`highscore:${gameId}`, null);
      const score = Number(record?.score);
      return Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
    },

    setHighScore(gameId, score, meta = {}) {
      if (!Number.isFinite(score) || score <= storage.getHighScore(gameId)) {
        return false;
      }
      write(`highscore:${gameId}`, {
        score: Math.floor(score),
        ...meta,
        date: new Date().toISOString(),
      });
      return true;
    },

    getSettings() {
      const saved = read('settings', {});
      return { muted: false, ...(saved && typeof saved === 'object' ? saved : {}) };
    },

    setSetting(key, value) {
      const settings = { ...storage.getSettings(), [key]: value };
      write('settings', settings);
      return settings;
    },
  };

  return storage;
}

export const storage = createStorage();
