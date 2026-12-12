import { createState, step, queueTurn, levelFor, tickMsFor, COLS, ROWS } from './logic.js';
import { palette } from '../../core/palette.js';

export const meta = {
  id: 'snake',
  title: 'Snake',
  tag: 'Arcade',
  glyph: '◉',
  desc: 'Makan buah, memanjang, dan jangan menabrak dinding atau tubuhmu sendiri.',
  controls: 'Panah atau WASD untuk belok · geser layar di HP',
  statLabel: 'Level',
  statInitial: '1',
  touch: [
    { action: 'left', label: '◀', aria: 'Belok kiri' },
    { action: 'up', label: '▲', aria: 'Belok atas' },
    { action: 'down', label: '▼', aria: 'Belok bawah' },
    { action: 'right', label: '▶', aria: 'Belok kanan' },
  ],
};

const SIZE = 520;
const PAD = 12;
const CELL = (SIZE - PAD * 2) / COLS;

export function createGame(ctx) {
  const { stage, hud, input, audio, end, reportScore } = ctx;

  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = Math.round(SIZE * Math.min(window.devicePixelRatio || 1, 2));
  canvas.height = canvas.width;
  canvas.style.aspectRatio = '1 / 1';
  canvas.style.maxWidth = `${SIZE}px`;
  stage.appendChild(canvas);

  const gfx = canvas.getContext('2d');
  const dpr = canvas.width / SIZE;
  gfx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let state = createState();
  let accumulator = 0;
  let rafId = null;
  let previous = 0;
  let lastLevel = 1;

  function draw() {
    gfx.clearRect(0, 0, SIZE, SIZE);

    gfx.fillStyle = palette.board;
    gfx.beginPath();
    gfx.roundRect(PAD / 2, PAD / 2, SIZE - PAD, SIZE - PAD, 12);
    gfx.fill();

    gfx.strokeStyle = palette.grid;
    gfx.lineWidth = 1;
    for (let i = 1; i < COLS; i += 1) {
      const x = PAD + i * CELL;
      gfx.beginPath();
      gfx.moveTo(x, PAD);
      gfx.lineTo(x, PAD + ROWS * CELL);
      gfx.stroke();
      const y = PAD + i * CELL;
      gfx.beginPath();
      gfx.moveTo(PAD, y);
      gfx.lineTo(PAD + COLS * CELL, y);
      gfx.stroke();
    }

    if (state.food) {
      const fx = PAD + state.food.x * CELL + CELL / 2;
      const fy = PAD + state.food.y * CELL + CELL / 2;
      gfx.beginPath();
      gfx.arc(fx, fy, CELL * 0.31, 0, Math.PI * 2);
      gfx.fillStyle = palette.snake.food;
      gfx.fill();
      gfx.beginPath();
      gfx.arc(fx - 3, fy - 3, CELL * 0.1, 0, Math.PI * 2);
      gfx.fillStyle = 'rgba(255,255,255,.55)';
      gfx.fill();
    }

    state.snake.forEach((segment, index) => {
      const x = PAD + segment.x * CELL;
      const y = PAD + segment.y * CELL;
      const inset = index === 0 ? 1.6 : 2.4;
      const color =
        index === 0
          ? palette.snake.head
          : index % 2 === 0
            ? palette.snake.body
            : palette.snake.alt;
      gfx.fillStyle = color;
      gfx.beginPath();
      gfx.roundRect(x + inset, y + inset, CELL - inset * 2, CELL - inset * 2, index === 0 ? 8 : 7);
      gfx.fill();
    });

    const head = state.snake[0];
    if (head) {
      const cx = PAD + head.x * CELL + CELL / 2;
      const cy = PAD + head.y * CELL + CELL / 2;
      const dir = state.dir;
      const px = -dir.y;
      const py = dir.x;

      gfx.fillStyle = palette.snake.eye;
      for (const side of [-1, 1]) {
        gfx.beginPath();
        gfx.arc(
          cx + dir.x * 4 + px * 4 * side,
          cy + dir.y * 4 + py * 4 * side,
          2.1,
          0,
          Math.PI * 2,
        );
        gfx.fill();
      }
    }
  }

  function frame(delta) {
    if (!state.alive) return;

    accumulator += delta * 1000;
    const interval = tickMsFor(state.foodEaten);

    while (accumulator >= interval) {
      accumulator -= interval;
      const result = step(state);

      if (result.died) {
        audio.play('snake-die');
        stopLoop();
        draw();
        end({
          score: state.score,
          message: 'Kamu menabrak. Pilih jalur yang lebih longgar.',
        });
        return;
      }

      if (result.ate) {
        audio.play('snake-eat');
        reportScore(state.score);
        const level = levelFor(state.foodEaten);
        hud.setStat(level);
        if (level > lastLevel) {
          lastLevel = level;
          audio.play('snake-level');
        }
      }
    }

    draw();
  }

  function startLoop() {
    if (rafId !== null) return;
    previous = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function tick(timestamp) {
    if (rafId === null) return;
    const delta = previous ? Math.min((timestamp - previous) / 1000, 0.05) : 0;
    previous = timestamp;
    rafId = requestAnimationFrame(tick);
    frame(delta);
  }

  function reset() {
    state = createState();
    accumulator = 0;
    lastLevel = 1;
    hud.setScore(0);
    hud.setStat(1);
    draw();
  }

  function turn(direction) {
    if (queueTurn(state, direction)) audio.play('snake-turn');
  }

  const bindings = [
    input.on('left', () => turn('left')),
    input.on('right', () => turn('right')),
    input.on('up', () => turn('up')),
    input.on('down', () => turn('down')),
  ];

  return {
    mount() {
      reset();
    },

    repaint() {
      draw();
    },

    start() {
      reset();
      startLoop();
    },

    pause() {
      stopLoop();
    },

    resume() {
      if (state.alive) startLoop();
    },

    restart() {
      stopLoop();
      reset();
      startLoop();
    },

    destroy() {
      stopLoop();
      bindings.forEach((unbind) => unbind());
      canvas.remove();
    },
  };
}
