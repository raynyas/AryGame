import { describe, expect, it } from 'vitest';
import { createStorage } from './storage.js';

function fakeBackend() {
  const map = new Map();
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe('storage wrapper', () => {
  it('stores and reads a high score', () => {
    const storage = createStorage(fakeBackend());
    expect(storage.getHighScore('snake')).toBe(0);

    expect(storage.setHighScore('snake', 120, { level: 3 })).toBe(true);
    expect(storage.getHighScore('snake')).toBe(120);
  });

  it('never lowers an existing record', () => {
    const storage = createStorage(fakeBackend());
    storage.setHighScore('tetris', 500);

    expect(storage.setHighScore('tetris', 400)).toBe(false);
    expect(storage.getHighScore('tetris')).toBe(500);
  });

  it('keeps scores isolated per game', () => {
    const storage = createStorage(fakeBackend());
    storage.setHighScore('snake', 90);
    storage.setHighScore('tetris', 220);

    expect(storage.getHighScore('snake')).toBe(90);
    expect(storage.getHighScore('tetris')).toBe(220);
    expect(storage.getHighScore('memory')).toBe(0);
  });

  it('persists settings such as mute', () => {
    const backend = fakeBackend();
    const storage = createStorage(backend);
    expect(storage.getSettings().muted).toBe(false);

    storage.setSetting('muted', true);
    expect(storage.getSettings().muted).toBe(true);

    // A new instance over the same backend sees the saved value.
    expect(createStorage(backend).getSettings().muted).toBe(true);
  });

  it('falls back to defaults for corrupt or unversioned data', () => {
    const backend = fakeBackend();
    backend.setItem('arygame:highscore:snake', '{not json');
    backend.setItem('arygame:settings', JSON.stringify({ muted: true }));

    const storage = createStorage(backend);
    expect(storage.getHighScore('snake')).toBe(0);
    expect(storage.getSettings().muted).toBe(false);
  });
});
