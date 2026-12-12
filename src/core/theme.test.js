import { afterEach, describe, expect, it } from 'vitest';
import {
  DARK,
  LIGHT,
  applyTheme,
  getTheme,
  nextTheme,
  normalizeTheme,
  onThemeChange,
  resolveTheme,
  toggleTheme,
} from './theme.js';

const originalDocument = globalThis.document;
const originalGetComputedStyle = globalThis.getComputedStyle;

function installDom() {
  const meta = {
    content: '',
    setAttribute(name, value) {
      this[name] = value;
    },
  };
  const documentElement = { dataset: {} };

  globalThis.document = {
    documentElement,
    querySelector: (selector) => (selector === 'meta[name="theme-color"]' ? meta : null),
  };
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });

  return { documentElement, meta };
}

afterEach(() => {
  globalThis.document = originalDocument;
  globalThis.getComputedStyle = originalGetComputedStyle;
});

describe('theme helpers', () => {
  it('accepts only light and dark', () => {
    expect(normalizeTheme('light')).toBe(LIGHT);
    expect(normalizeTheme('dark')).toBe(DARK);
    expect(normalizeTheme('system')).toBe(null);
    expect(normalizeTheme(undefined)).toBe(null);
    expect(normalizeTheme(1)).toBe(null);
  });

  it('prefers an explicit saved choice over the system preference', () => {
    expect(resolveTheme(DARK, false)).toBe(DARK);
    expect(resolveTheme(LIGHT, true)).toBe(LIGHT);
  });

  it('follows the system preference when nothing is saved', () => {
    expect(resolveTheme(null, true)).toBe(DARK);
    expect(resolveTheme(null, false)).toBe(LIGHT);
    expect(resolveTheme('system', true)).toBe(DARK);
  });

  it('toggles between the two themes', () => {
    expect(nextTheme(LIGHT)).toBe(DARK);
    expect(nextTheme(DARK)).toBe(LIGHT);
    expect(nextTheme(null)).toBe(DARK);
  });

  it('applies the theme to the document, meta tag and subscribers', () => {
    const { documentElement, meta } = installDom();
    const seen = [];
    const unsubscribe = onThemeChange((theme) => seen.push(theme));

    expect(applyTheme(DARK)).toBe(DARK);
    expect(documentElement.dataset.theme).toBe(DARK);
    expect(meta.content).toBe('#0a0a0b');
    expect(seen).toEqual([DARK]);

    expect(getTheme()).toBe(DARK);
    expect(toggleTheme()).toBe(LIGHT);
    expect(meta.content).toBe('#fafafa');
    expect(seen).toEqual([DARK, LIGHT]);

    unsubscribe();
    applyTheme(DARK);
    expect(seen).toEqual([DARK, LIGHT]);
  });
});
