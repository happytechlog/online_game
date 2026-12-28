import { fitsAnywhere } from "./board.ts";
import { PIECE_GROUPS, getPiece, type PieceGroup } from "./pieces.ts";
import type { Board, Tray } from "./types.ts";

export const TRAY_SIZE = 3;

export interface DealtTray {
  tray: Tray;
  randomState: number;
}

function nextRandom(state: number): { value: number; state: number } {
  let next = state >>> 0;
  if (next === 0) next = 0x6d2b79f5;

  next ^= next << 13;
  next ^= next >>> 17;
  next ^= next << 5;
  next >>>= 0;

  return { value: next / 0x1_0000_0000, state: next };
}

function drawPiece(
  groups: readonly PieceGroup[],
  randomState: number,
): { id: string; randomState: number } {
  const familyRoll = nextRandom(randomState);
  const totalWeight = groups.reduce((sum, group) => sum + group.weight, 0);
  let remaining = familyRoll.value * totalWeight;
  const group =
    groups.find((candidate) => {
      remaining -= candidate.weight;
      return remaining < 0;
    }) ?? groups[groups.length - 1];

  const shapeRoll = nextRandom(familyRoll.state);
  const piece = group.pieces[Math.floor(shapeRoll.value * group.pieces.length)];
  return { id: piece.id, randomState: shapeRoll.state };
}

export function hasPlayablePiece(board: Board, tray: Tray): boolean {
  return tray.some((id) => {
    const piece = id === null ? undefined : getPiece(id);
    return piece !== undefined && fitsAnywhere(board, piece);
  });
}

/** Deals three pieces, at least one of which fits a board with an empty cell. */
export function dealTray(board: Board, randomState: number): DealtTray {
  const tray: string[] = [];
  let state = randomState;

  while (tray.length < TRAY_SIZE) {
    const draw = drawPiece(PIECE_GROUPS, state);
    tray.push(draw.id);
    state = draw.randomState;
  }

  if (!hasPlayablePiece(board, tray)) {
    const fittingGroups = PIECE_GROUPS.map((group) => ({
      ...group,
      pieces: group.pieces.filter((piece) => fitsAnywhere(board, piece)),
    })).filter((group) => group.pieces.length > 0);

    if (fittingGroups.length > 0) {
      const slotRoll = nextRandom(state);
      const draw = drawPiece(fittingGroups, slotRoll.state);
      tray[Math.floor(slotRoll.value * TRAY_SIZE)] = draw.id;
      state = draw.randomState;
    }
  }

  return { tray, randomState: state };
}
