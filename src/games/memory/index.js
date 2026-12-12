import { navigate } from '../../core/router.js';
import { LEVELS, MAX_LEVEL, computeScore, createState, flip, resetFlip } from './logic.js';

export const meta = {
  id: 'memory',
  title: 'Memory Match',
  tag: 'Puzzle',
  glyph: '◈',
  desc: 'Balik dua kartu dan temukan pasangan simbol yang sama dengan langkah sesedikit mungkin.',
  controls: 'Klik atau ketuk kartu · tiga ronde dengan papan makin besar',
  statLabel: 'Langkah',
  statInitial: '0',
  touch: [],
};

const MISMATCH_DELAY = 780;

export function createGame(ctx) {
  const { stage, hud, audio, end, reportScore, overlay } = ctx;

  let state = createState(0);
  let totalScore = 0;
  let locked = false;
  let elapsedMs = 0;
  let timerStart = 0;
  let timerId = null;
  let mismatchTimer = null;
  let levelCompleteTimer = null;
  let pendingFinish = false;

  const wrap = document.createElement('div');
  wrap.className = 'memory-wrap';
  wrap.innerHTML = `
    <div class="memory-status">
      <span data-memory="round"></span>
      <span data-memory="time">Waktu 0:00</span>
    </div>
    <div class="memory-board" data-memory="board"></div>
  `;
  stage.appendChild(wrap);

  const board = wrap.querySelector('[data-memory="board"]');
  const roundEl = wrap.querySelector('[data-memory="round"]');
  const timeEl = wrap.querySelector('[data-memory="time"]');

  function formatTime(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
  }

  function elapsedSeconds() {
    const active = timerStart ? performance.now() - timerStart : 0;
    return (elapsedMs + active) / 1000;
  }

  function tickTimer() {
    timeEl.textContent = `Waktu ${formatTime(elapsedSeconds())}`;
  }

  function startTimer() {
    if (timerId !== null) return;
    timerStart = performance.now();
    timerId = window.setInterval(tickTimer, 400);
    tickTimer();
  }

  function stopTimer() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (timerStart) {
      elapsedMs += performance.now() - timerStart;
      timerStart = 0;
    }
    tickTimer();
  }

  function resetTimer() {
    stopTimer();
    elapsedMs = 0;
    timerStart = 0;
    tickTimer();
  }

  function clearTimers() {
    if (mismatchTimer) window.clearTimeout(mismatchTimer);
    if (levelCompleteTimer) window.clearTimeout(levelCompleteTimer);
    mismatchTimer = null;
    levelCompleteTimer = null;
  }

  function render() {
    board.innerHTML = '';

    state.cards.forEach((card, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'memory-card';
      button.dataset.index = String(index);
      button.innerHTML = `<span class="memory-symbol" aria-hidden="true">${card.symbol}</span>`;

      if (card.matched) {
        button.classList.add('is-matched');
        button.setAttribute('aria-label', `Kartu ${card.symbol}, sudah cocok`);
        button.disabled = true;
      } else if (state.flipped.includes(index)) {
        button.classList.add('is-flipped');
        button.setAttribute('aria-label', `Kartu ${card.symbol}, terbuka`);
      } else {
        button.setAttribute('aria-label', 'Kartu tertutup');
      }

      board.appendChild(button);
    });

    roundEl.textContent = `Ronde ${state.level + 1} / ${LEVELS.length} · ${state.conf.pairs} pasang`;
    hud.setStat(state.moves);
    hud.setScore(totalScore);
    ctx.layout?.();
  }

  function finishLevel() {
    stopTimer();
    const roundScore = computeScore(state, elapsedSeconds());
    totalScore += roundScore;
    reportScore(totalScore);
    render();

    if (state.level < MAX_LEVEL) {
      audio.play('memory-round');
      overlay.show({
        eyebrow: 'Ronde selesai',
        title: 'Semua pasangan ketemu',
        message: `Ronde ${state.level + 1} selesai dalam ${state.moves} langkah.`,
        stats: [
          { label: 'Skor ronde', value: roundScore },
          { label: 'Total', value: totalScore },
        ],
        actions: [
          {
            label: 'Ronde berikutnya',
            kind: 'primary',
            onClick: () => {
              overlay.hide();
              nextLevel();
            },
          },
          { label: 'Kembali ke menu', onClick: () => navigate('/') },
        ],
      });
      return;
    }

    audio.play('memory-win');
    end({
      score: totalScore,
      win: true,
      message: 'Tiga ronde selesai. Skor total sudah tersimpan.',
      stats: [{ label: 'Langkah', value: state.moves }],
    });
  }

  function focusCard(index) {
    const target = board.querySelector(`[data-index="${index}"]`);
    if (target && !target.disabled) {
      target.focus({ preventScroll: true });
      return;
    }
    board.querySelector('.memory-card:not(:disabled)')?.focus({ preventScroll: true });
  }

  function onCardClick(event) {
    const button = event.target.closest('.memory-card');
    if (!button || locked || overlay.isOpen()) return;

    const index = Number(button.dataset.index);
    const result = flip(state, index);
    if (!result.ok) return;

    audio.play('memory-flip');
    render();
    hud.setStat(state.moves);
    tickTimer();
    focusCard(index);

    if (result.pair) {
      audio.play('memory-match');
      if (result.done) {
        locked = true;
        levelCompleteTimer = window.setTimeout(() => {
          locked = false;
          finishLevel();
        }, 420);
      }
      return;
    }

    if (result.waiting) {
      audio.play('memory-miss');
      locked = true;
      const [first, second] = result.indexes;
      mismatchTimer = window.setTimeout(() => {
        resetFlip(state);
        locked = false;
        render();
        const opened = [first, second].map((cardIndex) =>
          board.querySelector(`[data-index="${cardIndex}"]`),
        );
        opened[0]?.focus({ preventScroll: true });
      }, MISMATCH_DELAY);
    }
  }

  function nextLevel() {
    state = createState(Math.min(state.level + 1, MAX_LEVEL));
    locked = false;
    pendingFinish = false;
    clearTimers();
    resetTimer();
    render();
    startTimer();
  }

  function startFresh() {
    state = createState(0);
    totalScore = 0;
    locked = false;
    pendingFinish = false;
    clearTimers();
    resetTimer();
    hud.setScore(0);
    hud.setStat(0);
    render();
    startTimer();
  }

  board.addEventListener('click', onCardClick);

  return {
    mount() {
      render();
    },

    start() {
      startFresh();
    },

    pause() {
      stopTimer();
      if (mismatchTimer) {
        window.clearTimeout(mismatchTimer);
        mismatchTimer = null;
      }
      if (levelCompleteTimer) {
        window.clearTimeout(levelCompleteTimer);
        levelCompleteTimer = null;
        pendingFinish = state.done;
      }
      // Do not leave two cards stranded open while the game is paused.
      if (state.flipped.length === 2) resetFlip(state);
      locked = false;
      render();
    },

    resume() {
      startTimer();
      if (pendingFinish) {
        pendingFinish = false;
        finishLevel();
      }
    },

    restart() {
      startFresh();
    },

    destroy() {
      clearTimers();
      stopTimer();
      board.removeEventListener('click', onCardClick);
      wrap.remove();
    },
  };
}
