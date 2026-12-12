/**
 * Three-slot HUD: score, personal best and one game-specific stat.
 */
export function createHud(container, { statLabel = 'Level', statInitial = '1' } = {}) {
  container.innerHTML = `
    <div class="hud-stat">
      <span class="hud-label">Skor</span>
      <span class="hud-value" data-hud="score" aria-live="polite" aria-atomic="true">0</span>
    </div>
    <div class="hud-stat">
      <span class="hud-label">Terbaik</span>
      <span class="hud-value hud-value--best" data-hud="best">0</span>
    </div>
    <div class="hud-stat">
      <span class="hud-label" data-hud="stat-label"></span>
      <span class="hud-value" data-hud="stat"></span>
    </div>
  `;

  const scoreEl = container.querySelector('[data-hud="score"]');
  const bestEl = container.querySelector('[data-hud="best"]');
  const statEl = container.querySelector('[data-hud="stat"]');
  const statLabelEl = container.querySelector('[data-hud="stat-label"]');

  statLabelEl.textContent = statLabel;
  statEl.textContent = statInitial;

  return {
    setScore(value) {
      scoreEl.textContent = String(value);
    },

    setBest(value) {
      bestEl.textContent = String(value);
    },

    setStat(value) {
      statEl.textContent = String(value);
    },

    setStatLabel(label) {
      statLabelEl.textContent = label;
    },
  };
}
