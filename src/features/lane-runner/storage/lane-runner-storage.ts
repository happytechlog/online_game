import {
  readStoredJson,
  writeStoredJson,
  type StorageLike,
} from "../../../storage/safe-storage.ts";

export const LANE_RUNNER_BEST_STORAGE_KEY = "online-games:lane-runner:best:v1";

export interface LaneRunnerBestScore {
  version: 1;
  score: number;
}

export function isLaneRunnerBestScore(value: unknown): value is LaneRunnerBestScore {
  if (typeof value !== "object" || value === null) return false;
  const { version, score } = value as Partial<LaneRunnerBestScore>;
  return version === 1 && Number.isSafeInteger(score) && Number(score) >= 0;
}

export function loadBestLaneRunnerScore(storage: StorageLike): number {
  const value = readStoredJson(storage, LANE_RUNNER_BEST_STORAGE_KEY);
  return isLaneRunnerBestScore(value) ? value.score : 0;
}

/** Never replaces a higher score, which another tab may have saved. */
export function saveBestLaneRunnerScore(storage: StorageLike, score: number): boolean {
  const value: LaneRunnerBestScore = { version: 1, score };
  if (!isLaneRunnerBestScore(value)) return false;
  return writeStoredJson(storage, LANE_RUNNER_BEST_STORAGE_KEY, {
    ...value,
    score: Math.max(loadBestLaneRunnerScore(storage), score),
  });
}
