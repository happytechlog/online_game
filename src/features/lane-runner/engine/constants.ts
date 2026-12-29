export const TICKS_PER_SECOND = 60;
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

export const LANE_COUNT = 3;
/** Distance between lane centers, in meters. */
export const LANE_WIDTH = 3.2;

export const START_SPEED = 12;
export const MAX_SPEED = 26;
/** Meters needed to gain 1 m/s. */
export const METERS_PER_SPEED_STEP = 110;

export const LANE_CHANGE_TICKS = 9;

export const JUMP_SECONDS = 0.68;
export const JUMP_HEIGHT = 1.9;
export const GRAVITY = (8 * JUMP_HEIGHT) / JUMP_SECONDS ** 2;
export const JUMP_SPEED = (GRAVITY * JUMP_SECONDS) / 2;
export const FAST_DROP_SPEED = 22;
export const JUMP_BUFFER_TICKS = 9;
export const SLIDE_TICKS = 36;

export const STANDING_HEIGHT = 1.75;
export const SLIDING_HEIGHT = 0.8;
export const LOW_BARRIER_TOP = 0.85;
export const HIGH_BARRIER_BOTTOM = 1.15;

/** Closest sideways distance that does not touch an obstacle. */
export const OBSTACLE_REACH = 1.5;
/** Half of the character's depth along the road. */
export const PLAYER_HALF_DEPTH = 0.3;

export const BARRIER_LENGTH = 0.3;
export const BUS_LENGTH = 8;
export const FIRST_ROW_DISTANCE = 45;
export const WIDEST_GAP_SECONDS = 1.3;
export const NARROWEST_GAP_SECONDS = 0.85;

export const GENERATE_AHEAD = 150;
export const KEEP_BEHIND = 14;

export const COIN_POINTS = 10;
