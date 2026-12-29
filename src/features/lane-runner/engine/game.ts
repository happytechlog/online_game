import {
  COIN_POINTS,
  FAST_DROP_SPEED,
  GRAVITY,
  HIGH_BARRIER_BOTTOM,
  JUMP_BUFFER_TICKS,
  JUMP_SPEED,
  LANE_CHANGE_TICKS,
  LANE_COUNT,
  LANE_WIDTH,
  LOW_BARRIER_TOP,
  OBSTACLE_REACH,
  PLAYER_HALF_DEPTH,
  SLIDE_TICKS,
  SLIDING_HEIGHT,
  STANDING_HEIGHT,
  TICK_SECONDS,
} from "./constants.ts";
import { createTrack, speedAt, updateTrack } from "./track.ts";
import type { Coin, Obstacle, RunnerAction, RunnerState } from "./types.ts";

const COIN_REACH = { side: 1.2, ahead: 0.8, height: 1.15 };
/** Height of the character's middle above its feet, used to reach coins. */
const BODY_CENTER = 0.9;

export function createRun(seed: number): RunnerState {
  return {
    status: "running",
    tick: 0,
    distance: 0,
    targetLane: 1,
    lanePosition: 1,
    height: 0,
    verticalSpeed: 0,
    slideTicks: 0,
    jumpBufferTicks: 0,
    slideOnLanding: false,
    coinCount: 0,
    crashedInto: null,
    track: updateTrack(createTrack(seed), 0),
  };
}

export function getScore(state: RunnerState): number {
  return Math.floor(state.distance) + state.coinCount * COIN_POINTS;
}

export function isAirborne(state: RunnerState): boolean {
  return state.height > 0 || state.verticalSpeed > 0;
}

/** Advances one fixed step. Actions apply in order before anything moves. */
export function stepRun(
  state: RunnerState,
  actions: readonly RunnerAction[] = [],
): RunnerState {
  if (state.status === "crashed") return state;

  const next: RunnerState = { ...state, tick: state.tick + 1 };
  for (const action of actions) applyAction(next, action);
  moveSideways(next);
  moveVertically(next);
  next.distance += speedAt(state.distance) * TICK_SECONDS;

  collectCoins(next, state.distance);
  const hit = next.track.obstacles.find((obstacle) =>
    touches(next, state.distance, obstacle),
  );
  if (hit) {
    next.status = "crashed";
    next.crashedInto = hit.kind;
    return next;
  }
  next.track = updateTrack(next.track, next.distance);
  return next;
}

// The helpers below change only the fresh copy made by stepRun.

function applyAction(run: RunnerState, action: RunnerAction) {
  if (action === "left") run.targetLane = Math.max(0, run.targetLane - 1);
  else if (action === "right") {
    run.targetLane = Math.min(LANE_COUNT - 1, run.targetLane + 1);
  } else if (action === "jump") {
    if (isAirborne(run)) {
      run.jumpBufferTicks = JUMP_BUFFER_TICKS;
      run.slideOnLanding = false;
    } else startJump(run);
  } else if (isAirborne(run)) {
    run.verticalSpeed = -FAST_DROP_SPEED;
    run.slideOnLanding = true;
    run.jumpBufferTicks = 0;
  } else run.slideTicks = SLIDE_TICKS;
}

function startJump(run: RunnerState) {
  run.verticalSpeed = JUMP_SPEED;
  run.slideTicks = 0;
  run.jumpBufferTicks = 0;
}

function moveSideways(run: RunnerState) {
  const remaining = run.targetLane - run.lanePosition;
  const step = 1 / LANE_CHANGE_TICKS;
  run.lanePosition =
    Math.abs(remaining) <= step + 1e-9
      ? run.targetLane
      : run.lanePosition + Math.sign(remaining) * step;
}

function moveVertically(run: RunnerState) {
  if (!isAirborne(run)) {
    if (run.slideTicks > 0) run.slideTicks -= 1;
    return;
  }
  run.height +=
    run.verticalSpeed * TICK_SECONDS - (GRAVITY * TICK_SECONDS ** 2) / 2;
  run.verticalSpeed -= GRAVITY * TICK_SECONDS;
  if (run.height <= 0) {
    run.height = 0;
    run.verticalSpeed = 0;
    if (run.jumpBufferTicks > 0) startJump(run);
    else if (run.slideOnLanding) run.slideTicks = SLIDE_TICKS;
    run.slideOnLanding = false;
  }
  if (run.jumpBufferTicks > 0) run.jumpBufferTicks -= 1;
}

function sideDistance(run: RunnerState, lane: number): number {
  return Math.abs(run.lanePosition - lane) * LANE_WIDTH;
}

function collectCoins(run: RunnerState, previousDistance: number) {
  const isCollected = (coin: Coin) =>
    coin.distance >= previousDistance - COIN_REACH.ahead &&
    coin.distance <= run.distance + COIN_REACH.ahead &&
    sideDistance(run, coin.lane) < COIN_REACH.side &&
    Math.abs(coin.height - run.height - BODY_CENTER) < COIN_REACH.height;
  const coins = run.track.coins.filter((coin) => !isCollected(coin));
  const collected = run.track.coins.length - coins.length;
  if (collected === 0) return;
  run.coinCount += collected;
  run.track = { ...run.track, coins };
}

function touches(
  run: RunnerState,
  previousDistance: number,
  obstacle: Obstacle,
): boolean {
  if (
    run.distance + PLAYER_HALF_DEPTH < obstacle.start ||
    previousDistance - PLAYER_HALF_DEPTH > obstacle.end ||
    sideDistance(run, obstacle.lane) >= OBSTACLE_REACH
  ) {
    return false;
  }
  if (obstacle.kind === "low") return run.height < LOW_BARRIER_TOP;
  if (obstacle.kind === "high") {
    const body = run.slideTicks > 0 ? SLIDING_HEIGHT : STANDING_HEIGHT;
    return run.height + body > HIGH_BARRIER_BOTTOM;
  }
  return true;
}
