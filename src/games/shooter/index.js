import { createLoop } from '../../core/loop.js';
import { palette } from '../../core/palette.js';
import { fillRoundRect, circle } from '../../core/draw.js';
import { HEIGHT, WIDTH, createState, step } from './logic.js';

export const meta = {
  id: 'shooter',
  title: 'Space Shooter',
  tag: 'Aksi',
  glyph: '▲',
  desc: 'Kemudikan kapal, tembak gelombang musuh, dan jangan biarkan mereka lolos ke bawah.',
  controls: 'Panah kiri/kanan atau A/D untuk bergerak · Spasi untuk menembak · tahan tombol tembak di HP',
  statLabel: 'Gelombang',
  statInitial: '1',
  touch: [
    { action: 'left', label: '◀', aria: 'Gerak kiri' },
    { action: 'action', label: '✦', aria: 'Tembak' },
    { action: 'right', label: '▶', aria: 'Gerak kanan' },
  ],
};

function drawShip(gfx, x, y, scale = 1, alpha = 1) {
  gfx.save();
  gfx.translate(x, y);
  gfx.scale(scale, scale);
  gfx.globalAlpha = alpha;

  gfx.beginPath();
  gfx.moveTo(0, -20);
  gfx.lineTo(14, 14);
  gfx.lineTo(0, 7);
  gfx.lineTo(-14, 14);
  gfx.closePath();
  gfx.fillStyle = palette.accent;
  gfx.fill();

  gfx.beginPath();
  gfx.moveTo(0, -12);
  gfx.lineTo(5, 3);
  gfx.lineTo(-5, 3);
  gfx.closePath();
  gfx.fillStyle = palette.onSolid;
  gfx.fill();

  gfx.restore();
}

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

  function drawBackground() {
    gfx.fillStyle = palette.board;
    gfx.beginPath();
    gfx.roundRect(0, 0, WIDTH, HEIGHT, 12);
    gfx.fill();

    gfx.fillStyle = palette.line;
    for (let y = 40; y < HEIGHT - 20; y += 48) {
      for (let x = 32; x < WIDTH - 16; x += 48) {
        gfx.beginPath();
        gfx.arc(x + ((y / 48) % 2) * 24, y, 1.2, 0, Math.PI * 2);
        gfx.fill();
      }
    }
  }

  function drawEnemies() {
    for (const enemy of state.enemies) {
      gfx.save();
      gfx.translate(enemy.x, enemy.y);
      gfx.rotate(Math.sin(enemy.wobble) * 0.12);

      const size = enemy.w;
      gfx.fillStyle = enemy.tank ? palette.warm : palette.inkFaint;
      gfx.beginPath();
      gfx.roundRect(-size / 2, -enemy.h / 2, size, enemy.h, 6);
      gfx.fill();

      gfx.fillStyle = 'rgba(255,255,255,0.55)';
      gfx.beginPath();
      gfx.roundRect(-size / 2 + 5, -enemy.h / 2 + 4, size - 10, 4, 2);
      gfx.fill();

      if (enemy.maxHp > 1) {
        for (let i = 0; i < enemy.maxHp; i += 1) {
          gfx.fillStyle = palette.onSolid;
          gfx.globalAlpha = i < enemy.hp ? 1 : 0.35;
          gfx.beginPath();
          gfx.arc(-8 + i * 8, enemy.h / 2 - 7, 2.2, 0, Math.PI * 2);
          gfx.fill();
        }
        gfx.globalAlpha = 1;
      }
      gfx.restore();
    }
  }

  function draw() {
    drawBackground();
    drawEnemies();

    for (const bullet of state.bullets) {
      fillRoundRect(gfx, bullet.x - 1.6, bullet.y - 8, 3.2, 14, 2, palette.ink);
    }

    for (const particle of state.particles) {
      gfx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      circle(gfx, particle.x, particle.y, particle.radius, palette.warm);
    }
    gfx.globalAlpha = 1;

    const blink = state.player.invuln > 0 && Math.floor(state.player.invuln * 12) % 2 === 0;
    if (!blink) drawShip(gfx, state.player.x, state.player.y);

    for (let i = 0; i < state.lives; i += 1) {
      drawShip(gfx, WIDTH - 24 - i * 22, 26, 0.42);
    }

    if (state.player.invuln > 0) {
      gfx.strokeStyle = palette.accent;
      gfx.globalAlpha = 0.3;
      gfx.lineWidth = 1.5;
      gfx.beginPath();
      gfx.arc(state.player.x, state.player.y, 26, 0, Math.PI * 2);
      gfx.stroke();
      gfx.globalAlpha = 1;
    }
  }

  function handleEvents(events) {
    for (const event of events) {
      if (event === 'shoot') audio.play('shooter-shoot');
      else if (event === 'kill') {
        audio.play('shooter-kill');
        hud.setScore(state.score);
        reportScore(state.score);
      } else if (event === 'tink') {
        audio.play('shooter-tink');
      } else if (event === 'wave') {
        audio.play('shooter-wave');
        hud.setStat(state.wave);
      } else if (event === 'hit') {
        audio.play('shooter-damage');
      } else if (event === 'gameover') {
        audio.play('shooter-over');
        loop.stop();
        draw();
        end({
          score: state.score,
          message: `Kamu bertahan sampai gelombang ${state.wave} dan menembak ${state.kills} musuh.`,
          stats: [
            { label: 'Gelombang', value: state.wave },
            { label: 'Musuh', value: state.kills },
          ],
        });
        return;
      }
    }
  }

  const loop = createLoop((dt) => {
    const controls = {
      left: input.isHeld('left'),
      right: input.isHeld('right'),
      shoot: input.isHeld('action'),
    };
    const { events } = step(state, dt, controls);
    handleEvents(events);
    draw();
  });

  function reset() {
    state = createState();
    hud.setScore(0);
    hud.setStat(1);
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
      loop.start();
    },

    pause() {
      loop.stop();
    },

    resume() {
      if (!state.over) loop.start();
    },

    restart() {
      loop.stop();
      reset();
      loop.start();
    },

    destroy() {
      loop.destroy();
      canvas.remove();
    },
  };
}
