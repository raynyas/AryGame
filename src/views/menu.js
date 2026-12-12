import { games } from '../games/index.js';
import { storage } from '../core/storage.js';

function card(game, index) {
  const { meta } = game;
  const best = storage.getHighScore(meta.id);
  const glyphClass = meta.glyphWord ? 'card-glyph card-glyph--word' : 'card-glyph';
  const num = String(index + 1).padStart(2, '0');
  const bestText = best ? `Rekor <strong>${best}</strong>` : 'Belum dimainkan';

  return `
    <article class="card">
      <div class="card-top">
        <span class="card-index" aria-hidden="true">${num}</span>
        <span class="card-tag">${meta.tag}</span>
      </div>
      <div class="card-head">
        <span class="${glyphClass}" aria-hidden="true">${meta.glyph}</span>
        <h2 class="card-title">${meta.title}</h2>
      </div>
      <p class="card-desc">${meta.desc}</p>
      <div class="card-foot">
        <span class="card-best">${bestText}</span>
        <a class="btn btn--primary btn--sm" href="#/play/${meta.id}" aria-label="Main ${meta.title}">Main</a>
      </div>
    </article>
  `;
}

export function renderMenu(root) {
  root.innerHTML = `
    <section class="view view--menu">
      <div class="hero">
        <p class="eyebrow">Koleksi Lokal · 6 Permainan</p>
        <h1 class="hero-title">Permainan klasik,<br />tanpa gangguan.</h1>
        <p class="hero-sub">
          Berjalan langsung di browser. Mendukung keyboard dan layar sentuh dengan penyimpanan skor otomatis.
        </p>
      </div>

      <div class="game-grid">
        ${games.map(card).join('')}
      </div>
    </section>
  `;

  return () => {};
}
