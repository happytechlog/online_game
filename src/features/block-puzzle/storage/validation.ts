import {
  CELL_COUNT,
  COMBO_MISS_LIMIT,
  PIECE_FAMILIES,
  TRAY_SIZE,
  findFullLines,
  getPiece,
  hasPlayablePiece,
  type BlockPuzzleState,
  type Board,
  type Tray,
} from "../engine/index.ts";
import type { BlockPuzzleBestScore, SavedBlockPuzzleGame } from "./types.ts";

const FAMILIES: ReadonlySet<unknown> = new Set(PIECE_FAMILIES);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function isBoard(value: unknown): value is Board {
  return (
    Array.isArray(value) &&
    value.length === CELL_COUNT &&
    value.every((cell) => cell === null || FAMILIES.has(cell))
  );
}

function isTray(value: unknown): value is Tray {
  return (
    Array.isArray(value) &&
    value.length === TRAY_SIZE &&
    value.every(
      (id) =>
        id === null || (typeof id === "string" && getPiece(id) !== undefined),
    )
  );
}

/** Accepts only a game that can still be played; finished games are not saved. */
export function isPlayableGame(value: unknown): value is BlockPuzzleState {
  if (
    !isRecord(value) ||
    value.status !== "playing" ||
    !isBoard(value.board) ||
    !isTray(value.tray) ||
    !isCount(value.score) ||
    !isCount(value.combo) ||
    !isCount(value.misses) ||
    value.misses >= COMBO_MISS_LIMIT ||
    (value.combo === 0 && value.misses !== 0) ||
    !isCount(value.randomState) ||
    value.randomState > 0xffff_ffff
  ) {
    return false;
  }
  const { rows, columns } = findFullLines(value.board);
  return (
    rows.length + columns.length === 0 &&
    hasPlayablePiece(value.board, value.tray)
  );
}

export function isSavedBlockPuzzleGame(
  value: unknown,
): value is SavedBlockPuzzleGame {
  return (
    isRecord(value) &&
    value.version === 1 &&
    typeof value.savedAt === "string" &&
    !Number.isNaN(Date.parse(value.savedAt)) &&
    isPlayableGame(value.game)
  );
}

export function isBlockPuzzleBestScore(
  value: unknown,
): value is BlockPuzzleBestScore {
  return isRecord(value) && value.version === 1 && isCount(value.score);
}
