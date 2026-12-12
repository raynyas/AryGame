import { describe, expect, it } from 'vitest';
import {
  LEVELS,
  MAX_LEVEL,
  buildDeck,
  computeScore,
  createState,
  flip,
  resetFlip,
} from './logic.js';

/** Cards designed so tests control exactly which symbols are where. */
function stateWithDeck(symbols) {
  return {
    level: 0,
    conf: { pairs: symbols.length / 2, columns: 4 },
    cards: symbols.map((symbol, index) => ({ id: index, symbol, matched: false })),
    flipped: [],
    moves: 0,
    matched: 0,
    done: false,
  };
}

describe('memory logic', () => {
  it('builds a deck with every symbol appearing exactly twice', () => {
    const deck = buildDeck(8);
    expect(deck).toHaveLength(16);

    const counts = new Map();
    for (const card of deck) {
      counts.set(card.symbol, (counts.get(card.symbol) ?? 0) + 1);
    }
    expect(counts.size).toBe(8);
    expect([...counts.values()].every((count) => count === 2)).toBe(true);
  });

  it('never returns duplicate symbols within one deck', () => {
    const deck = buildDeck(12);
    const symbols = new Set(deck.map((card) => card.symbol));
    expect(symbols.size).toBe(12);
  });

  it('starts each level with the right board size', () => {
    for (let level = 0; level <= MAX_LEVEL; level += 1) {
      const state = createState(level);
      expect(state.cards).toHaveLength(LEVELS[level].pairs * 2);
      expect(state.level).toBe(level);
    }
  });

  it('counts one move when two cards are turned', () => {
    const state = stateWithDeck(['A', 'B', 'A', 'B']);
    flip(state, 0);
    expect(state.moves).toBe(0);
    const result = flip(state, 3);
    expect(result.waiting).toBe(true);
    expect(state.moves).toBe(1);
  });

  it('marks a matching pair and clears the flipped slots', () => {
    const state = stateWithDeck(['A', 'B', 'A', 'B']);
    flip(state, 0);
    const result = flip(state, 2);

    expect(result.pair).toBe(true);
    expect(state.cards[0].matched).toBe(true);
    expect(state.cards[2].matched).toBe(true);
    expect(state.flipped).toEqual([]);
    expect(state.matched).toBe(1);
  });

  it('keeps mismatched cards open until resetFlip is called', () => {
    const state = stateWithDeck(['A', 'B', 'A', 'B']);
    flip(state, 0);
    flip(state, 1);

    expect(state.flipped).toHaveLength(2);
    expect(state.cards[0].matched).toBe(false);

    // A third card cannot be opened while two are pending.
    expect(flip(state, 2).ok).toBe(false);

    resetFlip(state);
    expect(state.flipped).toEqual([]);
    expect(flip(state, 2).ok).toBe(true);
  });

  it('does not flip the same card twice or already matched cards', () => {
    const state = stateWithDeck(['A', 'A', 'B', 'B']);
    flip(state, 0);
    expect(flip(state, 0).ok).toBe(false);
    flip(state, 1);

    expect(flip(state, 0).ok).toBe(false);
  });

  it('finishes when every pair is matched', () => {
    const state = stateWithDeck(['A', 'A', 'B', 'B']);
    flip(state, 0);
    flip(state, 1);
    expect(state.done).toBe(false);

    flip(state, 2);
    const result = flip(state, 3);
    expect(result.done).toBe(true);
    expect(state.done).toBe(true);
  });

  it('rewards fewer moves and faster finishes', () => {
    const state = stateWithDeck(['A', 'A']);
    state.conf = { pairs: 8, columns: 4 };

    state.moves = 8;
    const perfect = computeScore(state, 10);

    state.moves = 20;
    const messy = computeScore(state, 10);
    expect(perfect).toBeGreaterThan(messy);

    state.moves = 8;
    const slow = computeScore(state, 200);
    expect(perfect).toBeGreaterThan(slow);
  });
});
