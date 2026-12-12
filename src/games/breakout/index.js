import { createLoop } from '../../core/loop.js';
import { palette } from '../../core/palette.js';
import { fillRoundRect, circle, clamp } from '../../core/draw.js';
import {
  HEIGHT,
  WIDTH,
  advance,
  createState,
  launch,
  movePaddle,
  remainingBricks,
  setPaddleCenter,
} from './logic.js';

export const meta = {
  id: 'breakout',
  title: 'Breakout',
  tag: 'Aksi',
  glyph: '▬',
  desc: 'Pantulkan bola dengan paddle dan hancurkan semua bata. Sudut pantul tergantung titik kena.',
  controls: 'Geser mouse atau sentuh layar · panah kiri/kanan juga bisa · klik atau Spasi untuk meluncurkan bola',
  statLabel: 'Nyawa',
  statInitial: '3',
  touch: [],
};

const BRICK_COLORS = ['#2f6f4f', '#3f7f8f', '#74508f', '#c2703f', '#a34c4c', '#6f7a3f', '#3f6f8f'];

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

  let state = createState(1);
  let levelTransition = false;
  let transitionTimer = null;
  let paused = false;
  let brickTone = 0;

  function draw() {
    gfx.clearRect(0, 0, WIDTH, HEIGHT);

    gfx.fillStyle = '#fbfaf7';
    gfx.beginPath();
    gfx.roundRect(0, 0, WIDTH, HEIGHT, 16);
    gfx.fill();

    // Court frame
    gfx.strokeStyle = '#e4e1d9';
    gfx.lineWidth = 1.5;
    gfx.beginPath();
    gfx.roundRect(10, 10, WIDTH - 20, HEIGHT - 20, 12);
    gfx.stroke();

    for (const brick of state.bricks) {
      if (!brick.alive) continue;
      const color = BRICK_COLORS[brick.row % BRICK_COLORS.length];
      gfx.globalAlpha = brick.hp < brick.maxHp ? 0.55 : 1;
      fillRoundRect(gfx, brick.x, brick.y, brick.w, brick.h, 4, color);
      gfx.globalAlpha = 1;
      gfx.fillStyle = 'rgba(255,255,255,0.22)';
      gfx.beginPath();
      gfx.roundRect(brick.x + 3, brick.y + 3, brick.w - 6, 4, 2);
      gfx.fill();
    }

    const paddle = state.paddle;
    fillRoundRect(gfx, paddle.x, paddle.y, paddle.w, paddle.h, 6, palette.accentInk);
    gfx.fillStyle = 'rgba(255,255,255,0.18)';
    gfx.beginPath();
    gfx.roundRect(paddle.x + 5, paddle.y + 3, paddle.w - 10, 3, 1.5);
    gfx.fill();

    const ball = state.ball;
    circle(gfx, ball.x, ball.y, ball.r, palette.accent);
    gfx.beginPath();
    gfx.arc(ball.x - 2, ball.y - 2.5, ball.r * 0.33, 0, Math.PI * 2);
    gfx.fillStyle = 'rgba(255,255,255,0.6)';
    gfx.fill();

    if (!ball.launched && !state.over && !state.cleared) {
      gfx.fillStyle = palette.inkFaint;
      gfx.font = '600 11px ui-monospace, Consolas, monospace';
      gfx.textAlign = 'center';
      gfx.fillText('KLIK ATAU SPASI UNTUK MELUNCURKAN', WIDTH / 2, HEIGHT / 2 + 30);
    }

    if (state.cleared) {
      gfx.fillStyle = palette.accentInk;
      gfx.font = '600 18px ui-monospace, Consolas, monospace';
      gfx.textAlign = 'center';
      gfx.fillText(`LEVEL ${state.level} SELESAI`, WIDTH / 2, HEIGHT / 2);
    }
  }

  function nextLevel() {
    const carriedScore = state.score;
    const carriedLives = Math.min(3, state.lives);
    state = createState(state.level + 1);
    state.score = carriedScore + state.level * 100;
    state.lives = carriedLives;
    levelTransition = false;
    hud.setStat(state.lives);
    hud.setScore(state.score);
    reportScore(state.score);
    draw();
    if (!paused) loop.start();
  }

  function onEvents(events) {
    if (events.paddleHit) audio.play('breakout-paddle');
    if (events.brickHits > 0) {
      brickTone = (brickTone + 1) % 2;
      audio.play(brickTone ? 'breakout-brick-a' : 'breakout-brick-b');
      hud.setScore(state.score);
      reportScore(state.score);
    }
    if (events.lostLife) {
      audio.play('breakout-life');
      hud.setStat(state.lives);
    }
    if (events.cleared && !levelTransition) {
      levelTransition = true;
      audio.play('breakout-level');
      loop.stop();
      draw();
      reportScore(state.score);
      transitionTimer = window.setTimeout(nextLevel, 900);
      return;
    }
    if (events.gameOver) {
      audio.play('breakout-over');
      loop.stop();
      draw();
      end({
        score: state.score,
        message: `Kamu bertahan sampai level ${state.level}.`,
        stats: [
          { label: 'Level', value: state.level },
          { label: 'Bata tersisa', value: remainingBricks(state) },
        ],
      });
    }
  }

  const loop = createLoop((dt) => {
    const direction = (input.isHeld('left') ? -1 : 0) + (input.isHeld('right') ? 1 : 0);
    if (direction !== 0) movePaddle(state, direction, dt);

    const events = advance(state, dt);
    onEvents(events);
    draw();
  });

  const bindings = [
    input.on('action', () => {
      if (!state.ball.launched && loop.running) {
        launch(state);
        audio.play('breakout-launch');
      }
    }),
    input.on('tap', () => {
      if (!state.ball.launched && loop.running) {
        launch(state);
        audio.play('breakout-launch');
      }
    }),
    input.onPointerX((ratio) => {
      if (loop.running) setPaddleCenter(state, clamp(ratio, 0, 1));
    }),
  ];

  function reset(level = 1) {
    if (transitionTimer) window.clearTimeout(transitionTimer);
    transitionTimer = null;
    levelTransition = false;
    paused = false;
    state = createState(level);
    brickTone = 0;
    hud.setScore(0);
    hud.setStat(state.lives);
    draw();
  }

  return {
    mount() {
      reset(1);
    },

    start() {
      reset(1);
      loop.start();
    },

    pause() {
      paused = true;
      loop.stop();
    },

    resume() {
      paused = false;
      if (!state.over && !levelTransition) loop.start();
    },

    restart() {
      loop.stop();
      reset(1);
      loop.start();
    },

    destroy() {
      loop.destroy();
      bindings.forEach((unbind) => unbind());
      if (transitionTimer) window.clearTimeout(transitionTimer);
      canvas.remove();
    },
  };
}
