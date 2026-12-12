import { games } from '../games/index.js';
import { storage } from '../core/storage.js';

function card(game) {
  const { meta } = game;
  const best = storage.getHighScore(meta.id);
  const glyphClass = meta.glyphWord ? 'card-glyph card-glyph--word' : 'card-glyph';
  const bestText = best ? `Rekor <strong>${best}</strong>` : 'Belum dimainkan';

  return `
    <article class="card">
      <div class="card-head">
        <span class="${glyphClass}" aria-hidden="true">${meta.glyph}</span>
        <div>
          <h2 class="card-title">${meta.title}</h2>
          <p class="card-tag">${meta.tag}</p>
        </div>
      </div>
      <p class="card-desc">${meta.desc}</p>
      <div class="card-foot">
        <span class="card-best">${bestText}</span>
        <a class="btn btn--primary" href="#/play/${meta.id}" aria-label="Main ${meta.title}">Main</a>
      </div>
    </article>
  `;
}

export function renderMenu(root) {
  root.innerHTML = `
    <section class="view view--menu">
      <div class="hero">
        <p class="eyebrow">Enam permainan, satu tempat</p>
        <h1 class="hero-title">Istirahat sebentar,<br />main <em>game</em> klasik.</h1>
        <p class="hero-sub">
          Semua berjalan lokal di browser. Skor tertinggi tersimpan otomatis, dan setiap
          permainan bisa dimainkan dengan keyboard maupun sentuhan.
        </p>
      </div>

      <div class="game-grid">
        ${games.map(card).join('')}
      </div>
    </section>
  `;

  return () => {};
}
