import { describe, expect, it } from 'vitest';
import { COLS, ROWS, createState, queueTurn, step, tickMsFor } from './logic.js';

/** Deterministic food placement: always the first free cell. */
const firstFree = () => 0;

function placeFoodAt(state, x, y) {
  state.food = { x, y };
}

describe('snake logic', () => {
  it('moves one cell forward per step', () => {
    const state = createState(firstFree);
    const head = { ...state.snake[0] };
    step(state, firstFree);
    expect(state.snake[0]).toEqual({ x: head.x + 1, y: head.y });
    expect(state.snake).toHaveLength(3);
  });

  it('rejects a direct reverse turn', () => {
    const state = createState(firstFree);
    expect(queueTurn(state, 'left')).toBe(false);
    expect(state.queue).toHaveLength(0);
  });

  it('queues two valid turns in order', () => {
    const state = createState(firstFree);
    expect(queueTurn(state, 'up')).toBe(true);
    expect(queueTurn(state, 'left')).toBe(true);
    expect(queueTurn(state, 'down')).toBe(false);
    expect(state.queue).toHaveLength(2);

    step(state, firstFree);
    expect(state.dir).toEqual({ x: 0, y: -1 });
    step(state, firstFree);
    expect(state.dir).toEqual({ x: -1, y: 0 });
  });

  it('grows and scores when eating food', () => {
    const state = createState(firstFree);
    const head = state.snake[0];
    placeFoodAt(state, head.x + 1, head.y);

    const result = step(state, firstFree);
    expect(result.ate).toBe(true);
    expect(state.snake).toHaveLength(4);
    expect(state.score).toBe(10);
    expect(state.foodEaten).toBe(1);
  });

  it('dies against the wall', () => {
    const state = createState(firstFree);
    state.snake = [
      { x: COLS - 1, y: 5 },
      { x: COLS - 2, y: 5 },
      { x: COLS - 3, y: 5 },
    ];
    state.dir = { x: 1, y: 0 };

    const result = step(state, firstFree);
    expect(result.died).toBe(true);
    expect(state.alive).toBe(false);
  });

  it('dies by biting its own body', () => {
    const state = createState(firstFree);
    // 2x2 loop: moving down into the body segment.
    state.snake = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 4, y: 6 },
    ];
    state.dir = { x: 0, y: 1 };

    const result = step(state, firstFree);
    expect(result.died).toBe(true);
  });

  it('is allowed to move into the cell the tail is leaving', () => {
    const state = createState(firstFree);
    // Tail sits exactly where the head is about to move.
    state.snake = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
    ];
    state.dir = { x: 0, y: 1 };
    placeFoodAt(state, 10, 10);

    const result = step(state, firstFree);
    expect(result.died).toBe(false);
    expect(state.snake[0]).toEqual({ x: 5, y: 6 });
  });

  it('speeds up as the level rises but stays bounded', () => {
    expect(tickMsFor(0)).toBe(150);
    expect(tickMsFor(5)).toBe(138);
    expect(tickMsFor(200)).toBe(70);
  });

  it('keeps food inside the grid and off the snake', () => {
    const state = createState(firstFree);
    expect(state.food.x).toBeGreaterThanOrEqual(0);
    expect(state.food.x).toBeLessThan(COLS);
    expect(state.food.y).toBeGreaterThanOrEqual(0);
    expect(state.food.y).toBeLessThan(ROWS);
    const occupied = state.snake.some((s) => s.x === state.food.x && s.y === state.food.y);
    expect(occupied).toBe(false);
  });
});
