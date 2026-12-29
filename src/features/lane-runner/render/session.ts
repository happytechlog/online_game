import {
  TICK_SECONDS,
  createRun,
  isAirborne,
  stepRun,
  type RunnerAction,
  type RunnerState,
} from "../engine/index.ts";
import { createRunnerScene, type SceneOptions } from "./scene.ts";

export interface SessionEvents {
  /** Called when the run changes, at most once per drawn frame. */
  onProgress(state: RunnerState): void;
  /** Called once per run, after the character has fallen. */
  onCrash(state: RunnerState): void;
  onContextLost(): void;
  onContextRestored(): void;
}

export interface RunnerSession {
  startRun(seed: number): void;
  setRunning(running: boolean): void;
  act(action: RunnerAction): void;
  setOptions(options: SceneOptions): void;
  dispose(): void;
}

/** Longer pauses between frames slow the game down instead of skipping ahead. */
const MAX_FRAME_SECONDS = 0.1;
const FALL_SECONDS = 0.45;
/** Leaves the result menu closed briefly so a late key press does not restart. */
const CRASH_SECONDS = 0.7;

/** Joins the engine, the 3D scene, and the browser's frame loop. */
export function createRunnerSession(
  canvas: HTMLCanvasElement,
  options: SceneOptions,
  seed: number,
  events: SessionEvents,
): RunnerSession {
  const scene = createRunnerScene(canvas, options);
  let { reducedMotion } = options;
  let state = createRun(seed);
  let previous = state;
  let queue: RunnerAction[] = [];
  let running = false;
  let unusedSeconds = 0;
  let lastFrame: number | null = null;
  let frame = 0;
  let crashSeconds = 0;

  function draw(now: number) {
    const crashed = state.status === "crashed";
    const fall = reducedMotion ? 1 : Math.min(1, crashSeconds / FALL_SECONDS);
    const blend = running && !crashed ? unusedSeconds / TICK_SECONDS : 1;
    scene.draw(previous, state, blend, now / 1000, crashed ? fall : 0);
  }

  function showEffects(before: RunnerState) {
    if (state.coinCount > before.coinCount) scene.burst("coin", state);
    if (isAirborne(before) && !isAirborne(state)) scene.burst("landing", state);
    if (state.status === "crashed") scene.burst("crash", state);
  }

  function handleFrame(now: number) {
    const elapsed = lastFrame === null ? 0 : (now - lastFrame) / 1000;
    lastFrame = now;
    const seconds = Math.min(elapsed, MAX_FRAME_SECONDS);
    if (state.status === "crashed") {
      crashSeconds += seconds;
      if (crashSeconds >= CRASH_SECONDS) {
        setRunning(false);
        return;
      }
    }
    unusedSeconds += seconds;
    const before = state;
    while (unusedSeconds >= TICK_SECONDS && state.status === "running") {
      previous = state;
      state = stepRun(state, queue);
      showEffects(previous);
      queue = [];
      unusedSeconds -= TICK_SECONDS;
    }
    if (state !== before) events.onProgress(state);
    draw(now);
    frame = requestAnimationFrame(handleFrame);
  }

  function setRunning(next: boolean) {
    if (running === next) return;
    running = next;
    cancelAnimationFrame(frame);
    queue = [];
    unusedSeconds = 0;
    lastFrame = null;
    if (running) frame = requestAnimationFrame(handleFrame);
    else {
      previous = state;
      if (state.status === "crashed") crashSeconds = CRASH_SECONDS;
      draw(performance.now());
      // Pausing during the fall also ends the run.
      if (state.status === "crashed") events.onCrash(state);
    }
  }

  function handleLost(event: Event) {
    event.preventDefault();
    events.onContextLost();
  }
  function handleRestored() {
    draw(performance.now());
    events.onContextRestored();
  }
  canvas.addEventListener("webglcontextlost", handleLost);
  canvas.addEventListener("webglcontextrestored", handleRestored);

  const observer = new ResizeObserver(() => {
    scene.resize(canvas.clientWidth, canvas.clientHeight);
    draw(performance.now());
  });
  observer.observe(canvas);

  return {
    startRun(nextSeed) {
      setRunning(false);
      state = createRun(nextSeed);
      previous = state;
      crashSeconds = 0;
      scene.clearEffects();
      draw(performance.now());
    },
    setRunning,
    act(action) {
      if (running) queue.push(action);
    },
    setOptions(next) {
      ({ reducedMotion } = next);
      scene.setOptions(next);
      draw(performance.now());
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
      scene.dispose();
    },
  };
}
