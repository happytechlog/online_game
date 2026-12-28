import {
  BOARD_SIZE,
  getValidOrigins,
  type Board,
  type CellPosition,
  type Piece,
} from "./engine/index.ts";

/** Snap radius for drags, in cells. */
export const DRAG_SNAP_DISTANCE = 1;
/** Taps are less precise than drags, so they search a little further. */
export const TAP_SNAP_DISTANCE = 1.5;

/** Finds the valid origin closest to a fractional board position. */
export function snapToValidOrigin(
  board: Board,
  piece: Piece,
  position: CellPosition,
  maxDistance: number,
): CellPosition | null {
  let closest: CellPosition | null = null;
  let closestDistance = maxDistance;

  for (const origin of getValidOrigins(board, piece)) {
    const distance = Math.hypot(
      origin.row - position.row,
      origin.column - position.column,
    );
    if (distance <= closestDistance && (!closest || distance < closestDistance)) {
      closest = origin;
      closestDistance = distance;
    }
  }
  return closest;
}

/** Origin that centers the piece on a cell; it may be fractional. */
export function centerPieceOn(piece: Piece, cell: CellPosition): CellPosition {
  return {
    row: cell.row - (piece.height - 1) / 2,
    column: cell.column - (piece.width - 1) / 2,
  };
}

export function getStartOrigin(board: Board, piece: Piece): CellPosition {
  const center = {
    row: (BOARD_SIZE - piece.height) / 2,
    column: (BOARD_SIZE - piece.width) / 2,
  };
  return (
    snapToValidOrigin(board, piece, center, BOARD_SIZE * 2) ?? {
      row: Math.floor(center.row),
      column: Math.floor(center.column),
    }
  );
}

export function moveOrigin(
  piece: Piece,
  origin: CellPosition,
  rowStep: number,
  columnStep: number,
): CellPosition {
  const clamp = (value: number, size: number) =>
    Math.min(Math.max(value, 0), BOARD_SIZE - size);
  return {
    row: clamp(origin.row + rowStep, piece.height),
    column: clamp(origin.column + columnStep, piece.width),
  };
}
