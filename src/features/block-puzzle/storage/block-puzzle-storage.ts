import {
  readStoredJson,
  removeStoredValue,
  writeStoredJson,
  type StorageLike,
} from "../../../storage/safe-storage.ts";
import type { BlockPuzzleState } from "../engine/index.ts";
import type { BlockPuzzleBestScore, SavedBlockPuzzleGame } from "./types.ts";
import {
  isBlockPuzzleBestScore,
  isPlayableGame,
  isSavedBlockPuzzleGame,
} from "./validation.ts";

export const BLOCK_PUZZLE_SAVE_STORAGE_KEY =
  "online-games:block-puzzle:save:v1";
export const BLOCK_PUZZLE_BEST_STORAGE_KEY =
  "online-games:block-puzzle:best:v1";

export function loadBlockPuzzleGame(
  storage: StorageLike,
): BlockPuzzleState | null {
  const value = readStoredJson(storage, BLOCK_PUZZLE_SAVE_STORAGE_KEY);
  return isSavedBlockPuzzleGame(value) ? value.game : null;
}

export function saveBlockPuzzleGame(
  storage: StorageLike,
  game: BlockPuzzleState,
  now = new Date(),
): boolean {
  if (!isPlayableGame(game)) return false;
  return writeStoredJson(storage, BLOCK_PUZZLE_SAVE_STORAGE_KEY, {
    version: 1,
    savedAt: now.toISOString(),
    game,
  } satisfies SavedBlockPuzzleGame);
}

export function deleteBlockPuzzleGame(storage: StorageLike): boolean {
  return removeStoredValue(storage, BLOCK_PUZZLE_SAVE_STORAGE_KEY);
}

export function loadBestBlockPuzzleScore(storage: StorageLike): number {
  const value = readStoredJson(storage, BLOCK_PUZZLE_BEST_STORAGE_KEY);
  return isBlockPuzzleBestScore(value) ? value.score : 0;
}

export function saveBestBlockPuzzleScore(
  storage: StorageLike,
  score: number,
): boolean {
  const value: BlockPuzzleBestScore = { version: 1, score };
  if (!isBlockPuzzleBestScore(value)) return false;
  return writeStoredJson(storage, BLOCK_PUZZLE_BEST_STORAGE_KEY, {
    ...value,
    score: Math.max(loadBestBlockPuzzleScore(storage), score),
  });
}
