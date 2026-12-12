import { createInput } from '../core/input.js';
import { createHud } from '../core/hud.js';
import { createOverlay } from '../core/overlay.js';
import { storage } from '../core/storage.js';
import { audio } from '../core/audio.js';
import { navigate } from '../core/router.js';
import { getGame } from '../games/index.js';

export function renderPlay(root, gameId) {
  const module = getGame(gameId);
  if (!module) {
    navigate('/');
    return () => {};
  }

  const { meta } = module;
  document.body.classList.add('mode-play');

  let bestScore = storage.getHighScore(meta.id);
  let currentScore = 0;
  let newRecord = false;
  let recordChime = false;
  let started = false;
  let paused = false;
  let finished = false;

  const touchButtons = (meta.touch || [])
    .map(
      (entry) =>
        `<button class="touch-btn" type="button" data-action="${entry.action}" aria-label="${
          entry.aria || entry.label
        }">${entry.label}</button>`,
    )
    .join('');

  root.innerHTML = `
    <section class="view view--play">
      <div class="play-bar">
        <div class="play-heading">
          <span class="play-kicker">${meta.tag}</span>
          <h1 class="play-title">${meta.title}</h1>
        </div>
        <div class="play-actions">
          <button class="btn btn--ghost btn--icon" type="button" data-pause
            title="Jeda (Esc)" aria-label="Jeda permainan">❚❚</button>
          <a class="btn btn--quiet" href="#/">← Menu</a>
        </div>
      </div>

      <div class="play-layout">
        <div class="arena">
          <div class="hud" data-hud></div>
          <div class="stage" data-stage></div>
          <div class="touchpad" data-touchpad>${touchButtons}</div>
        </div>

        <aside class="play-aside">
          <div class="aside-card">
            <h2 class="aside-title">Cara main</h2>
            <p class="aside-text">${meta.desc}</p>
          </div>
          <div class="aside-card">
            <h2 class="aside-title">Kontrol</h2>
            <p class="aside-text">${meta.controls}</p>
            <ul class="kbd-list" style="margin-top: 12px">
              <li><span>Jeda / lanjutkan</span><span class="kbd">Esc</span></li>
              <li><span>Kembali ke menu</span><span class="kbd">Menu</span></li>
            </ul>
          </div>
          <div class="aside-card">
            <h2 class="aside-title">Rekor</h2>
            <p class="aside-text">
              Skor tertinggi disimpan otomatis di browser ini. Rekor saat ini:
              <strong data-aside-best>${bestScore || '—'}</strong>
            </p>
          </div>
        </aside>
      </div>
    </section>
  `;

  const arena = root.querySelector('.arena');
  const stage = root.querySelector('[data-stage]');
  const pad = root.querySelector('[data-touchpad]');
  const pauseButton = root.querySelector('[data-pause]');
  const asideBest = root.querySelector('[data-aside-best]');

  if (!touchButtons) pad.remove();

  const hud = createHud(root.querySelector('[data-hud]'), {
    statLabel: meta.statLabel,
    statInitial: meta.statInitial,
  });
  hud.setBest(bestScore);

  const overlay = createOverlay(arena);
  const input = createInput({
    stage,
    pad: pad.isConnected ? pad : null,
    blocked: () => overlay.isOpen() || finished,
  });

  let game = null;

  function syncAsideBest() {
    asideBest.textContent = String(bestScore || '—');
  }

  function reportScore(score) {
    const value = Math.max(0, Math.floor(Number(score) || 0));
    currentScore = Math.max(currentScore, value);
    hud.setScore(value);

    if (value > bestScore) {
      bestScore = value;
      newRecord = true;
      hud.setBest(bestScore);
      storage.setHighScore(meta.id, bestScore);
      syncAsideBest();

      if (!recordChime) {
        recordChime = true;
        audio.play('ui-record');
      }
    }
  }

  function startGame() {
    started = true;
    paused = false;
    finished = false;
    newRecord = false;
    recordChime = false;
    currentScore = 0;
    overlay.hide();
    game.start();
  }

  function restartGame() {
    paused = false;
    finished = false;
    newRecord = false;
    recordChime = false;
    currentScore = 0;
    overlay.hide();
    game.restart();
  }

  function showStart() {
    overlay.show({
      eyebrow: meta.tag,
      title: meta.title,
      message: meta.desc,
      hint: `${meta.controls}. Tekan Esc kapan saja untuk jeda.`,
      stats: [{ label: 'Rekor', value: bestScore || '—' }],
      actions: [
        { label: 'Mulai', kind: 'primary', onClick: startGame },
        { label: 'Kembali ke menu', onClick: () => navigate('/') },
      ],
    });
  }

  function finish(payload = {}) {
    if (finished) return;
    finished = true;
    paused = false;
    game.pause();

    overlay.show({
      eyebrow: payload.win ? 'Selesai' : 'Permainan berakhir',
      title: payload.win ? 'Kamu berhasil' : 'Coba lagi',
      message: payload.message || '',
      record: newRecord && currentScore > 0,
      stats: [
        { label: 'Skor', value: currentScore },
        { label: 'Terbaik', value: bestScore || currentScore },
        ...(payload.stats || []),
      ],
      actions: [
        { label: 'Main lagi', kind: 'primary', onClick: restartGame },
        { label: 'Kembali ke menu', onClick: () => navigate('/') },
      ],
    });
  }

  function togglePause() {
    if (!started || finished) return;

    if (paused) {
      paused = false;
      overlay.hide();
      audio.play('ui-resume');
      game.resume();
      return;
    }

    if (overlay.isOpen()) return;

    paused = true;
    game.pause();
    audio.play('ui-pause');
    overlay.show({
      eyebrow: 'Jeda',
      title: 'Permainan dijeda',
      message: 'Skor sementara tetap aman. Lanjutkan saat sudah siap.',
      stats: [
        { label: 'Skor', value: currentScore },
        { label: 'Terbaik', value: bestScore || '—' },
      ],
      actions: [
        {
          label: 'Lanjutkan',
          kind: 'primary',
          onClick: () => {
            paused = false;
            overlay.hide();
            audio.play('ui-resume');
            game.resume();
          },
        },
        { label: 'Ulangi', onClick: restartGame },
        { label: 'Kembali ke menu', onClick: () => navigate('/') },
      ],
    });
  }

  const ctx = {
    stage,
    hud,
    overlay,
    input,
    audio,
    storage,
    reportScore,
    end: finish,
    layout: () => {},
  };

  /**
   * Fits the game into the available stage box. Canvas games keep their
   * aspect ratio, DOM boards get an explicit square size. This is what makes
   * the locked play screen usable from 360px phones up to wide desktops.
   */
  function layout() {
    if (!stage.isConnected) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const canvas = stage.querySelector('canvas');
    if (canvas) {
      const ratio = canvas.width / canvas.height || 1;
      const cap = parseFloat(canvas.style.maxWidth) || rect.width;
      let width = Math.min(rect.width, cap);
      let height = width / ratio;
      if (height > rect.height) {
        height = rect.height;
        width = height * ratio;
      }
      canvas.style.width = `${Math.floor(width)}px`;
      canvas.style.height = `${Math.floor(height)}px`;
      return;
    }

    const board2048 = stage.querySelector('.p2048-wrap');
    if (board2048) {
      const size = Math.floor(Math.min(420, rect.width, rect.height));
      board2048.style.width = `${size}px`;
      return;
    }

    const memory = stage.querySelector('.memory-wrap');
    if (!memory) return;
    const board = memory.querySelector('.memory-board');
    if (!board) return;

    const columns = 4;
    const rows = Math.max(1, Math.ceil(board.children.length / columns));
    const gap = parseFloat(getComputedStyle(board).columnGap) || 8;
    const status = memory.querySelector('.memory-status');
    const statusHeight = status ? status.offsetHeight + 10 : 0;
    const availableWidth = Math.min(rect.width, 440);
    const availableHeight = rect.height - statusHeight;
    const cardWidth = (availableWidth - gap * (columns - 1)) / columns;
    const cardHeight = (availableHeight - gap * (rows - 1)) / rows;
    const size = Math.max(30, Math.floor(Math.min(cardWidth, cardHeight)));
    memory.style.setProperty('--card-size', `${size}px`);
  }

  ctx.layout = layout;

  game = module.createGame(ctx);
  game.mount();

  const resizeObserver = new ResizeObserver(() => layout());
  resizeObserver.observe(stage);
  window.addEventListener('resize', layout);
  requestAnimationFrame(layout);

  pauseButton.addEventListener('click', togglePause);
  const unbindPause = input.on('pause', togglePause);

  function onVisibilityChange() {
    if (document.hidden && started && !finished && !paused && !overlay.isOpen()) {
      togglePause();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  showStart();
  syncAsideBest();

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    pauseButton.removeEventListener('click', togglePause);
    unbindPause();
    resizeObserver.disconnect();
    window.removeEventListener('resize', layout);
    document.body.classList.remove('mode-play');
    game.destroy();
    input.destroy();
    overlay.destroy();
  };
}
