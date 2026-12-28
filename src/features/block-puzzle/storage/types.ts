import type { BlockPuzzleState } from "../engine/index.ts";

export interface SavedBlockPuzzleGame {
  version: 1;
  savedAt: string;
  game: BlockPuzzleState;
}

export interface BlockPuzzleBestScore {
  version: 1;
  score: number;
}
