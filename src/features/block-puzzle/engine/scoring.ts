export const MAX_COMBO_MULTIPLIER = 8;
export const BOARD_CLEAR_BONUS = 200;
/** Consecutive placements without a clear that end a combo. */
export const COMBO_MISS_LIMIT = 3;

export function getLineScore(lines: number): number {
  return 5 * lines * (lines + 1);
}

export function getPlacementScore(
  cellCount: number,
  lines: number,
  combo: number,
  boardCleared: boolean,
): number {
  return (
    cellCount +
    getLineScore(lines) * Math.min(combo, MAX_COMBO_MULTIPLIER) +
    (boardCleared ? BOARD_CLEAR_BONUS : 0)
  );
}

export function advanceCombo(
  combo: number,
  misses: number,
  lines: number,
): { combo: number; misses: number } {
  if (lines > 0) return { combo: combo + 1, misses: 0 };
  if (combo === 0 || misses + 1 >= COMBO_MISS_LIMIT) {
    return { combo: 0, misses: 0 };
  }
  return { combo, misses: misses + 1 };
}
