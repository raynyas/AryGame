import { syncPalette } from './palette.js';
import { storage } from './storage.js';

export const LIGHT = 'light';
export const DARK = 'dark';

const DARK_THEME_COLOR = '#0a0a0b';
const LIGHT_THEME_COLOR = '#fafafa';

const listeners = new Set();

/** Keeps only the two values the UI understands. */
export function normalizeTheme(value) {
  return value === DARK ? DARK : value === LIGHT ? LIGHT : null;
}

/**
 * An explicit saved choice always wins. Otherwise follow the operating system,
 * which keeps the first visit in step with the user's environment.
 */
export function resolveTheme(stored, systemPrefersDark) {
  const explicit = normalizeTheme(stored);
  if (explicit) return explicit;
  return systemPrefersDark ? DARK : LIGHT;
}

export function nextTheme(theme) {
  return normalizeTheme(theme) === DARK ? LIGHT : DARK;
}

function systemPrefersDark() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function getTheme() {
  if (typeof document === 'undefined') return LIGHT;
  const current = normalizeTheme(document.documentElement.dataset.theme);
  if (current) return current;
  return resolveTheme(storage.getSettings().theme, systemPrefersDark());
}

export function applyTheme(value, { persist = true, notify = true } = {}) {
  const theme = normalizeTheme(value) || resolveTheme(null, systemPrefersDark());

  if (persist) storage.setSetting('theme', theme);

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === DARK ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
    }

    syncPalette();
  }

  if (notify) {
    for (const listener of listeners) listener(theme);
  }

  return theme;
}

export function toggleTheme() {
  return applyTheme(nextTheme(getTheme()));
}

/** Subscribe to theme changes. Returns an unsubscribe function. */
export function onThemeChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Applies the stored or system theme at boot and follows the OS while the user
 * has not made an explicit choice yet.
 */
export function initTheme() {
  if (typeof document === 'undefined') return LIGHT;

  const stored = normalizeTheme(storage.getSettings().theme);
  const theme = resolveTheme(stored, systemPrefersDark());
  applyTheme(theme, { persist: false, notify: false });

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    query.addEventListener?.('change', (event) => {
      // A stored choice outranks the system preference from then on.
      if (normalizeTheme(storage.getSettings().theme)) return;
      applyTheme(event.matches ? DARK : LIGHT, { persist: false });
    });
  }

  return theme;
}
