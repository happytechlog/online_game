# Lane runner implementation plan

## Status

Approved on 2026-12-28; the user accepted every recommendation. The rules are in
`docs/game-specs/lane-runner.md`. All steps are complete except a test on a physical
phone and with a screen reader.

## Confirmed decisions

1. One hit ends the run.
2. Coins only add score.
3. The setting is a bright low-poly city street, as in the concept image.
4. There is no sound at first.
5. The name is 도시 러너 / City Runner, with id `lane-runner`.
6. Three.js is a new dependency, loaded only by this game.

## Rules outline

- The character runs forward automatically in one of three lanes. The run has no
  end and no win state, and speed rises gradually to a fixed cap.
- Actions are move left, move right, jump, and slide. An action pressed slightly
  early is remembered briefly so that it is not lost.
- A low barrier is jumped, an overhead barrier is slid under, and a bus must be
  avoided by changing lanes.
- Every generated section has at least one route that is reachable with the
  reaction time available at the current speed.
- Score is distance plus a fixed bonus per coin.
- Obstacles come from a seeded generator. The same seed and inputs give the same run.
- The game pauses when the tab is hidden and resumes after a countdown.
- Only the best score is saved, at `online-games:lane-runner:best:v1`. An
  unfinished run is not saved.

## Controls

- Keyboard: arrow keys or WASD; Space also jumps; P or Escape pauses.
- Touch: swipe in four directions, with optional on-screen buttons of at least 44px.

## Technical approach

- `engine/` is pure TypeScript with a fixed time step. It holds lanes, jump and
  slide state, collisions, generation, speed, and score, and never imports Three.js.
- `render/` reads engine state and draws it. A browser-only session module owns the
  frame loop, and the player component owns input and menus. Models are built from simple shapes, with no downloaded assets.
- Three.js is loaded dynamically in the browser after the page renders.
- If WebGL is unavailable or its context is lost, show a clear message or recover.
- Low graphics mode turns off shadows and lowers resolution. Reduced motion
  removes camera sway and speed effects.

## Implementation sequence

1. [Complete] Confirm the open decisions, write the spec, and record the Three.js
   decision in `docs/DECISIONS.md`.
2. [Complete] Build the engine and deterministic tests, including a check over many
   seeds that every section can be passed at every speed.
3. [Complete] Build a playable 3D prototype with keyboard and touch input. The user
   reviews its feel before visual work continues. The user kept the speed, jump, and
   lane-change values and found the obstacles slightly easy, so the gap went from
   1.5–1 to 1.3–0.85 seconds, with fewer open lanes and slightly more buses.
4. [Complete] Finish the character, street, obstacles, effects, and graphics modes.
5. [Complete] Add best-score storage and tests for damaged data and quota failures.
6. [Complete] Add bilingual copy, the guide, metadata, thumbnail, and site
   registration, including `GAME_IDS` and the sitemap.
7. [Complete except physical phone and screen reader] Check accessibility, performance, and mobile layouts; run test, lint,
   typecheck, and build; update `NEXT_TASK.md`.

## Acceptance criteria

- No generated section is impossible to pass.
- The same seed and inputs produce the same result at any display refresh rate.
- Other game pages do not download Three.js.
- The game is playable by keyboard and touch in Korean and English.
- Leaving the tab or losing the WebGL context never causes an unseen crash.

## Risks

- **Performance:** older phones may not hold 60 frames per second. Reuse objects and
  limit draw calls, and test on a physical phone.
- **Feel:** lane-change, jump, and speed values need tuning by play, so step 3 has a
  review point.
- **Accessibility:** a fast visual game cannot be fully playable by screen reader.
  Menus, results, and the guide still must be.
