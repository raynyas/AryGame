import { navigate } from '../../core/router.js';
import { SIZE, createState, maxTile, move } from './logic.js';

export const meta = {
  id: 'p2048',
  title: '2048',
  tag: 'Puzzle',
  glyph: '2048',
  glyphWord: true,
  desc: 'Geser ubin dan gabungkan angka yang sama. Capai 2048 sebelum papan penuh.',
  controls: 'Panah atau WASD untuk menggeser · geser layar di HP',
  statLabel: 'Langkah',
  statInitial: '0',
  touch: [],
};

export function createGame(ctx) {
  const { stage, hud, input, audio, end, reportScore, overlay } = ctx;

  let state = createState();
  let blocked = false;
  let celebrated = false;

  const wrap = document.createElement('div');
  wrap.className = 'p2048-wrap';
  wrap.innerHTML = '<div class="p2048-board" role="grid" aria-label="Papan 2048"></div>';
  stage.appendChild(wrap);

  const board = wrap.querySelector('.p2048-board');
  const cells = [];

  for (let index = 0; index < SIZE * SIZE; index += 1) {
    const cell = document.createElement('div');
    cell.className = 'p2048-cell';
    cell.setAttribute('role', 'gridcell');
    board.appendChild(cell);
    cells.push(cell);
  }

  function render(animations = {}) {
    for (const cell of cells) cell.classList.remove('is-new', 'is-merged');
    // Restart CSS animations even when the same cell animates twice in a row.
    void board.offsetWidth;

    state.cells.forEach((value, index) => {
      const cell = cells[index];
      cell.textContent = value ? String(value) : '';
      if (value) cell.dataset.value = String(value);
      else delete cell.dataset.value;
      cell.setAttribute('aria-label', value ? `Ubin ${value}` : 'Kosong');

      if (animations.added === index) cell.classList.add('is-new');
      if (animations.merged?.includes(index)) cell.classList.add('is-merged');
    });

    hud.setScore(state.score);
    hud.setStat(state.moves);
  }

  function showWin() {
    blocked = true;
    audio.play('2048-win');
    overlay.show({
      eyebrow: 'Pencapaian',
      title: '2048!',
      message: 'Kamu berhasil menyatukan ubin 2048. Papan masih punya ruang — lanjutkan?',
      stats: [
        { label: 'Skor', value: state.score },
        { label: 'Langkah', value: state.moves },
      ],
      actions: [
        {
          label: 'Lanjut bermain',
          kind: 'primary',
          onClick: () => {
            blocked = false;
            overlay.hide();
          },
        },
        { label: 'Kembali ke menu', onClick: () => navigate('/') },
      ],
    });
  }

  function tryMove(direction) {
    if (blocked || overlay.isOpen()) return;

    const result = move(state, direction);
    if (!result.moved) return;

    audio.play(result.merged?.length ? '2048-merge' : '2048-move');
    render({ added: result.added?.index, merged: result.merged });
    reportScore(state.score);

    if (state.over) {
      blocked = true;
      audio.play('2048-over');
      end({
        score: state.score,
        message: `Papan penuh di ubin tertinggi ${maxTile(state.cells)}.`,
        stats: [{ label: 'Langkah', value: state.moves }],
      });
      return;
    }

    if (state.won && !celebrated) {
      celebrated = true;
      showWin();
    }
  }

  const bindings = [
    input.on('left', () => tryMove('left')),
    input.on('right', () => tryMove('right')),
    input.on('up', () => tryMove('up')),
    input.on('down', () => tryMove('down')),
  ];

  return {
    mount() {
      render();
    },

    start() {
      state = createState();
      blocked = false;
      celebrated = false;
      hud.setScore(0);
      hud.setStat(0);
      render();
    },

    pause() {},

    resume() {},

    restart() {
      state = createState();
      blocked = false;
      celebrated = false;
      hud.setScore(0);
      hud.setStat(0);
      render();
    },

    destroy() {
      bindings.forEach((unbind) => unbind());
      wrap.remove();
    },
  };
}
