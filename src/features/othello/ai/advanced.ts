import type { Board, Player } from "../engine/types.ts";
import { chooseIntermediateMove } from "./intermediate.ts";
import { searchBestMove } from "./search.ts";
import type {
  AdvancedSearchOptions,
  AdvancedSearchResult,
} from "./types.ts";

export function findAdvancedMove(
  board: Board,
  player: Player,
  options: AdvancedSearchOptions = {},
): AdvancedSearchResult {
  const fallback = chooseIntermediateMove(board, player);
  if (fallback === null) {
    return { move: null, completedDepth: 0, timedOut: false };
  }

  const result = searchBestMove(
    board,
    player,
    options.maxDepth ?? 12,
    Date.now() + Math.max(1, options.timeLimitMs ?? 1_500),
  );

  return { ...result, move: result.move ?? fallback };
}
