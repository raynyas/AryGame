import {
  COLS,
  ROWS,
  createState,
  ghostY,
  gravityMs,
  hardDrop,
  matrixFor,
  move,
  rotate,
  softDrop,
} from './logic.js';
import { palette } from '../../core/palette.js';

export const meta = {
  id: 'tetris',
  title: 'Tetris',
  tag: 'Arcade',
  glyph: '▦',
  desc: 'Susun tetromino jadi baris penuh. Semakin banyak baris, semakin cepat jatuhnya.',
  controls: 'Panah kiri/kanan geser · panah atas atau X putar · panah bawah turun · Spasi jatuhkan',
  statLabel: 'Level',
  statInitial: '1',
  touch: [
    { action: 'left', label: '◀', aria: 'Geser kiri' },
    { action: 'rotate', label: '⟳', aria: 'Putar' },
    { action: 'right', label: '▶', aria: 'Geser kanan' },
    { action: 'down', label: '▼', aria: 'Turun perlahan' },
    { action: 'drop', label: '⤓', aria: 'Jatuhkan' },
  ],
};

const PAD = 12;
const CELL = 28;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;
const PANEL_X = PAD + BOARD_W + 14;
const PANEL_W = 96;
const WIDTH = PAD * 2 + BOARD_W + 14 + PANEL_W;
const HEIGHT = PAD * 2 + BOARD_H;

