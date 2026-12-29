export type RunnerAction = "left" | "right" | "jump" | "slide";
export type ObstacleKind = "low" | "high" | "bus";

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  lane: number;
  /** Distance from the start to the near edge, in meters. */
  start: number;
  end: number;
}

export interface Coin {
  id: number;
  lane: number;
  distance: number;
  height: number;
}

export interface Track {
  obstacles: readonly Obstacle[];
  coins: readonly Coin[];
  /** Where the next obstacle row begins. */
  nextRowAt: number;
  rowCount: number;
  nextId: number;
  randomState: number;
}

export interface RunnerState {
  status: "running" | "crashed";
  tick: number;
  distance: number;
  /** Lane being moved to: 0 left, 1 middle, 2 right. */
  targetLane: number;
  /** Actual position in lane units, fractional during a lane change. */
  lanePosition: number;
  height: number;
  verticalSpeed: number;
  slideTicks: number;
  /** Remaining ticks in which an early jump is still remembered. */
  jumpBufferTicks: number;
  /** A slide pressed in the air starts on landing. */
  slideOnLanding: boolean;
  coinCount: number;
  crashedInto: ObstacleKind | null;
  track: Track;
}
