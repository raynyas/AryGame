import { describe, expect, it } from 'vitest';
import {
  COLS,
  ROWS,
  clearLines,
  collides,
  createState,
  emptyBoard,
  ghostY,
  gravityMs,
  hardDrop,
  matrixFor,
  move,
  rotate,
  rotateMatrix,
} from './logic.js';

const firstRandom = () => 0;

describe('tetris logic', () => {
  it('rotates a matrix four times back to the original shape', () => {
    const original = matrixFor('T', 0);
    let matrix = original;
    for (let i = 0; i < 4; i += 1) matrix = rotateMatrix(matrix, 1);
    expect(matrix).toEqual(original);
  });

  it('produces the expected T piece rotation', () => {
    expect(matrixFor('T', 1)).toEqual([
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ]);
  });

  it('detects walls and occupied cells', () => {
    const board = emptyBoard();
    const piece = { type: 'O', rotation: 0, x: 0, y: 0 };
    expect(collides(board, piece, -1, 0)).toBe(true);
    expect(collides(board, piece, 0, 0)).toBe(false);
    expect(collides(board, { ...piece, x: COLS - 2 }, 0, 0)).toBe(false);
    expect(collides(board, { ...piece, x: COLS - 1 }, 0, 0)).toBe(true);

    board[1][1] = 'T';
    expect(collides(board, piece, 1, 1)).toBe(true);
  });

  it('clears a full row and shifts the rows above down', () => {
    const state = { board: emptyBoard(), lines: 0, level: 1, score: 0 };
    state.board[ROWS - 1] = Array(COLS).fill('I');
    state.board[ROWS - 2][3] = 'T';

    const cleared = clearLines(state);
    expect(cleared).toBe(1);
    expect(state.board[ROWS - 1][3]).toBe('T');
    expect(state.board[ROWS - 1].filter(Boolean)).toHaveLength(1);
  });

  it('clears multiple rows at once', () => {
    const state = { board: emptyBoard() };
    state.board[ROWS - 1] = Array(COLS).fill('I');
    state.board[ROWS - 2] = Array(COLS).fill('J');
    expect(clearLines(state)).toBe(2);
  });

  it('drops a piece to the floor and scores distance', () => {
    const state = createState(firstRandom);
    const before = state.score;
    const { distance } = hardDrop(state, firstRandom);

    expect(distance).toBeGreaterThan(0);
    expect(state.score).toBe(before + distance * 2);

    const bottomRow = state.board[ROWS - 1].filter(Boolean);
    expect(bottomRow.length).toBeGreaterThan(0);
  });

  it('advances the level after ten cleared lines and multiplies score', () => {
    const state = createState(firstRandom);
    state.board = emptyBoard();
    for (let y = ROWS - 4; y < ROWS; y += 1) {
      for (let x = 0; x < COLS - 1; x += 1) state.board[y][x] = 'I';
    }
    // An I piece rotated vertical lands in the empty last column and clears four rows.
    state.current = { type: 'I', rotation: 1, x: COLS - 3, y: -2 };
    state.score = 0;
    state.lines = 6;

    const { cleared } = hardDrop(state, firstRandom);
    expect(cleared).toBe(4);
    expect(state.lines).toBe(10);
    expect(state.level).toBe(2);
    expect(state.score).toBeGreaterThanOrEqual(500 * 2);
  });

  it('locks the piece when it cannot move down', () => {
    const state = createState(firstRandom);
    state.board = emptyBoard();
    for (let x = 0; x < COLS; x += 1) state.board[ROWS - 1][x] = 'I';
    state.board[ROWS - 2][0] = 'O';
    state.current = { type: 'O', rotation: 0, x: 0, y: ROWS - 3 };

    expect(move(state, 0, 1)).toBe(false);
  });

  it('reports a ghost position at the landing spot', () => {
    const state = createState(firstRandom);
    state.board = emptyBoard();
    state.current = { type: 'O', rotation: 0, x: 3, y: 0 };
    expect(ghostY(state)).toBe(ROWS - 2);
  });

  it('speeds gravity up with level but keeps a floor', () => {
    expect(gravityMs(1)).toBe(800);
    expect(gravityMs(2)).toBe(735);
    expect(gravityMs(50)).toBe(90);
  });

  it('keeps rotation inside the board near the right wall', () => {
    const state = createState(firstRandom);
    state.board = emptyBoard();
    state.current = { type: 'T', rotation: 0, x: COLS - 3, y: 5 };
    expect(rotate(state, 1)).toBe(true);
    expect(state.current.x + 2).toBeLessThan(COLS);
  });
});
