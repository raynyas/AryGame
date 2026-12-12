import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/ui.css';
import './styles/memory.css';

import { audio } from './core/audio.js';
import { startRouter } from './core/router.js';
import { DARK, getTheme, initTheme, onThemeChange, toggleTheme } from './core/theme.js';
import { renderMenu } from './views/menu.js';
import { renderPlay } from './views/play.js';

initTheme();

const view = document.querySelector('#view');
const muteButton = document.querySelector('[data-mute]');
const muteLabel = document.querySelector('[data-mute-label]');
const themeButton = document.querySelector('[data-theme-toggle]');

function syncMuteButton() {
  const muted = audio.isMuted();
  muteButton.setAttribute('aria-pressed', String(muted));
  muteButton.setAttribute('aria-label', muted ? 'Nyalakan suara' : 'Matikan suara');
  muteLabel.textContent = muted ? 'Bisu' : 'Suara';
}

function syncThemeButton() {
  const dark = getTheme() === DARK;
  const label = dark ? 'Aktifkan tema terang' : 'Aktifkan tema gelap';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
}

muteButton.addEventListener('click', () => {
  if (audio.isMuted()) {
    audio.setMuted(false);
    audio.play('ui-toggle-on');
  } else {
    audio.play('ui-toggle-off');
    audio.setMuted(true);
  }
});

themeButton.addEventListener('click', () => toggleTheme());

const CLICKABLE = 'a, button, [role="button"]';
const HOVERABLE = `${CLICKABLE}, .card`;

/** Ignore game surfaces: those play their own, more specific sounds. */
function uiTarget(event, selector) {
  const node = event.target instanceof Element ? event.target : null;
  const target = node?.closest(selector) || null;
  if (!target || target.disabled) return null;
  if (target.closest('[data-touchpad], [data-stage]')) return null;
  return target;
}

document.addEventListener('click', (event) => {
  const target = uiTarget(event, CLICKABLE);
  if (!target) return;
  // The mute button has its own on/off cue.
  if (target.hasAttribute('data-mute')) return;

  const isPrimary = target.classList.contains('btn--primary');
  const isBack = target.classList.contains('brand') || target.getAttribute('href') === '#/';
  audio.play(isPrimary ? 'ui-confirm' : isBack ? 'ui-back' : 'ui-click');
});

let lastHover = null;
let lastHoverAt = 0;

document.addEventListener('pointerover', (event) => {
  if (event.pointerType && event.pointerType !== 'mouse') return;
  if (!audio.isUnlocked()) return;
  const target = uiTarget(event, HOVERABLE);
  if (!target || target === lastHover) return;

  lastHover = target;
  const now = performance.now();
  if (now - lastHoverAt < 70) return;
  lastHoverAt = now;
  audio.play('ui-hover');
});

document.addEventListener('pointerout', (event) => {
  const target = uiTarget(event, HOVERABLE);
  if (!target || target !== lastHover) return;
  const next = event.relatedTarget instanceof Node ? event.relatedTarget : null;
  if (next && target.contains(next)) return;
  lastHover = null;
});

audio.onChange(syncMuteButton);
onThemeChange(syncThemeButton);
syncMuteButton();
syncThemeButton();

// Browsers only allow audio after a real user gesture.
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

let teardown = null;

function render(path) {
  if (typeof teardown === 'function') teardown();
  teardown = null;

  const match = path.match(/^\/play\/([a-z0-9-]+)$/i);
  teardown = match ? renderPlay(view, match[1]) : renderMenu(view);

  window.scrollTo(0, 0);
}

startRouter(render);
