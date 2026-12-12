export const COLS = 10;
export const ROWS = 20;
export const TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

const BASE = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
};

const KICKS = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [-2, 0],
  [2, 0],
  [0, -1],
  [-1, -1],
  [1, -1],
];

const LINE_SCORE = [0, 100, 300, 500, 800];

export function rotateMatrix(matrix, direction = 1) {
  const size = matrix.length;
  const out = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (direction > 0) out[x][size - 1 - y] = matrix[y][x];
      else out[size - 1 - x][y] = matrix[y][x];
    }
  }
  return out;
}

export function matrixFor(type, rotation = 0) {
  let matrix = BASE[type].map((row) => row.slice());
  const turns = ((rotation % 4) + 4) % 4;
  for (let i = 0; i < turns; i += 1) matrix = rotateMatrix(matrix, 1);
  return matrix;
}

export function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function createBag(random = Math.random) {
  const bag = [...TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function fillQueue(state, random) {
  while (state.queue.length < 7) state.queue.push(...createBag(random));
}

export function collides(board, piece, dx = 0, dy = 0, matrix = matrixFor(piece.type, piece.rotation)) {
  const size = matrix.length;
  for (let cy = 0; cy < size; cy += 1) {
    for (let cx = 0; cx < size; cx += 1) {
      if (!matrix[cy][cx]) continue;

      const x = piece.x + cx + dx;
      const y = piece.y + cy + dy;

      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y >= 0 && board[y][x]) return true;
    }
  }
  return false;
}

export function spawn(state, random = Math.random) {
  fillQueue(state, random);
  const type = state.queue.shift();
  const matrix = matrixFor(type, 0);

  state.current = {
    type,
    rotation: 0,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: 0,
  };

  if (collides(state.board, state.current)) state.alive = false;
  return state.current;
}

export function createState(random = Math.random) {
  const state = {
    board: emptyBoard(),
    queue: [],
    current: null,
    score: 0,
    lines: 0,
    level: 1,
    alive: true,
  };
  fillQueue(state, random);
  spawn(state, random);
  return state;
}

export function move(state, dx, dy) {
  if (!state.current || !state.alive) return false;
  if (collides(state.board, state.current, dx, dy)) return false;
  state.current.x += dx;
  state.current.y += dy;
  return true;
}

export function rotate(state, direction = 1) {
  if (!state.current || !state.alive) return false;

  const rotation = (state.current.rotation + (direction > 0 ? 1 : 3)) % 4;
  const matrix = matrixFor(state.current.type, rotation);

  for (const [dx, dy] of KICKS) {
    if (!collides(state.board, state.current, dx, dy, matrix)) {
      state.current.rotation = rotation;
      state.current.x += dx;
      state.current.y += dy;
      return true;
    }
  }
  return false;
}

export function clearLines(state) {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (state.board[y].every(Boolean)) {
      state.board.splice(y, 1);
      state.board.unshift(Array(COLS).fill(null));
      cleared += 1;
      y += 1;
    }
  }
  return cleared;
}

export function lock(state, random = Math.random) {
  if (!state.current) return { cleared: 0, gameOver: !state.alive };

  const matrix = matrixFor(state.current.type, state.current.rotation);
  const { x, y, type } = state.current;
  const size = matrix.length;

  for (let cy = 0; cy < size; cy += 1) {
    for (let cx = 0; cx < size; cx += 1) {
      if (!matrix[cy][cx]) continue;
      const bx = x + cx;
      const by = y + cy;
      if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS) {
        state.board[by][bx] = type;
      }
    }
  }

  const cleared = clearLines(state);
  if (cleared > 0) {
    state.lines += cleared;
    state.level = Math.floor(state.lines / 10) + 1;
    state.score += (LINE_SCORE[cleared] || 800) * state.level;
  }

  state.current = null;
  spawn(state, random);

  return { cleared, gameOver: !state.alive };
}

export function softDrop(state, random = Math.random) {
  if (!state.current || !state.alive) return { dropped: false, cleared: 0, gameOver: !state.alive };
  if (move(state, 0, 1)) {
    state.score += 1;
    return { dropped: true, cleared: 0, gameOver: false };
  }
  return { dropped: false, ...lock(state, random) };
}

export function hardDrop(state, random = Math.random) {
  if (!state.current || !state.alive) return { distance: 0, cleared: 0, gameOver: !state.alive };

  let distance = 0;
  while (move(state, 0, 1)) distance += 1;
  state.score += distance * 2;

  return { distance, ...lock(state, random) };
}

export function ghostY(state) {
  if (!state.current || !state.alive) return 0;
  let dy = 0;
  while (!collides(state.board, state.current, 0, dy + 1)) dy += 1;
  return state.current.y + dy;
}

export function gravityMs(level) {
  return Math.max(90, 800 - (level - 1) * 65);
}