export function createGame(ctx) {
  const { stage, hud, input, audio, end, reportScore } = ctx;

  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(WIDTH * dpr);
  canvas.height = Math.round(HEIGHT * dpr);
  canvas.style.aspectRatio = `${WIDTH} / ${HEIGHT}`;
  canvas.style.maxWidth = `${WIDTH}px`;
  stage.appendChild(canvas);

  const gfx = canvas.getContext('2d');
  gfx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let state = createState();
  let accumulator = 0;
  let rafId = null;
  let previous = 0;
  let dasTimer = 0;
  let lastLevel = 1;

  const CLEAR_SOUNDS = ['tetris-line1', 'tetris-line2', 'tetris-line3', 'tetris-line4'];

  function block(px, py, size, color, ghost = false) {
    const inset = 1.5;
    const radius = 4.5;

    if (ghost) {
      gfx.globalAlpha = 0.35;
      gfx.strokeStyle = color;
      gfx.lineWidth = 1.4;
      gfx.beginPath();
      gfx.roundRect(px + inset, py + inset, size - inset * 2, size - inset * 2, radius);
      gfx.stroke();
      gfx.globalAlpha = 1;
      return;
    }

    gfx.fillStyle = color;
    gfx.beginPath();
    gfx.roundRect(px + inset, py + inset, size - inset * 2, size - inset * 2, radius);
    gfx.fill();

    gfx.fillStyle = 'rgba(255,255,255,0.18)';
    gfx.beginPath();
    gfx.roundRect(px + inset + 2.5, py + inset + 2.5, size - inset * 2 - 5, 5, 2.5);
    gfx.fill();
  }

  function drawMatrix(matrix, originX, originY, cellSize, color, ghost = false) {
    for (let y = 0; y < matrix.length; y += 1) {
      for (let x = 0; x < matrix.length; x += 1) {
        if (!matrix[y][x]) continue;
        block(originX + x * cellSize, originY + y * cellSize, cellSize, color, ghost);
      }
    }
  }

  function drawNextPiece() {
    const type = state.queue[0];
    if (!type) return;

    const matrix = matrixFor(type, 0);
    const cells = [];
    for (let y = 0; y < matrix.length; y += 1) {
      for (let x = 0; x < matrix.length; x += 1) {
        if (matrix[y][x]) cells.push({ x, y });
      }
    }
    const minX = Math.min(...cells.map((c) => c.x));
    const maxX = Math.max(...cells.map((c) => c.x));
    const minY = Math.min(...cells.map((c) => c.y));
    const maxY = Math.max(...cells.map((c) => c.y));

    const size = 21;
    const boxY = PAD + 34;
    const boxH = 100;
    const drawW = (maxX - minX + 1) * size;
    const drawH = (maxY - minY + 1) * size;
    const originX = PANEL_X + (PANEL_W - drawW) / 2 - minX * size;
    const originY = boxY + (boxH - drawH) / 2 - minY * size;

    gfx.fillStyle = palette.boardAlt;
    gfx.beginPath();
    gfx.roundRect(PANEL_X, boxY, PANEL_W, boxH, 12);
    gfx.fill();

    drawMatrix(
      matrix.map((row) => row.map((v, x) => (v && x >= minX && x <= maxX ? 1 : 0))),
      originX,
      originY,
      size,
      palette.tetromino[type],
    );

    gfx.fillStyle = palette.inkFaint;
    gfx.font = '600 10px ui-monospace, Consolas, monospace';
    gfx.textAlign = 'left';
    gfx.fillText('BERIKUT', PANEL_X, PAD + 24);

    gfx.fillStyle = palette.inkFaint;
    gfx.font = '600 10px ui-monospace, Consolas, monospace';
    gfx.fillText('BARIS', PANEL_X, boxY + boxH + 24);

    gfx.fillStyle = palette.ink;
    gfx.font = '600 16px ui-monospace, Consolas, monospace';
    gfx.fillText(String(state.lines), PANEL_X, boxY + boxH + 44);
  }

  function draw() {
    gfx.clearRect(0, 0, WIDTH, HEIGHT);

    gfx.fillStyle = palette.board;
    gfx.beginPath();
    gfx.roundRect(PAD / 2, PAD / 2, WIDTH - PAD, HEIGHT - PAD, 12);
    gfx.fill();

    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const px = PAD + x * CELL;
        const py = PAD + y * CELL;
        gfx.fillStyle = state.board[y][x] ? palette.board : palette.boardAlt;
        gfx.beginPath();
        gfx.roundRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1, 3);
        gfx.fill();
      }
    }

    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const type = state.board[y][x];
        if (!type) continue;
        block(PAD + x * CELL, PAD + y * CELL, CELL, palette.tetromino[type]);
      }
    }

    if (state.current) {
      const matrix = matrixFor(state.current.type, state.current.rotation);
      const color = palette.tetromino[state.current.type];
      const ghostRow = ghostY(state) - state.current.y;

      if (ghostRow > 0) {
        drawMatrix(matrix, PAD + state.current.x * CELL, PAD + (state.current.y + ghostRow) * CELL, CELL, color, true);
      }
      drawMatrix(matrix, PAD + state.current.x * CELL, PAD + state.current.y * CELL, CELL, color);
    }

    drawNextPiece();
  }

  function handleResolution({ cleared, gameOver }) {
    reportScore(state.score);
    hud.setStat(state.level);

    if (cleared > 0) {
      audio.play(CLEAR_SOUNDS[Math.min(cleared, CLEAR_SOUNDS.length) - 1]);
    }

    if (state.level > lastLevel) {
      lastLevel = state.level;
      audio.play('tetris-level');
    }

    if (gameOver) {
      audio.play('tetris-over');
      stopLoop();
      draw();
      end({
        score: state.score,
        message: `Kamu menyelesaikan ${state.lines} baris dan mencapai level ${state.level}.`,
        stats: [{ label: 'Baris', value: state.lines }],
      });
    }
  }

  function stepGravity(soft) {
    const result = soft ? softDrop(state) : move(state, 0, 1) ? { cleared: 0, gameOver: false } : null;

    if (!result) {
      // Piece could not move down: lock it in place.
      audio.play('tetris-lock');
      const locked = softDrop(state);
      handleResolution(locked);
      return;
    }
    handleResolution(result);
  }

  function frame(delta) {
    if (!state.alive) return;

    const soft = input.isHeld('down');
    const interval = gravityMs(state.level) / (soft ? 14 : 1);
    accumulator += delta * 1000;

    let guard = 0;
    while (accumulator >= interval && guard < 24 && state.alive) {
      accumulator -= interval;
      guard += 1;
      stepGravity(false);
    }

    const direction = input.isHeld('left') ? -1 : input.isHeld('right') ? 1 : 0;
    if (direction !== 0) {
      dasTimer -= delta;
      if (dasTimer <= 0) {
        // Auto-repeat stays silent so held movement does not machine-gun.
        move(state, direction, 0);
        dasTimer = 0.045;
      }
    } else {
      dasTimer = 0;
    }

    draw();
  }

  function startLoop() {
    if (rafId !== null) return;
    previous = 0;
    accumulator = 0;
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
    dasTimer = 0;
    lastLevel = 1;
    hud.setScore(0);
    hud.setStat(1);
    draw();
  }

  const bindings = [
    input.on('left', () => {
      if (move(state, -1, 0)) audio.play('tetris-move');
      dasTimer = 0.16;
    }),
    input.on('right', () => {
      if (move(state, 1, 0)) audio.play('tetris-move');
      dasTimer = 0.16;
    }),
    input.on('rotate', () => {
      if (rotate(state, 1)) audio.play('tetris-rotate');
      draw();
    }),
    input.on('rotateCCW', () => {
      if (rotate(state, -1)) audio.play('tetris-rotate');
      draw();
    }),
    input.on('down', () => {
      if (!state.alive) return;
      const result = softDrop(state);
      handleResolution(result);
    }),
    input.on('drop', () => {
      if (!state.alive) return;
      const result = hardDrop(state);
      audio.play('tetris-drop');
      handleResolution(result);
      draw();
    }),
  ];

  function onPointerDraw() {
    draw();
  }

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
      void onPointerDraw;
    },
  };
}
