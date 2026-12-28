import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_SIZE,
  CELL_COUNT,
  PIECES,
  PIECE_GROUPS,
  advanceCombo,
  canPlacePiece,
  createEmptyBoard,
  createGame,
  dealTray,
  findFullLines,
  fitsAnywhere,
  getLineScore,
  getPiece,
  getPlacementScore,
  getValidOrigins,
  hasPlayablePiece,
  placePiece,
} from "../src/features/block-puzzle/engine/index.ts";

/** "#" is filled, "." is empty. */
function boardFrom(rows) {
  assert.equal(rows.length, BOARD_SIZE);
  return [...rows.join("")].map((mark) => (mark === "#" ? "single" : null));
}

function stateWith(overrides) {
  return { ...createGame(1), ...overrides };
}

const EMPTY_ROW = "........";

test("defines 37 distinct, normalized pieces", () => {
  assert.equal(PIECES.length, 37);
  assert.equal(new Set(PIECES.map((piece) => piece.id)).size, 37);

  const shapes = PIECES.map((piece) =>
    piece.cells.map(({ row, column }) => `${row},${column}`).sort().join("|"),
  );
  assert.equal(new Set(shapes).size, 37);

  for (const piece of PIECES) {
    const rows = piece.cells.map((cell) => cell.row);
    const columns = piece.cells.map((cell) => cell.column);
    assert.equal(Math.min(...rows), 0, piece.id);
    assert.equal(Math.min(...columns), 0, piece.id);
    assert.equal(Math.max(...rows) + 1, piece.height, piece.id);
    assert.equal(Math.max(...columns) + 1, piece.width, piece.id);
  }

  const counts = Object.fromEntries(
    PIECE_GROUPS.map((group) => [
      group.family,
      [group.pieces[0].cells.length, group.pieces.length],
    ]),
  );
  assert.deepEqual(counts, {
    single: [1, 1],
    line2: [2, 2],
    line3: [3, 2],
    line4: [4, 2],
    line5: [5, 2],
    corner3: [3, 4],
    square2: [4, 1],
    l4: [4, 8],
    t4: [4, 4],
    s4: [4, 4],
    corner5: [5, 4],
    rect6: [6, 2],
    square3: [9, 1],
  });
});

test("rejects placements that leave the board or overlap", () => {
  const square = getPiece("square3-0");
  const empty = createEmptyBoard();

  assert.equal(canPlacePiece(empty, square, { row: 5, column: 5 }), true);
  for (const origin of [
    { row: -1, column: 0 },
    { row: 0, column: -1 },
    { row: 6, column: 0 },
    { row: 0, column: 6 },
    { row: 0.5, column: 0 },
    { row: Number.NaN, column: 0 },
  ]) {
    assert.equal(canPlacePiece(empty, square, origin), false);
  }

  const board = [...empty];
  board[2 * BOARD_SIZE + 2] = "single";
  assert.equal(canPlacePiece(board, square, { row: 0, column: 0 }), false);
  assert.equal(canPlacePiece(board, square, { row: 0, column: 3 }), true);
  assert.equal(getValidOrigins(empty, square).length, 36);
});

test("an L-shaped piece can wrap around an occupied cell", () => {
  const corner = PIECES.find((piece) => piece.id === "corner3-0");
  const board = [...createEmptyBoard()];
  board[BOARD_SIZE + 1] = "single";
  assert.equal(canPlacePiece(board, corner, { row: 0, column: 0 }), true);
});

test("illegal moves return null and never change the state", () => {
  const state = stateWith({ tray: ["single-0", null, "square3-0"] });
  const snapshot = structuredClone(state);

  assert.equal(placePiece(state, 1, { row: 0, column: 0 }), null);
  assert.equal(placePiece(state, 3, { row: 0, column: 0 }), null);
  assert.equal(placePiece(state, 2, { row: 7, column: 7 }), null);
  assert.equal(
    placePiece({ ...state, status: "game-over" }, 0, { row: 0, column: 0 }),
    null,
  );
  assert.ok(placePiece(state, 0, { row: 0, column: 0 }));
  assert.deepEqual(state, snapshot);
});

