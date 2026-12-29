import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { games } from "../src/config/games.ts";
import { laneRunnerContent } from "../src/i18n/lane-runner-content.ts";
import {
  LANE_RUNNER_BEST_STORAGE_KEY,
  loadBestLaneRunnerScore,
  saveBestLaneRunnerScore,
} from "../src/features/lane-runner/storage/index.ts";
import { loadRecentGames, markGameAsRecent } from "../src/storage/recent-games.ts";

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
    this.values.delete(key);
  }
}

test("keeps only the highest score", () => {
  const storage = new MemoryStorage();
  assert.equal(LANE_RUNNER_BEST_STORAGE_KEY, "online-games:lane-runner:best:v1");
  assert.equal(loadBestLaneRunnerScore(storage), 0);
  assert.equal(saveBestLaneRunnerScore(storage, 420), true);
  assert.equal(saveBestLaneRunnerScore(storage, 90), true);
  assert.equal(loadBestLaneRunnerScore(storage), 420);
});

test("ignores damaged scores and can replace them", () => {
  const damaged = [
    "{",
    "null",
    "[]",
    "7",
    '{"score":5}',
    '{"version":2,"score":5}',
    '{"version":1}',
    '{"version":1,"score":-1}',
    '{"version":1,"score":1.5}',
    '{"version":1,"score":"5"}',
    '{"version":1,"score":1e300}',
  ];
  for (const raw of damaged) {
    const storage = new MemoryStorage();
    storage.values.set(LANE_RUNNER_BEST_STORAGE_KEY, raw);
    assert.equal(loadBestLaneRunnerScore(storage), 0, raw);
    assert.equal(saveBestLaneRunnerScore(storage, 3), true);
    assert.equal(loadBestLaneRunnerScore(storage), 3);
  }
});

test("rejects invalid scores and survives storage failures", () => {
  const storage = new MemoryStorage();
  for (const score of [-1, 0.5, Number.NaN, Infinity]) {
    assert.equal(saveBestLaneRunnerScore(storage, score), false);
  }
  assert.equal(storage.values.size, 0);
  storage.failWrites = true;
  assert.equal(saveBestLaneRunnerScore(storage, 10), false);
  storage.failReads = true;
  assert.equal(loadBestLaneRunnerScore(storage), 0);
});

test("the game is registered everywhere it must be", async () => {
  const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
  const game = games.find(({ id }) => id === "lane-runner");
  assert.equal(game?.href, "/games/lane-runner");
  assert.match(await read(`public${game.thumbnail}`), /^<svg/);
  assert.match(await read("app/sitemap.ts"), /games\/lane-runner/);
  assert.doesNotMatch(await read("app/games/lane-runner/page.tsx"), /index: false/);

  const storage = new MemoryStorage();
  markGameAsRecent(storage, "lane-runner");
  assert.deepEqual(loadRecentGames(storage)?.gameIds, ["lane-runner"]);
});

test("Korean and English copy have the same shape", () => {
  const shape = (value) =>
    typeof value === "string"
      ? "text"
      : Array.isArray(value)
        ? value.map(shape)
        : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]));
  assert.deepEqual(shape(laneRunnerContent.ko), shape(laneRunnerContent.en));
});
