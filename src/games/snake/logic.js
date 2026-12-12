export const COLS = 20;
export const ROWS = 20;

export const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function levelFor(foodEaten) {
  return Math.floor(foodEaten / 5) + 1;
}

/** Faster every level, but never faster than one step per 70ms. */
export function tickMsFor(foodEaten) {
  return Math.max(70, 150 - (levelFor(foodEaten) - 1) * 12);
}

export function createState(random = Math.random) {
  const state = {
    snake: [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ],
    dir: DIRS.right,
    queue: [],
    food: null,
    foodEaten: 0,
    score: 0,
    alive: true,
  };
  state.food = spawnFood(state, random);
  return state;
}

export function spawnFood(state, random = Math.random) {
  const occupied = new Set(state.snake.map((segment) => `${segment.x},${segment.y}`));
  const free = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (!free.length) return null;
  return free[Math.floor(random() * free.length)];
}

/**
 * Turning is queued so two fast key presses within one tick are both honoured.
 * Reversing directly into your own neck is rejected.
 */
export function queueTurn(state, dirName) {
  const dir = DIRS[dirName];
  if (!dir || !state.alive) return false;

  const base = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
  if (base.x === -dir.x && base.y === -dir.y) return false;
  if (base.x === dir.x && base.y === dir.y) return false;
  if (state.queue.length >= 2) return false;

  state.queue.push(dir);
  return true;
}

export function step(state, random = Math.random) {
  if (!state.alive) return { ate: false, died: false, score: 0 };

  if (state.queue.length) state.dir = state.queue.shift();

  const head = state.snake[0];
  const next = { x: head.x + state.dir.x, y: head.y + state.dir.y };
  const hitsWall = next.x < 0 || next.y < 0 || next.x >= COLS || next.y >= ROWS;

  const eating = Boolean(state.food) && next.x === state.food.x && next.y === state.food.y;
  const body = eating ? state.snake : state.snake.slice(0, -1);
  const hitsSelf = body.some((segment) => segment.x === next.x && segment.y === next.y);

  if (hitsWall || hitsSelf) {
    state.alive = false;
    return { ate: false, died: true, score: 0 };
  }

  state.snake.unshift(next);

  if (eating) {
    state.foodEaten += 1;
    const gained = 10 * levelFor(state.foodEaten);
    state.score += gained;
    state.food = spawnFood(state, random);
    return { ate: true, died: false, score: gained };
  }

  state.snake.pop();
  return { ate: false, died: false, score: 0 };
}
