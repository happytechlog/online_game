import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame,
  getPiece,
  getValidOrigins,
  placePiece,
} from "../src/features/block-puzzle/engine/index.ts";
import {
  BLOCK_PUZZLE_BEST_STORAGE_KEY,
  BLOCK_PUZZLE_SAVE_STORAGE_KEY,
  deleteBlockPuzzleGame,
  loadBestBlockPuzzleScore,
  loadBlockPuzzleGame,
  saveBestBlockPuzzleScore,
  saveBlockPuzzleGame,
} from "../src/features/block-puzzle/storage/index.ts";

class MemoryStorage {
  values = new Map();
  failReads = false;
  failWrites = false;

  getItem(key) {
    if (this.failReads) throw new Error("storage unavailable");
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.failWrites) throw new Error("quota exceeded");
    this.values.set(key, value);
  }

  removeItem(key) {
    if (this.failWrites) throw new Error("storage unavailable");
    this.values.delete(key);
  }
}

function playMoves(count) {
  let game = createGame(7);
  for (let index = 0; index < count; index += 1) {
    const slot = game.tray.findIndex(
      (id) => id && getValidOrigins(game.board, getPiece(id)).length > 0,
    );
    const [origin] = getValidOrigins(game.board, getPiece(game.tray[slot]));
    game = placePiece(game, slot, origin).state;
  }
  assert.equal(game.status, "playing");
  return game;
}

test("round-trips an unfinished game and deletes it", () => {
  const storage = new MemoryStorage();
  const game = playMoves(4);

  assert.equal(BLOCK_PUZZLE_SAVE_STORAGE_KEY, "online-games:block-puzzle:save:v1");
  assert.equal(loadBlockPuzzleGame(storage), null);
  assert.equal(saveBlockPuzzleGame(storage, game), true);
  assert.deepEqual(loadBlockPuzzleGame(storage), game);
  assert.equal(deleteBlockPuzzleGame(storage), true);
  assert.equal(loadBlockPuzzleGame(storage), null);
});

test("does not save a finished game", () => {
  const storage = new MemoryStorage();
  assert.equal(
    saveBlockPuzzleGame(storage, { ...playMoves(2), status: "game-over" }),
    false,
  );
  assert.equal(storage.values.size, 0);
});

test("ignores malformed or inconsistent saves", () => {
  const storage = new MemoryStorage();
  const game = playMoves(4);
  const saved = { version: 1, savedAt: "2026-12-27T00:00:00.000Z", game };
  const load = (value) => {
    storage.values.set(
      BLOCK_PUZZLE_SAVE_STORAGE_KEY,
      typeof value === "string" ? value : JSON.stringify(value),
    );
    return loadBlockPuzzleGame(storage);
  };
  assert.deepEqual(load(saved), game);

  const fullRow = [...game.board].fill("single", 0, 8);
  const invalid = {
    "broken JSON": "{broken",
    null: "null",
    version: { ...saved, version: 2 },
    date: { ...saved, savedAt: "yesterday" },
    "missing game": { ...saved, game: undefined },
    ...Object.fromEntries(
      Object.entries({
        "short board": { board: game.board.slice(1) },
        "unknown cell": { board: ["lava", ...game.board.slice(1)] },
        "uncleared row": { board: fullRow },
        "short tray": { tray: ["single-0"] },
        "unknown piece": { tray: ["single-9", null, null] },
        "numeric piece": { tray: [1, null, null] },
        "empty tray": { tray: [null, null, null] },
        "negative score": { score: -1 },
        "fractional score": { score: 1.5 },
        "text score": { score: "10" },
        "negative combo": { combo: -1 },
        "too many misses": { combo: 1, misses: 3 },
        "misses without a combo": { combo: 0, misses: 1 },
        "random state range": { randomState: 2 ** 32 },
        "finished status": { status: "game-over" },
      }).map(([name, change]) => [
        name,
        { ...saved, game: { ...game, ...change } },
      ]),
    ),
  };
  for (const [name, value] of Object.entries(invalid)) {
    assert.equal(load(value), null, name);
  }
});

test("rejects a saved game with no legal move left", () => {
  const storage = new MemoryStorage();
  const board = Array.from({ length: 64 }, (_, index) =>
    (Math.floor(index / 8) + index) % 2 === 0 ? "single" : null,
  );
  const game = { ...createGame(1), board, tray: ["square3-0", null, null] };
  assert.equal(saveBlockPuzzleGame(storage, game), false);
  assert.equal(
    saveBlockPuzzleGame(storage, { ...game, tray: ["single-0", null, null] }),
    true,
  );
});

test("keeps the highest best score and rejects invalid scores", () => {
  const storage = new MemoryStorage();
  assert.equal(loadBestBlockPuzzleScore(storage), 0);
  assert.equal(saveBestBlockPuzzleScore(storage, 120), true);
  assert.equal(saveBestBlockPuzzleScore(storage, 80), true);
  assert.equal(loadBestBlockPuzzleScore(storage), 120);

  for (const score of [-1, 1.5, Number.NaN, Infinity, "500", null]) {
    assert.equal(saveBestBlockPuzzleScore(storage, score), false);
  }
  assert.equal(loadBestBlockPuzzleScore(storage), 120);

  for (const value of ["{", "null", '{"version":2,"score":5}', '{"version":1,"score":-5}']) {
    storage.values.set(BLOCK_PUZZLE_BEST_STORAGE_KEY, value);
    assert.equal(loadBestBlockPuzzleScore(storage), 0, value);
  }
});

test("a damaged record does not affect the other one", () => {
  const storage = new MemoryStorage();
  const game = playMoves(2);
  saveBlockPuzzleGame(storage, game);
  saveBestBlockPuzzleScore(storage, 50);

  storage.values.set(BLOCK_PUZZLE_BEST_STORAGE_KEY, "{");
  assert.deepEqual(loadBlockPuzzleGame(storage), game);
  saveBestBlockPuzzleScore(storage, 50);
  storage.values.set(BLOCK_PUZZLE_SAVE_STORAGE_KEY, "{");
  assert.equal(loadBestBlockPuzzleScore(storage), 50);
});

test("contains storage failures", () => {
  const storage = new MemoryStorage();
  storage.failReads = true;
  storage.failWrites = true;
  assert.equal(loadBlockPuzzleGame(storage), null);
  assert.equal(loadBestBlockPuzzleScore(storage), 0);
  assert.equal(saveBlockPuzzleGame(storage, createGame(1)), false);
  assert.equal(saveBestBlockPuzzleScore(storage, 10), false);
  assert.equal(deleteBlockPuzzleGame(storage), false);
});
