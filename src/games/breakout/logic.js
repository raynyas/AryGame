export const WIDTH = 480;
export const HEIGHT = 560;

export const PADDLE_WIDTH = 88;
export const PADDLE_HEIGHT = 12;
export const PADDLE_Y = HEIGHT - 36;
export const BALL_RADIUS = 7;

export const BRICK_COLS = 8;
export const BRICK_HEIGHT = 18;
export const BRICK_GAP = 6;
export const BRICK_TOP = 64;
export const BRICK_SIDE = 22;
export const MAX_BRICK_ROWS = 7;
export const MAX_BALL_SPEED = 560;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function buildBricks(level) {
  const rows = Math.min(3 + level, MAX_BRICK_ROWS);
  const width = (WIDTH - BRICK_SIDE * 2 - BRICK_GAP * (BRICK_COLS - 1)) / BRICK_COLS;
  const bricks = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < BRICK_COLS; col += 1) {
      const hp = level >= 3 && row === 0 ? 2 : 1;
      bricks.push({
        x: BRICK_SIDE + col * (width + BRICK_GAP),
        y: BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP),
        w: width,
        h: BRICK_HEIGHT,
        hp,
        maxHp: hp,
        row,
        alive: true,
      });
    }
  }
  return bricks;
}

export function createState(level = 1) {
  const speed = Math.min(420, 260 + level * 24);
  return {
    level,
    paddle: { x: WIDTH / 2 - PADDLE_WIDTH / 2, y: PADDLE_Y, w: PADDLE_WIDTH, h: PADDLE_HEIGHT, speed: 440 },
    ball: {
      x: WIDTH / 2,
      y: PADDLE_Y - BALL_RADIUS - 2,
      r: BALL_RADIUS,
      vx: 0,
      vy: 0,
      speed,
      launched: false,
    },
    bricks: buildBricks(level),
    lives: 3,
    score: 0,
    over: false,
    cleared: false,
  };
}

export function followPaddle(state) {
  const { paddle, ball } = state;
  if (ball.launched) return;
  ball.x = paddle.x + paddle.w / 2;
  ball.y = paddle.y - ball.r - 2;
}

export function setPaddleCenter(state, ratio) {
  const { paddle } = state;
  paddle.x = clamp(ratio * WIDTH - paddle.w / 2, 0, WIDTH - paddle.w);
  followPaddle(state);
}

export function movePaddle(state, direction, dt) {
  const { paddle } = state;
  paddle.x = clamp(paddle.x + direction * paddle.speed * dt, 0, WIDTH - paddle.w);
  followPaddle(state);
}

export function launch(state, random = Math.random) {
  const { ball } = state;
  if (state.over || ball.launched) return false;

  ball.launched = true;
  const angle = -Math.PI / 2 + (random() * 0.7 - 0.35);
  ball.vx = Math.cos(angle) * ball.speed;
  ball.vy = Math.sin(angle) * ball.speed;
  return true;
}

function resetBall(state) {
  const { paddle, ball } = state;
  ball.x = paddle.x + paddle.w / 2;
  ball.y = paddle.y - ball.r - 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.launched = false;
}

function hitBrick(state, brick, ball, events) {
  brick.hp -= 1;
  events.brickHits += 1;

  const overlapLeft = ball.x + ball.r - brick.x;
  const overlapRight = brick.x + brick.w - (ball.x - ball.r);
  const overlapTop = ball.y + ball.r - brick.y;
  const overlapBottom = brick.y + brick.h - (ball.y - ball.r);
  const overlapX = Math.min(overlapLeft, overlapRight);
  const overlapY = Math.min(overlapTop, overlapBottom);

  if (overlapX < overlapY) {
    ball.vx *= -1;
    ball.x += overlapLeft < overlapRight ? -overlapX : overlapX;
  } else {
    ball.vy *= -1;
    ball.y += overlapTop < overlapBottom ? -overlapY : overlapY;
  }

  if (brick.hp <= 0) {
    brick.alive = false;
    state.score += 10 * state.level * brick.maxHp;
    events.broken += 1;
  }
}

function moveBall(state, dt, events) {
  const { ball, paddle } = state;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x - ball.r < 0) {
    ball.x = ball.r;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x + ball.r > WIDTH) {
    ball.x = WIDTH - ball.r;
    ball.vx = -Math.abs(ball.vx);
  }

  if (ball.y - ball.r < 0) {
    ball.y = ball.r;
    ball.vy = Math.abs(ball.vy);
  }

  const onPaddleLine = ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h;
  const withinPaddle = ball.x >= paddle.x - ball.r && ball.x <= paddle.x + paddle.w + ball.r;

  if (ball.vy > 0 && onPaddleLine && withinPaddle) {
    ball.y = paddle.y - ball.r;
    const offset = clamp((ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), -1, 1);
    const angle = offset * 1.05;
    const speed = Math.min(MAX_BALL_SPEED, Math.hypot(ball.vx, ball.vy) * 1.02);
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
    events.paddleHit = true;
  }

  for (const brick of state.bricks) {
    if (!brick.alive) continue;
    const intersects =
      ball.x + ball.r > brick.x &&
      ball.x - ball.r < brick.x + brick.w &&
      ball.y + ball.r > brick.y &&
      ball.y - ball.r < brick.y + brick.h;
    if (!intersects) continue;

    hitBrick(state, brick, ball, events);
    break;
  }

  if (ball.y - ball.r > HEIGHT) {
    state.lives -= 1;
    events.lostLife = true;

    if (state.lives <= 0) {
      state.over = true;
      events.gameOver = true;
      ball.launched = false;
      return;
    }

    resetBall(state);
    followPaddle(state);
  }
}

/**
 * Advances the ball with sub-stepping so it cannot tunnel through bricks at
 * high speed. Returns the events that happened this frame.
 */
export function advance(state, dt, events = {}) {
  events.paddleHit = false;
  events.brickHits = 0;
  events.broken = 0;
  events.lostLife = false;
  events.cleared = false;
  events.gameOver = false;

  if (state.over || !state.ball.launched) return events;

  const { ball } = state;
  const travel = Math.hypot(ball.vx, ball.vy) * dt;
  const steps = Math.max(1, Math.min(16, Math.ceil(travel / 5)));
  const stepDt = dt / steps;

  for (let i = 0; i < steps; i += 1) {
    if (!ball.launched || state.over) break;
    moveBall(state, stepDt, events);
  }

  if (!state.over && state.bricks.every((brick) => !brick.alive)) {
    state.cleared = true;
    events.cleared = true;
  }

  return events;
}

export function remainingBricks(state) {
  return state.bricks.filter((brick) => brick.alive).length;
}
