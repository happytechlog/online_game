import { CELL_COUNT, type Board, type Player } from "../engine/types.ts";

/**
 * Mutable search core for the advanced AI. Discs are +1 (side to move at the
 * root), -1 (opponent), or 0, so the hot path never copies the board.
 */

const WIN_SCALE = 10_000;
/** Up to this many empty cells the rest of the game is searched to the end. */
const ENDGAME_EMPTIES = 16;

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1],
  [0, 1], [1, -1], [1, 0], [1, 1],
] as const;

const NEIGHBORS: number[][] = [];
const RAYS: number[][][] = [];
for (let index = 0; index < CELL_COUNT; index += 1) {
  const neighbors: number[] = [];
  const rays: number[][] = [];
  for (const [rowDelta, columnDelta] of DIRECTIONS) {
    const ray: number[] = [];
    let row = Math.floor(index / 8) + rowDelta;
    let column = (index % 8) + columnDelta;
    while (row >= 0 && row < 8 && column >= 0 && column < 8) {
      ray.push(row * 8 + column);
      row += rowDelta;
      column += columnDelta;
    }
    if (ray.length > 0) neighbors.push(ray[0]);
    if (ray.length > 1) rays.push(ray);
  }
  NEIGHBORS.push(neighbors);
  RAYS.push(rays);
}

const CORNERS = [
  { corner: 0, x: 9, c: [1, 8], edges: [1, 8] },
  { corner: 7, x: 14, c: [6, 15], edges: [-1, 8] },
  { corner: 56, x: 49, c: [48, 57], edges: [1, -8] },
  { corner: 63, x: 54, c: [55, 62], edges: [-1, -8] },
] as const;

// Fixed-seed hash keys keep the search deterministic.
let seed = 0x2545f491;
function nextKey(): number {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}
const createKeys = () => Array.from({ length: CELL_COUNT * 2 }, nextKey);
const HIGH_KEYS = createKeys();
const LOW_KEYS = createKeys();

interface TableEntry {
  depth: number;
  score: number;
  bound: "exact" | "lower" | "upper";
  move: number;
}

interface Move {
  index: number;
  flips: number[];
  order: number;
}

class SearchTimeout extends Error {}

function flipsAt(cells: Int8Array, index: number, side: number): number[] {
  const flips: number[] = [];
  if (cells[index] !== 0) return flips;
  for (const ray of RAYS[index]) {
    let length = 0;
    while (length < ray.length && cells[ray[length]] === -side) length += 1;
    if (length > 0 && length < ray.length && cells[ray[length]] === side) {
      for (let step = 0; step < length; step += 1) flips.push(ray[step]);
    }
  }
  return flips;
}

function canPlay(cells: Int8Array, index: number, side: number): boolean {
  for (const ray of RAYS[index]) {
    let length = 0;
    while (length < ray.length && cells[ray[length]] === -side) length += 1;
    if (length > 0 && length < ray.length && cells[ray[length]] === side) {
      return true;
    }
  }
  return false;
}

function countMoves(cells: Int8Array, side: number): number {
  let count = 0;
  for (let index = 0; index < CELL_COUNT; index += 1) {
    if (cells[index] === 0 && canPlay(cells, index, side)) count += 1;
  }
  return count;
}

function listMoves(cells: Int8Array, side: number): Move[] {
  const moves: Move[] = [];
  for (let index = 0; index < CELL_COUNT; index += 1) {
    if (cells[index] !== 0) continue;
    const flips = flipsAt(cells, index, side);
    if (flips.length > 0) moves.push({ index, flips, order: 0 });
  }
  return moves;
}

function make(cells: Int8Array, move: Move, side: number): void {
  cells[move.index] = side;
  for (const index of move.flips) cells[index] = side;
}

function unmake(cells: Int8Array, move: Move, side: number): void {
  cells[move.index] = 0;
  for (const index of move.flips) cells[index] = -side;
}

/** Edge discs anchored to an own corner can never be flipped. */
function countAnchored(cells: Int8Array, side: number): number {
  const anchored = new Set<number>();
  for (const { corner, edges } of CORNERS) {
    if (cells[corner] !== side) continue;
    for (const step of edges) {
      for (let distance = 0; distance < 8; distance += 1) {
        const index = corner + step * distance;
        if (cells[index] !== side) break;
        anchored.add(index);
      }
    }
  }
  return anchored.size;
}

function evaluate(cells: Int8Array, side: number): number {
  let score = 0;
  for (const { corner, x, c } of CORNERS) {
    if (cells[corner] !== 0) {
      score += cells[corner] * side * 100;
    } else {
      score -= cells[x] * side * 60;
      score -= (cells[c[0]] + cells[c[1]]) * side * 22;
    }
  }

  // Discs next to an empty cell give the opponent future moves.
  let frontier = 0;
  for (let index = 0; index < CELL_COUNT; index += 1) {
    if (cells[index] === 0) continue;
    if (NEIGHBORS[index].some((neighbor) => cells[neighbor] === 0)) {
      frontier += cells[index] * side;
    }
  }

  const own = countMoves(cells, side);
  const other = countMoves(cells, -side);
  // Neither side can move: the game is over, however many cells are empty.
  if (own + other === 0) return finalScore(cells, side);
  const relativeMobility =
    own + other === 0 ? 0 : (40 * (own - other)) / (own + other);
  const anchored = countAnchored(cells, side) - countAnchored(cells, -side);

  return (
    score +
    (own - other) * 14 +
    relativeMobility -
    frontier * 9 +
    anchored * 25
  );
}

