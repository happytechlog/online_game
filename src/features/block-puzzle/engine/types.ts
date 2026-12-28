export type PieceFamily =
  | "single"
  | "line2"
  | "line3"
  | "line4"
  | "line5"
  | "corner3"
  | "square2"
  | "l4"
  | "t4"
  | "s4"
  | "corner5"
  | "rect6"
  | "square3";

export interface CellPosition {
  row: number;
  column: number;
}

export interface Piece {
  /** Stable identifier; it is part of the saved-game schema. */
  id: string;
  family: PieceFamily;
  cells: readonly CellPosition[];
  width: number;
  height: number;
}

export type BoardCell = PieceFamily | null;
export type Board = readonly BoardCell[];
export type Tray = readonly (string | null)[];
export type GameStatus = "playing" | "game-over";

export interface BlockPuzzleState {
  board: Board;
  tray: Tray;
  score: number;
  combo: number;
  /** Consecutive placements without a clear while a combo is active. */
  misses: number;
  randomState: number;
  status: GameStatus;
}

export interface FullLines {
  rows: readonly number[];
  columns: readonly number[];
}

export interface PlacementResult {
  state: BlockPuzzleState;
  placedCells: readonly number[];
  /** Board as it looked after placing and before clearing. */
  filledBoard: Board;
  clearedCells: readonly number[];
  lines: number;
  points: number;
  boardCleared: boolean;
}
