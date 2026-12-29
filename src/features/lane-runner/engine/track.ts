import {
  BARRIER_LENGTH,
  BUS_LENGTH,
  FIRST_ROW_DISTANCE,
  GENERATE_AHEAD,
  GRAVITY,
  JUMP_SECONDS,
  KEEP_BEHIND,
  LANE_COUNT,
  MAX_SPEED,
  METERS_PER_SPEED_STEP,
  NARROWEST_GAP_SECONDS,
  START_SPEED,
  WIDEST_GAP_SECONDS,
} from "./constants.ts";
import type { Coin, Obstacle, ObstacleKind, Track } from "./types.ts";

type Cell = ObstacleKind | "open";

const COINS_PER_GROUP = 5;
const COIN_SPACING = 2.4;
const COIN_HEIGHT = 0.9;
const COIN_GROUP_CHANCE = 0.65;
/** The first rows use fewer buses while the player learns the controls. */
const EASY_ROWS = 2;

export function speedAt(distance: number): number {
  return Math.min(MAX_SPEED, START_SPEED + distance / METERS_PER_SPEED_STEP);
}

/** Free road after a row that ends at `distance`, in meters. */
export function rowGapAt(distance: number): number {
  const speed = speedAt(distance);
  const progress = (speed - START_SPEED) / (MAX_SPEED - START_SPEED);
  const seconds =
    WIDEST_GAP_SECONDS -
    (WIDEST_GAP_SECONDS - NARROWEST_GAP_SECONDS) * progress;
  // The runner keeps accelerating inside the gap, so measure with the exit speed.
  return seconds * speedAt(distance + seconds * speed);
}

export function createTrack(seed: number): Track {
  return {
    obstacles: [],
    coins: [],
    nextRowAt: FIRST_ROW_DISTANCE,
    rowCount: 0,
    nextId: 1,
    randomState: seed >>> 0,
  };
}

/** Adds rows ahead of the runner and drops what is far behind. */
export function updateTrack(track: Track, distance: number): Track {
  let next = track;
  while (next.nextRowAt < distance + GENERATE_AHEAD) next = addRow(next);

  const behind = distance - KEEP_BEHIND;
  const hasOld =
    next.obstacles.some(({ end }) => end < behind) ||
    next.coins.some((coin) => coin.distance < behind);
  if (!hasOld) return next;
  return {
    ...next,
    obstacles: next.obstacles.filter(({ end }) => end >= behind),
    coins: next.coins.filter((coin) => coin.distance >= behind),
  };
}

function addRow(track: Track): Track {
  let randomState = track.randomState;
  let nextId = track.nextId;
  // Mulberry32, with its state kept in the track.
  const random = () => {
    randomState = (randomState + 0x6d2b79f5) >>> 0;
    let value = randomState;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x1_0000_0000;
  };

  const start = track.nextRowAt;
  const safeLane = Math.floor(random() * LANE_COUNT);
  const cells: Cell[] = Array.from({ length: LANE_COUNT }, (_, lane) => {
    const roll = random();
    if (lane === safeLane) {
      return roll < 0.3 ? "open" : roll < 0.65 ? "low" : "high";
    }
    const busChance = track.rowCount < EASY_ROWS ? 0.25 : 0.6;
    if (roll < busChance) return "bus";
    const rest = (roll - busChance) / (1 - busChance);
    return rest < 0.35 ? "low" : rest < 0.7 ? "high" : "open";
  });
  if (!cells.some((cell) => cell !== "open")) {
    cells[(safeLane + 1) % LANE_COUNT] = "bus";
  }

  const obstacles: Obstacle[] = [];
  let end = start + BARRIER_LENGTH;
  cells.forEach((kind, lane) => {
    if (kind === "open") return;
    const length = kind === "bus" ? BUS_LENGTH : BARRIER_LENGTH;
    obstacles.push({ id: nextId++, kind, lane, start, end: start + length });
    end = Math.max(end, start + length);
  });

  const coins: Coin[] = [];
  if (random() < COIN_GROUP_CHANCE) {
    for (let index = 0; index < COINS_PER_GROUP; index += 1) {
      coins.push({
        id: nextId++,
        lane: safeLane,
        ...(cells[safeLane] === "low"
          ? getArcCoin(start, index)
          : { distance: start - 3 - index * COIN_SPACING, height: COIN_HEIGHT }),
      });
    }
  }

  return {
    obstacles: [...track.obstacles, ...obstacles],
    coins: [...track.coins, ...coins],
    nextRowAt: end + rowGapAt(end),
    rowCount: track.rowCount + 1,
    nextId,
    randomState,
  };
}

/** Follows the path of a jump whose peak is above the barrier. */
function getArcCoin(barrier: number, index: number) {
  const seconds = (index - (COINS_PER_GROUP - 1) / 2) * (JUMP_SECONDS / 6);
  const peak = (GRAVITY * JUMP_SECONDS ** 2) / 8;
  return {
    distance: barrier + BARRIER_LENGTH / 2 + seconds * speedAt(barrier),
    height: COIN_HEIGHT + peak - (GRAVITY * seconds ** 2) / 2,
  };
}