function finalScore(cells: Int8Array, side: number): number {
  let difference = 0;
  for (const disc of cells) difference += disc;
  return difference * side * WIN_SCALE;
}

function isCorner(index: number): boolean {
  return index === 0 || index === 7 || index === 56 || index === 63;
}

export interface SearchOutcome {
  move: number | null;
  completedDepth: number;
  timedOut: boolean;
}

export function searchBestMove(
  board: Board,
  player: Player,
  maxDepth: number,
  deadline: number,
): SearchOutcome {
  const cells = Int8Array.from(board, (cell) =>
    cell === null ? 0 : cell === player ? 1 : -1,
  );
  const table = new Map<number, TableEntry>();
  let empties = 0;
  for (const disc of cells) if (disc === 0) empties += 1;

  function hash(side: number): number {
    let high = side === 1 ? 0 : 0x9e3779b9;
    let low = side === 1 ? 0 : 0x7f4a7c15;
    for (let index = 0; index < CELL_COUNT; index += 1) {
      if (cells[index] === 0) continue;
      const key = index * 2 + (cells[index] === 1 ? 0 : 1);
      high ^= HIGH_KEYS[key];
      low ^= LOW_KEYS[key];
    }
    // 53 bits: 32 from one hash and 21 from the other.
    return (high >>> 0) * 0x200000 + (low & 0x1fffff);
  }

  function orderMoves(
    moves: Move[],
    side: number,
    depth: number,
    preferred: number,
  ): void {
    for (const move of moves) {
      let order = isCorner(move.index) ? 1_000 : 0;
      if (depth > 2) {
        make(cells, move, side);
        order -= countMoves(cells, -side) * 10;
        unmake(cells, move, side);
      }
      move.order = move.index === preferred ? Number.MAX_SAFE_INTEGER : order;
    }
    moves.sort((left, right) => right.order - left.order);
  }

  // Passing does not consume depth, so depth === empties reaches the game end.
  function negamax(
    side: number,
    depth: number,
    alpha: number,
    beta: number,
    passed: boolean,
  ): number {
    if (Date.now() >= deadline) throw new SearchTimeout();
    if (depth === 0) {
      return empties === 0 ? finalScore(cells, side) : evaluate(cells, side);
    }

    const key = depth > 1 ? hash(side) : 0;
    const entry = depth > 1 ? table.get(key) : undefined;
    if (entry && entry.depth >= depth) {
      if (entry.bound === "exact") return entry.score;
      if (entry.bound === "lower" && entry.score >= beta) return entry.score;
      if (entry.bound === "upper" && entry.score <= alpha) return entry.score;
    }

    const moves = listMoves(cells, side);
    if (moves.length === 0) {
      if (passed) return finalScore(cells, side);
      return -negamax(-side, depth, -beta, -alpha, true);
    }
    orderMoves(moves, side, depth, entry?.move ?? -1);

    let best = Number.NEGATIVE_INFINITY;
    let bestMove = moves[0].index;
    let lower = alpha;
    for (const move of moves) {
      make(cells, move, side);
      empties -= 1;
      const score = -negamax(-side, depth - 1, -beta, -lower, false);
      empties += 1;
      unmake(cells, move, side);
      if (score > best) {
        best = score;
        bestMove = move.index;
      }
      lower = Math.max(lower, score);
      if (lower >= beta) break;
    }

    if (depth > 1) {
      const bound = best <= alpha ? "upper" : best >= beta ? "lower" : "exact";
      table.set(key, { depth, score: best, bound, move: bestMove });
    }
    return best;
  }

  const rootMoves = listMoves(cells, 1);
  if (rootMoves.length === 0) {
    return { move: null, completedDepth: 0, timedOut: false };
  }
  orderMoves(rootMoves, 1, 3, -1);

  let move: number | null = null;
  let completedDepth = 0;
  const depthLimit = Math.min(maxDepth, empties);
  const depths = Array.from({ length: depthLimit }, (_, index) => index + 1);
  if (empties <= ENDGAME_EMPTIES && depthLimit < empties) depths.push(empties);

  const rootEmpties = empties;
  try {
    for (const depth of depths) {
      let best = Number.NEGATIVE_INFINITY;
      let bestMove = rootMoves[0];
      for (const candidate of rootMoves) {
        make(cells, candidate, 1);
        empties = rootEmpties - 1;
        const score = -negamax(
          -1,
          depth - 1,
          Number.NEGATIVE_INFINITY,
          -best,
          false,
        );
        empties = rootEmpties;
        unmake(cells, candidate, 1);
        if (score > best) {
          best = score;
          bestMove = candidate;
        }
      }
      move = bestMove.index;
      completedDepth = depth;
      rootMoves.splice(rootMoves.indexOf(bestMove), 1);
      rootMoves.unshift(bestMove);
    }
  } catch (error) {
    // The board is left mid-search, which is fine: it is local to this call.
    if (!(error instanceof SearchTimeout)) throw error;
    return { move, completedDepth, timedOut: true };
  }

  return { move, completedDepth, timedOut: false };
}
