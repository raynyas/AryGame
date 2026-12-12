/**
 * In-arena dialog used for start screens, pause and game over. Handles focus
 * trapping and restores focus to the previously active element on close.
 */
export function createOverlay(root) {
  const element = document.createElement('div');
  element.className = 'overlay';
  element.hidden = true;
  element.innerHTML = `
    <div class="overlay-card" role="dialog" aria-modal="true" aria-labelledby="overlay-title" tabindex="-1">
      <p class="overlay-eyebrow" data-overlay="eyebrow"></p>
      <h2 class="overlay-title" id="overlay-title" data-overlay="title"></h2>
      <p class="overlay-msg" data-overlay="message"></p>
      <p class="record-badge" data-overlay="record" hidden>★ Rekor baru</p>
      <p class="overlay-hint" data-overlay="hint"></p>
      <div class="overlay-stats" data-overlay="stats"></div>
      <div class="overlay-actions" data-overlay="actions"></div>
    </div>
  `;
  root.appendChild(element);

  const card = element.querySelector('.overlay-card');
  const eyebrowEl = element.querySelector('[data-overlay="eyebrow"]');
  const titleEl = element.querySelector('[data-overlay="title"]');
  const messageEl = element.querySelector('[data-overlay="message"]');
  const recordEl = element.querySelector('[data-overlay="record"]');
  const hintEl = element.querySelector('[data-overlay="hint"]');
  const statsEl = element.querySelector('[data-overlay="stats"]');
  const actionsEl = element.querySelector('[data-overlay="actions"]');

  let previousFocus = null;
  let open = false;

  function onKeyDown(event) {
    if (!open || event.key !== 'Tab') return;

    const focusable = [...card.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])')]
      .filter((node) => !node.disabled && node.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  element.addEventListener('keydown', onKeyDown);

  function show({
    eyebrow = '',
    title,
    message = '',
    hint = '',
    stats = [],
    actions = [],
    record = false,
  }) {
    eyebrowEl.textContent = eyebrow;
    titleEl.textContent = title;
    messageEl.textContent = message;
    hintEl.textContent = hint;
    recordEl.hidden = !record;

    statsEl.innerHTML = '';
    statsEl.classList.toggle('overlay-stats--single', stats.length === 1);
    for (const entry of stats) {
      const stat = document.createElement('div');
      stat.className = 'overlay-stat';
      const label = document.createElement('span');
      label.className = 'overlay-stat-label';
      label.textContent = entry.label;
      const value = document.createElement('span');
      value.className = 'overlay-stat-value';
      value.textContent = String(entry.value);
      stat.append(label, value);
      statsEl.appendChild(stat);
    }

    actionsEl.innerHTML = '';
    for (const action of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `btn btn--block ${action.kind === 'primary' ? 'btn--primary' : 'btn--ghost'}`;
      button.textContent = action.label;
      button.addEventListener('click', (event) => {
        event.preventDefault();
        action.onClick?.();
      });
      actionsEl.appendChild(button);
    }

    if (!open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    element.hidden = false;
    open = true;

    const primary = actionsEl.querySelector('.btn--primary') || actionsEl.querySelector('button');
    (primary || card).focus({ preventScroll: true });
  }

  function hide() {
    if (!open) return;
    element.hidden = true;
    open = false;
    if (previousFocus && document.contains(previousFocus)) {
      previousFocus.focus({ preventScroll: true });
    }
    previousFocus = null;
  }

  return {
    show,
    hide,
    isOpen: () => open,
    destroy() {
      element.removeEventListener('keydown', onKeyDown);
      element.remove();
      open = false;
    },
  };
}
