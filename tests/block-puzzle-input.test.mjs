import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  createEmptyBoard,
  getPiece,
  PIECE_FAMILIES,
} from "../src/features/block-puzzle/engine/index.ts";
import {
  DRAG_SNAP_DISTANCE,
  centerPieceOn,
  getStartOrigin,
  moveOrigin,
  snapToValidOrigin,
} from "../src/features/block-puzzle/input.ts";
import { games } from "../src/config/games.ts";
import { blockPuzzleContent } from "../src/i18n/block-puzzle-content.ts";
import {
  loadRecentGames,
  markGameAsRecent,
} from "../src/storage/recent-games.ts";

const square = getPiece("square3-0");
const single = getPiece("single-0");
const empty = createEmptyBoard();
const snap = (board, piece, row, column) =>
  snapToValidOrigin(board, piece, { row, column }, DRAG_SNAP_DISTANCE);

test("drags snap to the nearest valid position within one cell", () => {
  assert.deepEqual(snap(empty, square, 2.4, 3.6), { row: 2, column: 4 });
  assert.deepEqual(snap(empty, square, -0.9, 0), { row: 0, column: 0 });
  assert.equal(snap(empty, square, -1.2, 0), null);
  assert.equal(snap(empty, square, 0, 6.5), null);

  const board = [...empty];
  board[0] = "single";
  assert.deepEqual(snap(board, single, 0, 0.1), { row: 0, column: 1 });
  board[1] = board[8] = "single";
  assert.equal(snap(board, single, 0, 0), null);
});

test("taps center the piece on the chosen cell", () => {
  assert.deepEqual(centerPieceOn(square, { row: 4, column: 4 }), { row: 3, column: 3 });
  assert.deepEqual(centerPieceOn(getPiece("line2-0"), { row: 0, column: 0 }), {
    row: 0,
    column: -0.5,
  });
});

test("keyboard movement starts on a valid cell and stays on the board", () => {
  const board = [...empty];
  board[27] = "single";
  const start = getStartOrigin(board, single);
  assert.notDeepEqual(start, { row: 3, column: 3 });
  assert.deepEqual(moveOrigin(square, { row: 5, column: 0 }, 1, -1), { row: 5, column: 0 });
  assert.deepEqual(moveOrigin(square, { row: 4, column: 0 }, 1, 1), { row: 5, column: 1 });
  assert.deepEqual(getStartOrigin(Array(64).fill("single"), square), { row: 2, column: 2 });
});

test("the game is registered everywhere it must be listed", async () => {
  const sitemap = await readFile(new URL("../app/sitemap.ts", import.meta.url), "utf8");
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };

  assert.ok(games.some((game) => game.id === "block-puzzle" && game.status === "available"));
  assert.match(sitemap, /games\/block-puzzle/);
  markGameAsRecent(storage, "tetris");
  markGameAsRecent(storage, "block-puzzle");
  assert.deepEqual(loadRecentGames(storage)?.gameIds, ["block-puzzle", "tetris"]);
});

test("both languages provide the same copy and placeholders", () => {
  const describe = (value) =>
    typeof value === "string"
      ? (value.match(/\{\w+\}/g) ?? []).sort().join()
      : Array.isArray(value)
        ? value.map(describe)
        : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, describe(item)]));
  assert.deepEqual(describe(blockPuzzleContent.ko), describe(blockPuzzleContent.en));
  assert.deepEqual(Object.keys(blockPuzzleContent.en.pieces), [...PIECE_FAMILIES]);
});
