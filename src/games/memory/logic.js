export const SYMBOLS = ['◆', '●', '▲', '■', '★', '✚', '❖', '✦', '◐', '◑', '♣', '♥'];

export const LEVELS = [
  { pairs: 8, columns: 4 },
  { pairs: 10, columns: 4 },
  { pairs: 12, columns: 4 },
];

export const MAX_LEVEL = LEVELS.length - 1;

export function shuffle(items, random = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sample(items, count, random = Math.random) {
  const pool = [...items];
  const chosen = [];
  while (chosen.length < count && pool.length) {
    chosen.push(...pool.splice(Math.floor(random() * pool.length), 1));
  }
  return chosen;
}

export function buildDeck(pairs, random = Math.random) {
  const symbols = sample(SYMBOLS, pairs, random);
  const cards = [];

  symbols.forEach((symbol, pairIndex) => {
    cards.push({ id: pairIndex * 2, symbol, matched: false });
    cards.push({ id: pairIndex * 2 + 1, symbol, matched: false });
  });

  return shuffle(cards, random);
}

export function createState(level = 0, random = Math.random) {
  const safeLevel = Math.max(0, Math.min(level, MAX_LEVEL));
  const conf = LEVELS[safeLevel];

  return {
    level: safeLevel,
    conf,
    cards: buildDeck(conf.pairs, random),
    flipped: [],
    moves: 0,
    matched: 0,
    done: false,
  };
}

export function flip(state, index) {
  const card = state.cards[index];
  if (!card || card.matched || state.done) return { ok: false };
  if (state.flipped.includes(index)) return { ok: false };
  if (state.flipped.length >= 2) return { ok: false };

  state.flipped.push(index);

  if (state.flipped.length === 1) {
    return { ok: true, pair: false, waiting: false, indexes: [index] };
  }

  state.moves += 1;
  const [first, second] = state.flipped;

  if (state.cards[first].symbol === state.cards[second].symbol) {
    state.cards[first].matched = true;
    state.cards[second].matched = true;
    state.matched += 1;
    state.flipped = [];
    state.done = state.matched === state.conf.pairs;
    return { ok: true, pair: true, waiting: false, indexes: [first, second], done: state.done };
  }

  return { ok: true, pair: false, waiting: true, indexes: [first, second] };
}

export function resetFlip(state) {
  state.flipped = [];
}

export function computeScore(state, elapsedSeconds) {
  const base = state.conf.pairs * 100;
  const moveBonus = Math.max(0, state.conf.pairs * 2 - state.moves) * 25;
  const timeBonus = Math.max(0, 120 - Math.floor(elapsedSeconds)) * 2;
  return base + moveBonus + timeBonus;
}
