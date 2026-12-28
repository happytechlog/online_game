import {
  canPlacePiece,
  createEmptyBoard,
  fillCells,
  findFullLines,
  getLineCells,
  getPlacedCells,
} from "./board.ts";
import { getPiece } from "./pieces.ts";
import { advanceCombo, getPlacementScore } from "./scoring.ts";
import { dealTray, hasPlayablePiece } from "./tray.ts";
import type {
  BlockPuzzleState,
  CellPosition,
  PlacementResult,
} from "./types.ts";

export function createGame(seed: number): BlockPuzzleState {
  const board = createEmptyBoard();
  return {
    board,
    ...dealTray(board, seed >>> 0),
    score: 0,
    combo: 0,
    misses: 0,
    status: "playing",
  };
}

/** Returns null when the move is illegal; the given state is never changed. */
export function placePiece(
  state: BlockPuzzleState,
  slot: number,
  origin: CellPosition,
): PlacementResult | null {
  const pieceId = state.tray[slot];
  const piece = pieceId ? getPiece(pieceId) : undefined;
  if (
    state.status !== "playing" ||
    !piece ||
    !canPlacePiece(state.board, piece, origin)
  ) {
    return null;
  }

  const filledBoard = fillCells(state.board, piece, origin);
  const fullLines = findFullLines(filledBoard);
  const clearedCells = getLineCells(fullLines);
  const lines = fullLines.rows.length + fullLines.columns.length;
  const cleared = new Set(clearedCells);
  const board = filledBoard.map((cell, index) =>
    cleared.has(index) ? null : cell,
  );
  const boardCleared = board.every((cell) => cell === null);
  const { combo, misses } = advanceCombo(state.combo, state.misses, lines);
  const points = getPlacementScore(
    piece.cells.length,
    lines,
    combo,
    boardCleared,
  );

  const remainingTray = state.tray.map((id, index) =>
    index === slot ? null : id,
  );
  const { tray, randomState } = remainingTray.every((id) => id === null)
    ? dealTray(board, state.randomState)
    : { tray: remainingTray, randomState: state.randomState };

  return {
    state: {
      board,
      tray,
      score: state.score + points,
      combo,
      misses,
      randomState,
      status: hasPlayablePiece(board, tray) ? "playing" : "game-over",
    },
    placedCells: getPlacedCells(piece, origin),
    filledBoard,
    clearedCells,
    lines,
    points,
    boardCleared,
  };
}