test("a placement scores its cells and keeps the rest of the tray", () => {
  const state = stateWith({ tray: ["t4-0", "single-0", "line2-0"] });
  const result = placePiece(state, 0, { row: 3, column: 2 });

  assert.equal(result.points, 4);
  assert.equal(result.lines, 0);
  assert.equal(result.state.score, 4);
  assert.deepEqual(result.state.tray, [null, "single-0", "line2-0"]);
  assert.equal(result.state.randomState, state.randomState);
  assert.deepEqual(
    result.state.board.flatMap((cell, index) => (cell ? [index] : [])),
    [26, 27, 28, 35],
  );
});

test("a full row clears without moving the cells above it", () => {
  const board = boardFrom([
    EMPTY_ROW, EMPTY_ROW, "#.......", EMPTY_ROW,
    EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, "#######.",
  ]);
  const state = stateWith({ board, tray: ["single-0", "single-0", null] });
  const result = placePiece(state, 0, { row: 7, column: 7 });

  assert.equal(result.lines, 1);
  assert.equal(result.points, 11);
  assert.equal(result.state.combo, 1);
  assert.equal(result.filledBoard[63], "single");
  assert.deepEqual(
    result.state.board.flatMap((cell, index) => (cell ? [index] : [])),
    [16],
  );
});

test("a crossing row and column clear together and count separately", () => {
  const board = boardFrom([
    "...#....", "...#....", "...#....", "###.####",
    "...#....", "...#....", "...#....", "#..#....",
  ]);
  const state = stateWith({ board, tray: ["single-0", "single-0", null] });
  const result = placePiece(state, 0, { row: 3, column: 3 });

  assert.equal(result.lines, 2);
  assert.equal(result.clearedCells.length, 15);
  assert.equal(result.points, 31);
  assert.deepEqual(
    result.state.board.flatMap((cell, index) => (cell ? [index] : [])),
    [56],
  );
});

test("a 3×3 square can clear six lines, the maximum, and empty the board", () => {
  const board = boardFrom([
    "...#####", "...#####", "...#####",
    "###.....", "###.....", "###.....", "###.....", "###.....",
  ]);
  const state = stateWith({ board, tray: ["square3-0", "single-0", null] });
  const result = placePiece(state, 0, { row: 0, column: 0 });

  assert.equal(result.lines, 6);
  assert.equal(result.boardCleared, true);
  assert.equal(result.points, 9 + 210 + 200);
  assert.ok(result.state.board.every((cell) => cell === null));
});

test("line scores and the capped combo multiplier follow the specification", () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map(getLineScore),
    [0, 10, 30, 60, 100, 150, 210],
  );
  assert.equal(getPlacementScore(4, 2, 3, false), 94);
  assert.equal(getPlacementScore(1, 1, 8, false), 81);
  assert.equal(getPlacementScore(1, 1, 20, false), 81);
  assert.equal(getPlacementScore(1, 1, 2, true), 221);
});

test("a combo survives two misses and ends on the third", () => {
  assert.deepEqual(advanceCombo(0, 0, 0), { combo: 0, misses: 0 });
  assert.deepEqual(advanceCombo(0, 0, 1), { combo: 1, misses: 0 });
  assert.deepEqual(advanceCombo(4, 0, 0), { combo: 4, misses: 1 });
  assert.deepEqual(advanceCombo(4, 1, 0), { combo: 4, misses: 2 });
  assert.deepEqual(advanceCombo(4, 2, 2), { combo: 5, misses: 0 });
  assert.deepEqual(advanceCombo(4, 2, 0), { combo: 0, misses: 0 });
});

test("a combo continues across trays", () => {
  const board = boardFrom([
    EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW,
    EMPTY_ROW, EMPTY_ROW, "#.......", "#######.",
  ]);
  const state = stateWith({
    board, combo: 2, misses: 2, tray: ["single-0", null, null],
  });
  const result = placePiece(state, 0, { row: 7, column: 7 });

  assert.equal(result.state.combo, 3);
  assert.equal(result.points, 31);
  assert.ok(result.state.tray.every((id) => id !== null));
});

test("a new tray is dealt only after the third piece", () => {
  let state = stateWith({ tray: ["single-0", "single-0", "single-0"] });
  const { randomState } = state;

  state = placePiece(state, 2, { row: 0, column: 0 }).state;
  assert.deepEqual(state.tray, ["single-0", "single-0", null]);
  state = placePiece(state, 0, { row: 2, column: 2 }).state;
  assert.deepEqual(state.tray, [null, "single-0", null]);
  assert.equal(state.randomState, randomState);
  state = placePiece(state, 1, { row: 4, column: 4 }).state;
  assert.ok(state.tray.every((id) => getPiece(id)));
  assert.notEqual(state.randomState, randomState);
});

