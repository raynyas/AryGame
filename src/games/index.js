import { createGame as createBreakout, meta as breakoutMeta } from './breakout/index.js';
import { createGame as createMemory, meta as memoryMeta } from './memory/index.js';
import { createGame as create2048, meta as meta2048 } from './p2048/index.js';
import { createGame as createShooter, meta as shooterMeta } from './shooter/index.js';
import { createGame as createSnake, meta as snakeMeta } from './snake/index.js';
import { createGame as createTetris, meta as tetrisMeta } from './tetris/index.js';

export const games = [
  { meta: snakeMeta, createGame: createSnake },
  { meta: tetrisMeta, createGame: createTetris },
  { meta: breakoutMeta, createGame: createBreakout },
  { meta: shooterMeta, createGame: createShooter },
  { meta: meta2048, createGame: create2048 },
  { meta: memoryMeta, createGame: createMemory },
];

export function getGame(id) {
  return games.find((game) => game.meta.id === id) || null;
}
