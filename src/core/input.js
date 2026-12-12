const KEYMAP = {
  ArrowLeft: ['left'],
  a: ['left'],
  A: ['left'],
  ArrowRight: ['right'],
  d: ['right'],
  D: ['right'],
  ArrowUp: ['up', 'rotate'],
  w: ['up'],
  W: ['up'],
  ArrowDown: ['down'],
  s: ['down'],
  S: ['down'],
  ' ': ['action', 'drop'],
  x: ['rotate'],
  X: ['rotate'],
  z: ['rotateCCW'],
  Z: ['rotateCCW'],
  p: ['pause'],
  P: ['pause'],
  Escape: ['pause'],
};

const PREVENT_DEFAULT = new Set(['left', 'right', 'up', 'down', 'action', 'drop', 'rotate', 'rotateCCW']);

const SWIPE_THRESHOLD = 24;

/**
 * Normalises keyboard, on-screen buttons and swipes into a single set of
 * game actions. Games never touch raw DOM events.
 */
export function createInput({ stage, pad, blocked } = {}) {
  const listeners = new Map();
  const held = new Set();
  const moveListeners = new Set();
  const padPointers = new Map();
  const cleanups = [];

  function isBlocked() {
    return typeof blocked === 'function' ? Boolean(blocked()) : false;
  }

  function emit(action, payload = {}) {
    const set = listeners.get(action);
    if (!set) return;
    for (const fn of [...set]) fn(payload);
  }

  function on(action, callback) {
    if (!listeners.has(action)) listeners.set(action, new Set());
    listeners.get(action).add(callback);
    return () => listeners.get(action)?.delete(callback);
  }

  function isHeld(action) {
    return held.has(action);
  }

  /* ---------- Keyboard ---------- */

  function onKeyDown(event) {
    const actions = KEYMAP[event.key];
    if (!actions) return;

    // While a dialog is open only the pause key is allowed through, so typing
    // Space on a focused overlay button keeps its normal button behaviour.
    if (isBlocked() && !actions.includes('pause')) return;

    if (actions.some((action) => PREVENT_DEFAULT.has(action))) {
      event.preventDefault();
    }

    for (const action of actions) {
      if (held.has(action)) continue;
      held.add(action);
      emit(action, { source: 'keyboard' });
    }
  }

  function onKeyUp(event) {
    const actions = KEYMAP[event.key];
    if (!actions) return;
    for (const action of actions) held.delete(action);
  }

  function releaseAllKeys() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAllKeys);
  cleanups.push(() => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', releaseAllKeys);
  });

  /* ---------- On-screen pad ---------- */

  if (pad) {
    function padDown(event) {
      if (isBlocked()) return;
      const button = event.target.closest('[data-action]');
      if (!button || !pad.contains(button)) return;
      event.preventDefault();

      const action = button.dataset.action;
      button.classList.add('is-active');
      padPointers.set(event.pointerId, { action, button });

      if (!held.has(action)) {
        held.add(action);
        emit(action, { source: 'pad' });
      }
    }

    function padRelease(event) {
      const record = padPointers.get(event.pointerId);
      if (!record) return;
      padPointers.delete(event.pointerId);
      record.button.classList.remove('is-active');
      const stillHeld = [...padPointers.values()].some((entry) => entry.action === record.action);
      if (!stillHeld) held.delete(record.action);
    }

    pad.addEventListener('pointerdown', padDown);
    window.addEventListener('pointerup', padRelease);
    window.addEventListener('pointercancel', padRelease);
    cleanups.push(() => {
      pad.removeEventListener('pointerdown', padDown);
      window.removeEventListener('pointerup', padRelease);
      window.removeEventListener('pointercancel', padRelease);
    });
  }

  /* ---------- Swipe + pointer position ---------- */

  if (stage) {
    let gesture = null;

    function pointerDown(event) {
      if (isBlocked()) return;
      if (event.target.closest('.overlay')) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      gesture = { x: event.clientX, y: event.clientY, id: event.pointerId };
      emit('tap', { x: event.clientX, y: event.clientY });
    }

    function pointerUp(event) {
      if (!gesture || gesture.id !== event.pointerId) return;      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      gesture = null;

      if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        emit(dx > 0 ? 'right' : 'left', { source: 'swipe' });
      } else {
        emit(dy > 0 ? 'down' : 'up', { source: 'swipe' });
      }
    }

    function pointerMove(event) {
      if (!moveListeners.size || isBlocked()) return;
      const target = stage.querySelector('canvas') || stage;
      const rect = target.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      for (const fn of moveListeners) fn(ratio);
    }

    stage.addEventListener('pointerdown', pointerDown);
    stage.addEventListener('pointerup', pointerUp);
    stage.addEventListener('pointercancel', () => {
      gesture = null;
    });
    stage.addEventListener('pointermove', pointerMove);
    cleanups.push(() => {
      stage.removeEventListener('pointerdown', pointerDown);
      stage.removeEventListener('pointerup', pointerUp);
      stage.removeEventListener('pointercancel', pointerUp);
      stage.removeEventListener('pointermove', pointerMove);
    });
  }

  return {
    on,
    isHeld,

    /** Subscribe to horizontal pointer position (0..1) over the game canvas. */
    onPointerX(callback) {
      moveListeners.add(callback);
      return () => moveListeners.delete(callback);
    },

    destroy() {
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
      listeners.clear();
      moveListeners.clear();
      padPointers.clear();
      held.clear();
    },
  };
}