test("the game ends exactly when no remaining piece fits", () => {
  // A checkerboard-like board where only single cells fit.
  const board = boardFrom([
    ".#.#.#.#", "#.#.#.#.", ".#.#.#.#", "#.#.#.#.",
    ".#.#.#.#", "#.#.#.#.", ".#.#.#.#", "#.#.#.#.",
  ]);
  const over = placePiece(
    stateWith({ board, tray: ["single-0", "line2-0", "square3-0"] }),
    0,
    { row: 0, column: 0 },
  );
  assert.equal(over.state.status, "game-over");

  const playing = placePiece(
    stateWith({ board, tray: ["single-0", "single-0", "square3-0"] }),
    0,
    { row: 0, column: 0 },
  );
  assert.equal(playing.state.status, "playing");
});

test("clears happen before the game-over check", () => {
  const board = boardFrom([
    ".#######", ".#.#.#.#", "#.#.#.#.", ".#.#.#.#",
    "#.#.#.#.", ".#.#.#.#", "#.#.#.#.", ".#.#.#.#",
  ]);
  const state = stateWith({ board, tray: ["single-0", "line5-0", null] });
  assert.equal(fitsAnywhere(board, getPiece("line5-0")), false);
  assert.equal(
    placePiece(state, 0, { row: 0, column: 0 }).state.status,
    "playing",
  );
});

test("every dealt tray has a piece that fits, even on nearly full boards", () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const board = Array(CELL_COUNT).fill("single");
    board[seed % CELL_COUNT] = null;
    const { tray } = dealTray(board, seed);

    assert.equal(tray.length, 3);
    assert.ok(tray.every((id) => getPiece(id)));
    assert.equal(hasPlayablePiece(board, tray), true, `seed ${seed}`);
  }
});

test("dealing is reproducible, covers every piece, and follows the weights", () => {
  const board = createEmptyBoard();
  const ids = new Map();
  const families = new Map();
  let randomState = 20261227;
  const trays = 6000;

  for (let index = 0; index < trays; index += 1) {
    const dealt = dealTray(board, randomState);
    assert.deepEqual(dealTray(board, randomState), dealt);
    randomState = dealt.randomState;
    for (const id of dealt.tray) {
      const { family } = getPiece(id);
      ids.set(id, (ids.get(id) ?? 0) + 1);
      families.set(family, (families.get(family) ?? 0) + 1);
    }
  }

  assert.equal(ids.size, 37);
  const total = PIECE_GROUPS.reduce((sum, group) => sum + group.weight, 0);
  for (const group of PIECE_GROUPS) {
    const actual = families.get(group.family) / (trays * 3);
    const expected = group.weight / total;
    assert.ok(Math.abs(actual - expected) < 0.015, group.family);
  }
});

test("seeded games are reproducible and keep their invariants to the end", () => {
  function play(seed) {
    let state = createGame(seed);
    const scores = [];
    while (state.status === "playing") {
      const moves = state.tray.flatMap((id, slot) =>
        id === null
          ? []
          : getValidOrigins(state.board, getPiece(id)).map((origin) => ({
              slot,
              origin,
            })),
      );
      assert.ok(moves.length > 0);
      const { slot, origin } = moves[(seed * 31 + scores.length * 17) % moves.length];
      const result = placePiece(state, slot, origin);
      const full = findFullLines(result.state.board);

      assert.equal(full.rows.length + full.columns.length, 0);
      assert.equal(result.state.score, state.score + result.points);
      assert.ok(result.state.tray.some((id) => id !== null));
      state = result.state;
      scores.push(state.score);
      assert.ok(scores.length < 2000);
    }
    assert.equal(hasPlayablePiece(state.board, state.tray), false);
    return { scores, state };
  }

  for (let seed = 1; seed <= 40; seed += 1) {
    assert.deepEqual(play(seed), play(seed));
  }
  assert.notDeepEqual(createGame(1).tray, createGame(2).tray);
});

test("a serialized game continues with the same future trays", () => {
  const original = stateWith({ tray: ["single-0", null, null] });
  const restored = JSON.parse(JSON.stringify(original));
  assert.deepEqual(
    placePiece(restored, 0, { row: 0, column: 0 }),
    placePiece(original, 0, { row: 0, column: 0 }),
  );
});
