import assert from "node:assert/strict";
import test from "node:test";
import {
  BUS_LENGTH,
  COIN_POINTS,
  JUMP_HEIGHT,
  LANE_CHANGE_TICKS,
  MAX_SPEED,
  SLIDE_TICKS,
  START_SPEED,
  TICKS_PER_SECOND,
  createRun,
  createTrack,
  getScore,
  isAirborne,
  rowGapAt,
  speedAt,
  stepRun,
  updateTrack,
} from "../src/features/lane-runner/engine/index.ts";
import {
  getKeyAction,
  getSwipeAction,
} from "../src/features/lane-runner/input.ts";

/** A run with a hand-made track and no generated rows. */
function runWith({ obstacles = [], coins = [], ...rest } = {}) {
  return {
    ...createRun(1),
    ...rest,
    track: { ...createTrack(1), obstacles, coins, nextRowAt: 1e9 },
  };
}

function advance(state, ticks, actionsAt = {}) {
  let run = state;
  for (let tick = 0; tick < ticks; tick += 1) run = stepRun(run, actionsAt[tick]);
  return run;
}

function obstacle(kind, lane, start) {
  return { id: 1, kind, lane, start, end: start + (kind === "bus" ? BUS_LENGTH : 0.3) };
}

function groupRows(obstacles) {
  const rows = new Map();
  for (const item of obstacles) {
    const row = rows.get(item.start) ?? { start: item.start, end: 0, items: [] };
    row.items.push(item);
    row.end = Math.max(row.end, item.end);
    rows.set(item.start, row);
  }
  return [...rows.values()].sort((a, b) => a.start - b.start);
}

test("speed rises with distance and stops at the cap", () => {
  assert.equal(speedAt(0), START_SPEED);
  assert.ok(speedAt(500) > speedAt(100));
  assert.equal(speedAt(1e6), MAX_SPEED);
});

test("the same seed and inputs give the same run", () => {
  const inputs = { 5: ["left"], 40: ["jump"], 90: ["right", "right"], 130: ["slide"] };
  assert.deepEqual(advance(createRun(77), 400, inputs), advance(createRun(77), 400, inputs));
  assert.notDeepEqual(createRun(77).track.obstacles, createRun(78).track.obstacles);
});

test("a step does not change the state it is given", () => {
  const before = createRun(3);
  const copy = structuredClone(before);
  stepRun(before, ["left", "jump"]);
  assert.deepEqual(before, copy);
});

test("lane changes take a fixed time and stop at the edges", () => {
  const run = advance(runWith(), LANE_CHANGE_TICKS, { 0: ["left"] });
  assert.equal(run.lanePosition, 0);
  assert.equal(advance(run, 20, { 0: ["left"] }).lanePosition, 0);
  assert.equal(advance(run, LANE_CHANGE_TICKS * 2, { 0: ["right", "right"] }).lanePosition, 2);
});

test("a jump reaches its height and lands", () => {
  let run = stepRun(runWith(), ["jump"]);
  let peak = 0;
  let ticks = 1;
  while (isAirborne(run)) {
    peak = Math.max(peak, run.height);
    run = stepRun(run);
    ticks += 1;
  }
  assert.ok(Math.abs(peak - JUMP_HEIGHT) < 0.02);
  assert.ok(Math.abs(ticks / TICKS_PER_SECOND - 0.68) < 0.03);
});

test("an early jump is remembered only briefly", () => {
  const airborneAt = (pressedAt) =>
    isAirborne(advance(runWith(), 46, { 0: ["jump"], [pressedAt]: ["jump"] }));
  assert.equal(airborneAt(36), true);
  assert.equal(airborneAt(15), false);
});

test("sliding in the air drops quickly and slides on landing", () => {
  const run = advance(runWith(), 20, { 0: ["jump"], 10: ["slide"] });
  assert.equal(run.height, 0);
  assert.ok(run.slideTicks > 0);
});

test("jumping cancels a slide", () => {
  const run = advance(runWith(), 3, { 0: ["slide"], 2: ["jump"] });
  assert.equal(run.slideTicks, 0);
  assert.ok(run.height > 0);
});

test("each barrier is passed only by its own action", () => {
  const start = 6;
  const near = Math.round((start / START_SPEED) * TICKS_PER_SECOND) - 18;
  const status = (kind, action) =>
    advance(runWith({ obstacles: [obstacle(kind, 1, start)] }), 60, {
      [near]: action ? [action] : [],
    }).status;
  assert.equal(status("low", "jump"), "running");
  assert.equal(status("low", "slide"), "crashed");
  assert.equal(status("low"), "crashed");
  assert.equal(status("high", "slide"), "running");
  assert.equal(status("high", "jump"), "crashed");
  assert.equal(status("high"), "crashed");
  for (const action of ["jump", "slide", undefined]) {
    assert.equal(status("bus", action), "crashed");
  }
  assert.equal(status("bus", "left"), "running");
});

