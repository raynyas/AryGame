const BRICK_VARS = [
  '--c-brick-1',
  '--c-brick-2',
  '--c-brick-3',
  '--c-brick-4',
  '--c-brick-5',
  '--c-brick-6',
  '--c-brick-7',
];

const TETROMINO_VARS = {
  I: '--c-tetro-i',
  J: '--c-tetro-j',
  L: '--c-tetro-l',
  O: '--c-tetro-o',
  S: '--c-tetro-s',
  T: '--c-tetro-t',
  Z: '--c-tetro-z',
};

/**
 * Canvas colours mirror the CSS theme tokens. Game code reads these fields on
 * every frame, so mutating the object in place lets a theme switch repaint
 * without recreating the game.
 */
export const palette = {
  board: '#ffffff',
  boardAlt: '#f4f4f5',
  grid: '#e9e9ec',
  ink: '#09090b',
  inkSoft: '#52525b',
  inkFaint: '#71717a',
  line: '#e4e4e7',
  lineStrong: '#d4d4d8',
  accent: '#0f766e',
  accentInk: '#115e59',
  accentSoft: '#e6f5f3',
  warm: '#b45309',
  danger: '#b91c1c',
  onSolid: '#ffffff',
  brick: ['#18181b', '#0f766e', '#0284c7', '#2563eb', '#d97706', '#dc2626', '#52525b'],
  tetromino: {
    I: '#0891b2',
    J: '#2563eb',
    L: '#ea580c',
    O: '#ca8a04',
    S: '#0f766e',
    T: '#7c3aed',
    Z: '#dc2626',
  },
  snake: {
    head: '#115e59',
    body: '#0f766e',
    alt: '#14897f',
    food: '#b45309',
    eye: '#ffffff',
  },
};

function readToken(name, fallback) {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** Re-reads the active theme tokens into the shared palette object. */
export function syncPalette() {
  palette.board = readToken('--c-board', palette.board);
  palette.boardAlt = readToken('--c-board-alt', palette.boardAlt);
  palette.grid = readToken('--c-grid', palette.grid);
  palette.onSolid = readToken('--c-on-solid', palette.onSolid);

  palette.ink = readToken('--ink', palette.ink);
  palette.inkSoft = readToken('--ink-soft', palette.inkSoft);
  palette.inkFaint = readToken('--ink-faint', palette.inkFaint);
  palette.line = readToken('--line', palette.line);
  palette.lineStrong = readToken('--line-strong', palette.lineStrong);
  palette.accent = readToken('--accent', palette.accent);
  palette.accentInk = readToken('--accent-ink', palette.accentInk);
  palette.accentSoft = readToken('--accent-soft', palette.accentSoft);
  palette.warm = readToken('--warm', palette.warm);
  palette.danger = readToken('--danger', palette.danger);

  palette.brick = BRICK_VARS.map((name, index) => readToken(name, palette.brick[index]));

  const tetromino = {};
  for (const [type, name] of Object.entries(TETROMINO_VARS)) {
    tetromino[type] = readToken(name, palette.tetromino[type]);
  }
  palette.tetromino = tetromino;

  palette.snake = {
    head: readToken('--c-snake-head', palette.snake.head),
    body: readToken('--c-snake-body', palette.snake.body),
    alt: readToken('--c-snake-alt', palette.snake.alt),
    food: readToken('--c-food', palette.snake.food),
    eye: readToken('--c-snake-eye', palette.snake.eye),
  };

  return palette;
}
