export const SIZE = 4;
export const TARGET = 2048;

export function createState(random = Math.random) {
  const state = {
    cells: Array(SIZE * SIZE).fill(0),
    score: 0,
    moves: 0,
    over: false,
    won: false,
  };
  spawn(state, random);
  spawn(state, random);
  return state;
}

export function spawn(state, random = Math.random) {
  const empty = [];
  state.cells.forEach((value, index) => {
    if (!value) empty.push(index);
  });
  if (!empty.length) return null;

  const index = empty[Math.floor(random() * empty.length)];
  const value = random() < 0.9 ? 2 : 4;
  state.cells[index] = value;
  return { index, value };
}

/** Cell indexes for each line, ordered from the direction we slide towards. */
export function lineIndexes(direction) {
  const lines = [];
  for (let line = 0; line < SIZE; line += 1) {
    const indexes = [];
    for (let step = 0; step < SIZE; step += 1) {
      if (direction === 'left') indexes.push(line * SIZE + step);
      else if (direction === 'right') indexes.push(line * SIZE + (SIZE - 1 - step));
      else if (direction === 'up') indexes.push(step * SIZE + line);
      else indexes.push((SIZE - 1 - step) * SIZE + line);
    }
    lines.push(indexes);
  }
  return lines;
}

export function slide(cells, direction) {
  const next = cells.slice();
  const merged = [];
  let gained = 0;
  let moved = false;

  for (const indexes of lineIndexes(direction)) {
    const values = indexes.map((index) => cells[index]).filter(Boolean);
    const result = [];

    for (let i = 0; i < values.length; i += 1) {
      if (i + 1 < values.length && values[i] === values[i + 1]) {
        const value = values[i] * 2;
        result.push(value);
        gained += value;
        merged.push(indexes[result.length - 1]);
        i += 1;
      } else {
        result.push(values[i]);
      }
    }

    while (result.length < SIZE) result.push(0);

    indexes.forEach((cellIndex, position) => {
      if (next[cellIndex] !== result[position]) moved = true;
      next[cellIndex] = result[position];
    });
  }

  return { cells: next, moved, gained, merged };
}

export function hasMoves(cells) {
  if (cells.includes(0)) return true;

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const value = cells[y * SIZE + x];
      if (x + 1 < SIZE && cells[y * SIZE + x + 1] === value) return true;
      if (y + 1 < SIZE && cells[(y + 1) * SIZE + x] === value) return true;
    }
  }
  return false;
}

export function maxTile(cells) {
  return cells.reduce((max, value) => (value > max ? value : max), 0);
}

export function move(state, direction, random = Math.random) {
  const result = slide(state.cells, direction);
  if (!result.moved) return { moved: false, gained: 0, merged: [], added: null };

  state.cells = result.cells;
  state.score += result.gained;
  state.moves += 1;

  const added = spawn(state, random);
  if (state.cells.includes(TARGET)) state.won = true;
  state.over = !hasMoves(state.cells);

  return {
    moved: true,
    gained: result.gained,
    merged: result.merged,
    added,
  };
}
