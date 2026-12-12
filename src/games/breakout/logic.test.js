import { describe, expect, it } from 'vitest';
import {
  BRICK_COLS,
  HEIGHT,
  MAX_BRICK_ROWS,
  WIDTH,
  advance,
  buildBricks,
  createState,
  launch,
  movePaddle,
  setPaddleCenter,
} from './logic.js';

function launchedState(level = 1) {
  const state = createState(level);
  state.ball.launched = true;
  return state;
}

describe('breakout logic', () => {
  it('builds a brick wall that fits inside the playfield', () => {
    const bricks = buildBricks(1);
    expect(bricks).toHaveLength((3 + 1) * BRICK_COLS);
    for (const brick of bricks) {
      expect(brick.x).toBeGreaterThanOrEqual(0);
      expect(brick.x + brick.w).toBeLessThanOrEqual(WIDTH);
    }
  });

  it('caps the number of rows and adds tougher bricks at level 3', () => {
    expect(buildBricks(20)).toHaveLength(MAX_BRICK_ROWS * BRICK_COLS);
    const bricks = buildBricks(3);
    expect(bricks.some((brick) => brick.maxHp === 2)).toBe(true);
  });

  it('keeps the ball glued to the paddle before launch', () => {
    const state = createState(1);
    setPaddleCenter(state, 0.25);
    expect(state.ball.x).toBeCloseTo(state.paddle.x + state.paddle.w / 2);
    expect(state.ball.y).toBeLessThan(state.paddle.y);
    expect(state.ball.launched).toBe(false);
  });

  it('launches the ball upwards with a bounded horizontal angle', () => {
    const state = createState(1);
    expect(launch(state, () => 0.5)).toBe(true);
    expect(state.ball.launched).toBe(true);
    expect(state.ball.vy).toBeLessThan(0);
    expect(Math.abs(state.ball.vx)).toBeLessThan(Math.abs(state.ball.vy));
    expect(launch(state, () => 0.5)).toBe(false);
  });

  it('bounces off the side walls', () => {
    const state = launchedState();
    state.ball.x = 12;
    state.ball.y = 200;
    state.ball.vx = -240;
    state.ball.vy = 0;

    for (let i = 0; i < 3; i += 1) advance(state, 1 / 60);
    expect(state.ball.vx).toBeGreaterThan(0);
    expect(state.ball.x).toBeGreaterThanOrEqual(state.ball.r);
  });

  it('reflects upwards from the paddle and changes angle by hit position', () => {
    const state = launchedState();
    state.ball.x = state.paddle.x + state.paddle.w / 2;
    state.ball.y = state.paddle.y - 8;
    state.ball.vx = 0;
    state.ball.vy = 200;

    advance(state, 0.02);
    expect(state.ball.vy).toBeLessThan(0);

    const centerVx = state.ball.vx;

    const edge = launchedState();
    edge.ball.x = edge.paddle.x + 6;
    edge.ball.y = edge.paddle.y - 8;
    edge.ball.vx = 0;
    edge.ball.vy = 200;
    advance(edge, 0.02);

    expect(edge.ball.vx).toBeLessThan(centerVx);
    expect(edge.ball.vy).toBeLessThan(0);
  });

  it('destroys a brick and awards score', () => {
    const state = launchedState();
    const brick = state.bricks[0];
    state.ball.x = brick.x + brick.w / 2;
    state.ball.y = brick.y + brick.h + 12;
    state.ball.vx = 0;
    state.ball.vy = -240;

    const before = state.score;
    for (let i = 0; i < 10; i += 1) advance(state, 1 / 60);

    expect(brick.alive).toBe(false);
    expect(state.score).toBeGreaterThan(before);
  });

  it('loses a life when the ball leaves the bottom', () => {
    const state = launchedState();
    state.ball.y = HEIGHT + 30;
    state.ball.vy = 300;
    state.ball.launched = true;

    advance(state, 1 / 60);
    expect(state.lives).toBe(2);
    expect(state.ball.launched).toBe(false);
  });

  it('ends the game after three drops', () => {
    const state = launchedState();
    const events = {};
    for (let i = 0; i < 3; i += 1) {
      state.ball.launched = true;
      state.ball.y = HEIGHT + 30;
      advance(state, 1 / 60, events);
    }
    expect(state.lives).toBe(0);
    expect(state.over).toBe(true);
  });

  it('moves the paddle with keyboard direction and clamps to the edges', () => {
    const state = createState(1);
    movePaddle(state, -1, 10);
    expect(state.paddle.x).toBe(0);
    movePaddle(state, 1, 10);
    expect(state.paddle.x).toBe(WIDTH - state.paddle.w);
  });
});
