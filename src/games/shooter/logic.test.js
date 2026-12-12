import { describe, expect, it } from 'vitest';
import { HEIGHT, WIDTH, createState, step } from './logic.js';

const random = () => 0.5;

function quietState() {
  const state = createState();
  state.spawnTimer = 999;
  return state;
}

describe('shooter logic', () => {
  it('fires a bullet and then respects the cooldown', () => {
    const state = quietState();
    step(state, 1 / 60, { shoot: true }, random);

    expect(state.bullets).toHaveLength(1);
    expect(state.bullets[0].vy).toBeLessThan(0);
    expect(state.player.cooldown).toBeGreaterThan(0);

    step(state, 0.01, { shoot: true }, random);
    expect(state.bullets).toHaveLength(1);
  });

  it('destroys a basic enemy and awards points', () => {
    const state = quietState();
    state.enemies.push({
      x: 120,
      y: 120,
      w: 28,
      h: 24,
      vy: 0,
      hp: 1,
      maxHp: 1,
      tank: false,
      wobble: 0,
      drift: 0,
    });
    state.bullets.push({ x: 120, y: 120, vy: -580, r: 2.6 });

    const { events } = step(state, 1 / 60, {}, random);
    expect(state.enemies).toHaveLength(0);
    expect(state.score).toBe(15);
    expect(state.kills).toBe(1);
    expect(events).toContain('kill');
  });

  it('requires three hits for a tank enemy', () => {
    const state = quietState();
    state.enemies.push({
      x: 120,
      y: 120,
      w: 38,
      h: 32,
      vy: 0,
      hp: 3,
      maxHp: 3,
      tank: true,
      wobble: 0,
      drift: 0,
    });

    for (let i = 0; i < 3; i += 1) {
      state.bullets.push({ x: 120, y: 120, vy: -580, r: 2.6 });
      step(state, 1 / 60, {}, random);
    }

    expect(state.enemies).toHaveLength(0);
    expect(state.score).toBe(40);
  });

  it('increases the wave every twelve kills', () => {
    const state = quietState();
    state.kills = 11;
    state.enemies.push({
      x: 100,
      y: 100,
      w: 28,
      h: 24,
      vy: 0,
      hp: 1,
      maxHp: 1,
      tank: false,
      wobble: 0,
      drift: 0,
    });
    state.bullets.push({ x: 100, y: 100, vy: -580, r: 2.6 });

    const { events } = step(state, 1 / 60, {}, random);
    expect(state.kills).toBe(12);
    expect(state.wave).toBe(2);
    expect(events).toContain('wave');
  });

  it('clamps the ship inside the playfield', () => {
    const state = quietState();
    step(state, 1, { left: true }, random);
    expect(state.player.x).toBe(18);

    step(state, 2, { right: true }, random);
    expect(state.player.x).toBe(WIDTH - 18);
  });

  it('loses a life when an enemy reaches the bottom', () => {
    const state = quietState();
    state.enemies.push({
      x: 120,
      y: HEIGHT + 40,
      w: 28,
      h: 24,
      vy: 0,
      hp: 1,
      maxHp: 1,
      tank: false,
      wobble: 0,
      drift: 0,
    });

    step(state, 1 / 60, {}, random);
    expect(state.lives).toBe(2);
    expect(state.enemies).toHaveLength(0);
  });

  it('ends the game after three hits', () => {
    const state = quietState();

    for (let i = 0; i < 3; i += 1) {
      state.player.invuln = 0;
      state.enemies.push({
        x: state.player.x,
        y: state.player.y,
        w: 28,
        h: 24,
        vy: 0,
        hp: 1,
        maxHp: 1,
        tank: false,
        wobble: 0,
        drift: 0,
      });
      step(state, 1 / 60, {}, random);
    }

    expect(state.lives).toBe(0);
    expect(state.over).toBe(true);
  });

  it('spawns enemies over time', () => {
    const state = createState();
    state.spawnTimer = 0;
    step(state, 1 / 60, {}, random);
    expect(state.enemies.length).toBeGreaterThan(0);
  });
});
