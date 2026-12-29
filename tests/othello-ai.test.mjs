import assert from "node:assert/strict";
import test from "node:test";
import {
  CELL_COUNT,
  chooseBeginnerMove,
  chooseIntermediateMove,
  createInitialBoard,
  createInitialGame,
  findAdvancedMove,
  getLegalMoves,
  getOpponent,
  getScore,
  placeDisc,
  playMove,
} from "../src/features/othello/index.ts";

test("beginner AI chooses a legal move using injected randomness", () => {
  const board = createInitialBoard();
  const legalMoves = getLegalMoves(board, "black");

  assert.equal(chooseBeginnerMove(board, "black", () => 0), legalMoves[0].index);
  assert.equal(
    chooseBeginnerMove(board, "black", () => 0.999),
    legalMoves.at(-1).index,
  );
});

test("intermediate AI prioritizes an available corner", () => {
  const board = Array(CELL_COUNT).fill(null);
  board[1] = "white";
  board[2] = "black";
  board[8] = "white";
  board[16] = "black";

  assert.equal(chooseIntermediateMove(board, "black"), 0);
});

test("advanced AI returns a legal opening move after bounded search", () => {
  const board = createInitialBoard();
  const legalMoveIndexes = new Set(
    getLegalMoves(board, "black").map((move) => move.index),
  );
  const result = findAdvancedMove(board, "black", {
    maxDepth: 3,
    timeLimitMs: 1_000,
  });

  assert.ok(result.move !== null);
  assert.ok(legalMoveIndexes.has(result.move));
  assert.ok(result.completedDepth >= 1);
});

test("advanced AI keeps a safe legal fallback when its deadline expires", () => {
  const board = createInitialBoard();
  const legalMoveIndexes = new Set(
    getLegalMoves(board, "black").map((move) => move.index),
  );
  const result = findAdvancedMove(board, "black", {
    maxDepth: 12,
    timeLimitMs: 1,
  });

  assert.ok(result.move !== null);
  assert.ok(legalMoveIndexes.has(result.move));
});

test("all AI levels return null when no move is legal", () => {
  const board = Array(CELL_COUNT).fill("black");

  assert.equal(chooseBeginnerMove(board, "white"), null);
  assert.equal(chooseIntermediateMove(board, "white"), null);
  assert.equal(findAdvancedMove(board, "white").move, null);
});

// Plays a seeded random game until only `empty` cells remain.
function createEndgame(seed, empty) {
  let state = seed;
  const random = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
  let game = createInitialGame();
  while (game.status === "playing" && getScore(game.board).empty > empty) {
    const moves = getLegalMoves(game.board, game.currentPlayer);
    game = playMove(game, moves[Math.floor(random() * moves.length)].index).state;
  }
  return game;
}

// Reference solver: best final disc difference for `player`, without pruning.
function solve(board, player) {
  const opponent = getOpponent(player);
  const moves = getLegalMoves(board, player);
  if (moves.length === 0) {
    if (getLegalMoves(board, opponent).length > 0) return -solve(board, opponent);
    const score = getScore(board);
    return score[player] - score[opponent];
  }
  return Math.max(
    ...moves.map((move) => -solve(placeDisc(board, move, player), opponent)),
  );
}

test("advanced AI plays the endgame perfectly", () => {
  let checked = 0;
  for (let seed = 1; checked < 5; seed += 1) {
    const game = createEndgame(seed, 7);
    if (game.status !== "playing") continue;
    checked += 1;

    const { board, currentPlayer } = game;
    const result = findAdvancedMove(board, currentPlayer, {
      maxDepth: 2,
      timeLimitMs: 60_000,
    });
    const move = getLegalMoves(board, currentPlayer).find(
      (candidate) => candidate.index === result.move,
    );
    const nextBoard = placeDisc(board, move, currentPlayer);

    assert.equal(
      -solve(nextBoard, getOpponent(currentPlayer)),
      solve(board, currentPlayer),
      `seed ${seed}`,
    );
    assert.equal(result.completedDepth, 7);
  }
});

test("advanced AI is deterministic and leaves the board unchanged", () => {
  const { board, currentPlayer } = createEndgame(11, 40);
  const snapshot = [...board];
  const options = { maxDepth: 4, timeLimitMs: 60_000 };

  const first = findAdvancedMove(board, currentPlayer, options);

  assert.deepEqual(findAdvancedMove(board, currentPlayer, options), first);
  assert.deepEqual(board, snapshot);
});

test("advanced AI sees a game-ending wipeout at its search horizon", () => {
  const board = Array(CELL_COUNT).fill(null);
  for (const index of [29, 35, 44]) board[index] = "black";
  for (const index of [36, 43]) board[index] = "white";

  const result = findAdvancedMove(board, "black", {
    maxDepth: 1,
    timeLimitMs: 60_000,
  });

  assert.equal(result.move, 50);
});