test("the side of a bus is solid", () => {
  const run = runWith({ obstacles: [obstacle("bus", 0, 1)] });
  const crashed = advance(run, 40, { 15: ["left"] });
  assert.equal(crashed.status, "crashed");
  assert.equal(crashed.crashedInto, "bus");
  assert.equal(stepRun(crashed, ["right"]), crashed);
});

test("coins add points once and only in reach", () => {
  const coins = [
    { id: 1, lane: 1, distance: 3, height: 0.9 },
    { id: 2, lane: 0, distance: 3, height: 0.9 },
    { id: 3, lane: 1, distance: 5, height: 2.8 },
  ];
  const run = advance(runWith({ coins }), 60);
  assert.equal(run.coinCount, 1);
  assert.equal(getScore(run), Math.floor(run.distance) + COIN_POINTS);
});

test("generated rows always leave a lane without a bus and enough road", () => {
  for (let seed = 0; seed < 300; seed += 1) {
    let track = createTrack(seed);
    for (let distance = 0; distance < 3000; distance += 140) {
      track = updateTrack(track, distance);
      const rows = groupRows(track.obstacles);
      rows.forEach((row, index) => {
        assert.ok(row.items.length > 0);
        assert.ok(row.items.filter(({ kind }) => kind === "bus").length < 3);
        const following = rows[index + 1];
        if (following) {
          assert.ok(following.start - row.end >= rowGapAt(row.end) - 1e-6);
        }
      });
    }
    assert.ok(track.obstacles.length < 60, "old obstacles are dropped");
  }
});

/**
 * Plays by the rules a person could follow: it waits 0.35 s after each row before
 * reacting, then goes to the passable lane that is farthest away.
 */
function playSlowly(seed, meters) {
  const reaction = Math.ceil(0.35 * TICKS_PER_SECOND);
  let run = createRun(seed);
  let row = null;
  let readyAt = 0;
  let acted = false;
  let targetLane = 1;
  while (run.status === "running" && run.distance < meters) {
    if (!row || run.distance > row.end + 0.4) {
      const passed = row?.end ?? 0;
      row = groupRows(run.track.obstacles).find(({ start }) => start > passed);
      readyAt = run.tick + reaction;
      acted = false;
      const lanes = [0, 1, 2].filter(
        (lane) => !row.items.some((item) => item.lane === lane && item.kind === "bus"),
      );
      targetLane = lanes.sort(
        (a, b) => Math.abs(b - run.targetLane) - Math.abs(a - run.targetLane),
      )[0];
    }
    const actions = [];
    if (run.tick >= readyAt) {
      if (run.targetLane !== targetLane) {
        actions.push(run.targetLane < targetLane ? "right" : "left");
      }
      const own = row.items.find((item) => item.lane === targetLane);
      const seconds = (row.start - run.distance) / speedAt(run.distance);
      if (own && !acted && seconds <= 0.25) {
        actions.push(own.kind === "low" ? "jump" : "slide");
        acted = true;
      }
    }
    run = stepRun(run, actions);
  }
  return run;
}

test("every row can be passed after a slow reaction, at every speed", () => {
  for (let seed = 0; seed < 150; seed += 1) {
    const run = playSlowly(seed, 2500);
    assert.equal(run.status, "running", `seed ${seed} at ${run.distance} m`);
    assert.equal(speedAt(run.distance), MAX_SPEED);
  }
});

test("slides outlast a barrier even at the starting speed", () => {
  assert.ok((SLIDE_TICKS / TICKS_PER_SECOND) * START_SPEED > 3);
});

test("keys and swipes map to actions", () => {
  assert.equal(getKeyAction("ArrowLeft"), "left");
  assert.equal(getKeyAction("KeyD"), "right");
  assert.equal(getKeyAction("Space"), "jump");
  assert.equal(getKeyAction("KeyS"), "slide");
  assert.equal(getKeyAction("toString"), null);
  assert.equal(getSwipeAction(10, -12), null);
  assert.equal(getSwipeAction(-40, 12), "left");
  assert.equal(getSwipeAction(40, 12), "right");
  assert.equal(getSwipeAction(5, -30), "jump");
  assert.equal(getSwipeAction(5, 30), "slide");
});
