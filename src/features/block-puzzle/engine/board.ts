import type { Board, CellPosition, FullLines, Piece } from "./types.ts";

export const BOARD_SIZE = 8;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

const LINE_INDEXES: readonly number[] = Array.from(
  { length: BOARD_SIZE },
  (_, index) => index,
);

export function createEmptyBoard(): Board {
  return Array<null>(CELL_COUNT).fill(null);
}

export function toCellIndex(row: number, column: number): number {
  return row * BOARD_SIZE + column;
}

export function getPlacedCells(piece: Piece, origin: CellPosition): number[] {
  return piece.cells.map((cell) =>
    toCellIndex(origin.row + cell.row, origin.column + cell.column),
  );
}

export function canPlacePiece(
  board: Board,
  piece: Piece,
  origin: CellPosition,
): boolean {
  if (
    !Number.isInteger(origin.row) ||
    !Number.isInteger(origin.column) ||
    origin.row < 0 ||
    origin.column < 0 ||
    origin.row + piece.height > BOARD_SIZE ||
    origin.column + piece.width > BOARD_SIZE
  ) {
    return false;
  }
  return getPlacedCells(piece, origin).every((index) => board[index] === null);
}

export function getValidOrigins(board: Board, piece: Piece): CellPosition[] {
  const origins: CellPosition[] = [];
  for (let row = 0; row <= BOARD_SIZE - piece.height; row += 1) {
    for (let column = 0; column <= BOARD_SIZE - piece.width; column += 1) {
      if (canPlacePiece(board, piece, { row, column })) {
        origins.push({ row, column });
      }
    }
  }
  return origins;
}

export function fitsAnywhere(board: Board, piece: Piece): boolean {
  return getValidOrigins(board, piece).length > 0;
}

export function fillCells(
  board: Board,
  piece: Piece,
  origin: CellPosition,
): Board {
  const nextBoard = [...board];
  for (const index of getPlacedCells(piece, origin)) {
    nextBoard[index] = piece.family;
  }
  return nextBoard;
}

export function findFullLines(board: Board): FullLines {
  return {
    rows: LINE_INDEXES.filter((row) =>
      LINE_INDEXES.every((column) => board[toCellIndex(row, column)] !== null),
    ),
    columns: LINE_INDEXES.filter((column) =>
      LINE_INDEXES.every((row) => board[toCellIndex(row, column)] !== null),
    ),
  };
}

export function getLineCells({ rows, columns }: FullLines): number[] {
  const cells = new Set<number>();
  for (const row of rows) {
    for (const column of LINE_INDEXES) cells.add(toCellIndex(row, column));
  }
  for (const column of columns) {
    for (const row of LINE_INDEXES) cells.add(toCellIndex(row, column));
  }
  return [...cells].sort((left, right) => left - right);
}
