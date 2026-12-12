export const WIDTH = 480;
export const HEIGHT = 640;

const PLAYER_SPEED = 340;
const PLAYER_HALF_WIDTH = 18;
const FIRE_COOLDOWN = 0.16;
const BULLET_SPEED = 580;
const KILLS_PER_WAVE = 12;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createState() {
  return {
    player: {
      x: WIDTH / 2,
      y: HEIGHT - 78,
      w: 34,
      h: 30,
      radius: PLAYER_HALF_WIDTH,
      cooldown: 0,
      invuln: 0,
    },
    bullets: [],
    enemies: [],
    particles: [],
    lives: 3,
    wave: 1,
    kills: 0,
    score: 0,
    spawnTimer: 0.7,
    elapsed: 0,
    over: false,
  };
}

export function burst(state, x, y, random = Math.random) {
  for (let i = 0; i < 10; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 40 + random() * 150;
    const life = 0.32 + random() * 0.3;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      radius: 1.4 + random() * 2,
    });
  }
}

function spawnEnemy(state, random) {
  const tank = state.wave >= 2 && random() < 0.22;
  const width = tank ? 38 : 28;
  const height = tank ? 32 : 24;

  state.enemies.push({
    x: 40 + random() * (WIDTH - 80),
    y: -30,
    w: width,
    h: height,
    vy: (tank ? 52 : 74) + state.wave * 7,
    hp: tank ? 3 : 1,
    maxHp: tank ? 3 : 1,
    tank,
    wobble: random() * Math.PI * 2,
    drift: (random() - 0.5) * 28,
  });
}

function damagePlayer(state, events) {
  const player = state.player;
  if (player.invuln > 0) return;

  state.lives -= 1;
  player.invuln = 1.3;
  events.push('hit');

  if (state.lives <= 0) {
    state.lives = 0;
    state.over = true;
    events.push('gameover');
  }
}

export function step(state, dt, controls = {}, random = Math.random) {
  const events = [];
  if (state.over) return { events };

  const player = state.player;
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.invuln = Math.max(0, player.invuln - dt);

  const direction = (controls.left ? -1 : 0) + (controls.right ? 1 : 0);
  if (direction !== 0) {
    player.x = clamp(player.x + direction * PLAYER_SPEED * dt, PLAYER_HALF_WIDTH, WIDTH - PLAYER_HALF_WIDTH);
  }

  if (controls.shoot && player.cooldown <= 0) {
    player.cooldown = FIRE_COOLDOWN;
    state.bullets.push({ x: player.x, y: player.y - 24, vy: -BULLET_SPEED, r: 2.6 });
    events.push('shoot');
  }

  for (const bullet of state.bullets) bullet.y += bullet.vy * dt;
  state.bullets = state.bullets.filter((bullet) => bullet.y > -12 && !bullet.dead);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const interval = Math.max(0.34, 1.15 - state.wave * 0.09);
    state.spawnTimer = interval * (0.7 + random() * 0.6);
    spawnEnemy(state, random);
  }

  for (const enemy of state.enemies) {
    enemy.y += enemy.vy * dt;
    enemy.wobble += dt * 2.4;
    enemy.x = clamp(enemy.x + Math.sin(enemy.wobble) * enemy.drift * dt, 22, WIDTH - 22);
  }

  for (const bullet of state.bullets) {
    if (bullet.dead) continue;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const hitX = Math.abs(bullet.x - enemy.x) < enemy.w / 2 + bullet.r;
      const hitY = Math.abs(bullet.y - enemy.y) < enemy.h / 2 + bullet.r;
      if (!hitX || !hitY) continue;

      bullet.dead = true;
      enemy.hp -= 1;

      if (enemy.hp <= 0) {
        enemy.dead = true;
        state.kills += 1;
        state.score += enemy.tank ? 40 : 15;
        events.push('kill');
        burst(state, enemy.x, enemy.y, random);

        if (state.kills % KILLS_PER_WAVE === 0) {
          state.wave += 1;
          events.push('wave');
        }
      } else {
        events.push('tink');
      }
      break;
    }
  }
  state.bullets = state.bullets.filter((bullet) => !bullet.dead);

  const left = player.x - player.w / 2;
  const right = player.x + player.w / 2;
  const top = player.y - player.h / 2;
  const bottom = player.y + player.h / 2;

  for (const enemy of state.enemies) {
    if (enemy.dead) continue;

    const overlaps =
      enemy.x + enemy.w / 2 > left &&
      enemy.x - enemy.w / 2 < right &&
      enemy.y + enemy.h / 2 > top &&
      enemy.y - enemy.h / 2 < bottom;

    if (overlaps) {
      enemy.dead = true;
      burst(state, enemy.x, enemy.y, random);
      damagePlayer(state, events);
    }
  }

  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    if (enemy.y - enemy.h / 2 > HEIGHT) {
      enemy.dead = true;
      damagePlayer(state, events);
    }
  }
  state.enemies = state.enemies.filter((enemy) => !enemy.dead);

  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);

  state.elapsed += dt;
  return { events };
}
