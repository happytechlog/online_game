import type { RunnerAction } from "./engine/types.ts";

export const SWIPE_DISTANCE = 24;

const KEY_ACTIONS: Readonly<Record<string, RunnerAction>> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
  ArrowDown: "slide",
  KeyS: "slide",
};

/** Uses the physical key, so it also works with a Korean input method. */
export function getKeyAction(code: string): RunnerAction | null {
  return Object.hasOwn(KEY_ACTIONS, code) ? KEY_ACTIONS[code] : null;
}

/** Returns null until the pointer has moved far enough to be a swipe. */
export function getSwipeAction(deltaX: number, deltaY: number): RunnerAction | null {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_DISTANCE) return null;
  if (Math.abs(deltaX) > Math.abs(deltaY)) return deltaX < 0 ? "left" : "right";
  return deltaY < 0 ? "jump" : "slide";
}
