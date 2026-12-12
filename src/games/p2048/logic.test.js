import { describe, expect, it } from 'vitest';
import { SIZE, createState, hasMoves, maxTile, move, slide, spawn } from './logic.js';

const emptyCells = () => Array(SIZE * SIZE).fill(0);

describe('2048 logic', () => {
  it('slides and merges a row to the left', () => {
    const cells = emptyCells();
    cells[0] = 2;
    cells[1] = 2;
    cells[2] = 4;
    cells[3] = 4;

    const result = slide(cells, 'left');
    expect(result.cells.slice(0, 4)).toEqual([4, 8, 0, 0]);
    expect(result.gained).toBe(12);
    expect(result.moved).toBe(true);
  });

  it('does not merge the same tile twice in one move', () => {
    const cells = emptyCells();
    cells[0] = 2;
    cells[1] = 2;
    cells[2] = 2;
    cells[3] = 2;

    const result = slide(cells, 'left');
    expect(result.cells.slice(0, 4)).toEqual([4, 4, 0, 0]);
    expect(result.gained).toBe(8);
  });

  it('slides to the right mirroring the left result', () => {
    const cells = emptyCells();
    cells[0] = 2;
    cells[1] = 2;

    const result = slide(cells, 'right');
    expect(result.cells.slice(0, 4)).toEqual([0, 0, 0, 4]);
  });

  it('slides vertically', () => {
    const cells = emptyCells();
    cells[0] = 2; // top-left
    cells[4] = 2; // row 2, col 1? index 4 = row 1 col 0

    const result = slide(cells, 'up');
    expect(result.cells[0]).toBe(4);
    expect(result.cells[4]).toBe(0);

    const down = slide(cells, 'down');
    expect(down.cells[SIZE * (SIZE - 1)]).toBe(4);
  });

  it('reports no move when nothing can shift', () => {
    const cells = emptyCells();
    cells[0] = 2;
    const result = slide(cells, 'left');
    expect(result.moved).toBe(false);
  });

  it('spawns a 2 or 4 in an empty cell', () => {
    const state = { cells: emptyCells() };
    const added = spawn(state, () => 0);
    expect(added).not.toBeNull();
    expect([2, 4]).toContain(state.cells[added.index]);
  });

  it('detects available moves', () => {
    const filled = [
      2, 4, 2, 4,
      4, 2, 4, 2,
      2, 4, 2, 4,
      4, 2, 4, 2,
    ];
    expect(hasMoves(filled)).toBe(false);

    const mergeable = filled.slice();
    mergeable[15] = 4;
    mergeable[14] = 4;
    expect(hasMoves(mergeable)).toBe(true);
  });

  it('moves, scores and spawns a new tile', () => {
    const state = { cells: emptyCells(), score: 0, moves: 0, over: false, won: false };
    state.cells[0] = 2;
    state.cells[1] = 2;

    const result = move(state, 'left', () => 0);
    expect(result.moved).toBe(true);
    expect(state.score).toBe(4);
    expect(state.moves).toBe(1);
    expect(state.cells.filter(Boolean)).toHaveLength(2);
  });

  it('flags a win when 2048 appears', () => {
    const state = { cells: emptyCells(), score: 0, moves: 0, over: false, won: false };
    state.cells[0] = 1024;
    state.cells[1] = 1024;

    move(state, 'left', () => 0);
    expect(state.won).toBe(true);
  });

  it('starts with two tiles and reports the max tile', () => {
    const state = createState(() => 0);
    expect(state.cells.filter(Boolean)).toHaveLength(2);
    expect(maxTile(state.cells)).toBeGreaterThanOrEqual(2);
  });
});
