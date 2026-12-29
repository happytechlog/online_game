# Architecture Decisions

Record important structural decisions here after they are agreed. Product rules
belong in `docs/game-specs/`, and temporary options belong in dated files under
`docs/plans/`.

## 2026-08-03 — Keep Minesweeper progress and records device-local

### Decision

Minesweeper keeps one unfinished game and per-preset best times in validated,
versioned local storage. The gameplay model otherwise follows the classic
Windows interaction pattern: fixed Beginner, Intermediate, and Advanced
presets; first-click safety; right-click mark cycling; classic chording; and
inline win/loss feedback. Mobile and assistive-technology adaptations use a
Flag mode, an explicit surrounding-cells action, semantic cell state, and
keyboard controls.

### Consequences

- Reload and return visits preserve an unfinished board without an account or
  remote service.
- Best times are device-local and cannot be presented as a global leaderboard.
- The first reveal must be modeled separately from a generated board so the
  clicked cell can be guaranteed safe and the ready state can be saved.
- Narrow screens require an internally scrollable board to preserve 44px
  interaction targets for the fixed Advanced preset.
- The complete behavior contract, including the deliberate classic risk of an
  incorrect-flag chord, lives in `docs/game-specs/minesweeper.md`.

## 2026-07-27 — Bundle pre-verified Sudoku puzzles

### Decision

Sudoku gameplay selects puzzles from a local set prepared before release.
Puzzle generation and verification do not run in the player's browser. Every
bundled puzzle must pass deterministic checks for a unique solution and its
assigned difficulty before it is included. The validation process must also
solve the puzzle to completion with the approved logical-technique catalog;
backtracking may verify uniqueness but cannot qualify a puzzle as logically
solvable or determine its player-facing difficulty. The player-facing rating is
the hardest required approved technique: singles for Easy; locked candidates
and pairs for Medium; triples and X-Wing for Hard; and XY-Wing, Swordfish, or
logical chains for Expert.

### Consequences

- New games start immediately without runtime generation work.
- Released puzzles have stable, testable difficulty classifications.
- Puzzle variety is finite: bundle 100 puzzles per difficulty and persist
  per-difficulty selection history locally to avoid repeats until that
  difficulty's set is exhausted.
- A development-time preparation and validation process is required, but it is
  not part of the shipped gameplay runtime.

## 2026-07-27 — Persist one active Sudoku game

### Decision

Keep at most one unfinished Sudoku game in versioned local storage. Autosave
entries, notes, remaining hints, and accumulated elapsed time after every
state-changing action. Restore it paused with Continue and New Game choices.
Undo and redo history are session-only and reset after reload.

### Consequences

- Reload and return visits preserve meaningful progress without counting
  inactive time.
- Starting a selected new puzzle requires confirmation before unfinished
  progress is replaced.
- Completion clears the active save but preserves per-difficulty best times and
  puzzle selection history.
- Runtime validation must isolate invalid payloads so one damaged record does
  not erase unrelated valid records.

## 2026-07-27 — Bound Expert logical chains to X-Chains

### Decision

The Sudoku MVP interprets the approved Expert "logical chains" technique as a
single-digit X-Chain. Candidate nodes for one digit are connected by strong
links when that digit appears in exactly two cells of a row, column, or box,
and by weak links when the two cells are peers. The solver considers only
simple paths that start and end with a strong link, alternate strong and weak
links, and contain three or five links. If both endpoints see another
candidate for the same digit, that candidate can be eliminated.

Search order is deterministic by digit, cell index, link type, and neighbor
index. Paths cannot repeat a candidate node, and the five-link maximum is part
of the MVP contract.

### Consequences

- Player-facing Expert hints remain finite, reproducible, and explainable as
  one highlighted chain plus its eliminated candidates.
- Backtracking, forcing chains, multi-digit alternating inference chains, and
  chains longer than five links remain outside player-facing classification.
- The preparation pipeline may reject otherwise valid puzzles that require a
  broader chain catalog; bundled Expert puzzles must solve within this bound.

## 2026-07-27 — Make Sudoku bundle preparation atomic and deterministic

### Decision

Keep the preparation logic as a pure, React-independent module and expose it
through a development-only file command. Treat the versioned JSON source as
untrusted input. If any entry fails shape, duplicate, uniqueness, solution,
logical-completion, or difficulty checks, emit no bundle. Normalize grids and
sort accepted puzzles by difficulty and ID before serialization.

### Consequences

- Gameplay can consume a stable local artifact without shipping preparation
  code in its route bundle.
- Reordered equivalent inputs produce the same release artifact.
- A partially valid source cannot accidentally become a partial release set.
- Validation reports remain deterministic and include per-difficulty counts
  for accepted entries.

## 2026-07-28 — Assemble the Sudoku release set reproducibly

### Decision

Build the first 400-puzzle release source from four already verified
difficulty seeds. Deterministically add or exchange givens, apply
Sudoku-preserving row, column, transpose, and digit permutations, and retain
only candidates that still match the seed's declared logical difficulty.
After assembly, pass the complete source through the atomic preparation
pipeline again before producing the gameplay artifact.

Keep the small seed source, assembled release source, generated gameplay
bundle, and assembly command as separate committed inputs and outputs.

### Consequences

- The release source and gameplay bundle can be reproduced without a remote
  generator or external service.
- Every shipped grid is distinct and receives full uniqueness, solution,
  logical-completion, and difficulty validation.
- Variants share ancestry with one verified seed per difficulty. Future bundle
  revisions can add independently sourced seeds without changing the gameplay
  format or loader.


## 2026-09-06 — Geo Benchmark: manual responses and fixed local data

Use manually entered model responses and a fixed photo dataset managed as JSON.
Do not introduce login, a database, a backend, Street View APIs, or automatic
external model calls for this MVP. Prefer static delivery and verify compatibility
with the existing build before finalizing integration.

Photo redistribution terms, sources, and camera coordinates must be verified.
Show round scores immediately and reveal actual locations and answers only
after five rounds. Client-delivered answers are inspectable; delayed display
is a UI rule, not secret-answer security.

Product rules: [Geo Benchmark](game-specs/geo-benchmark.md).
Execution plan: [MVP plan](plans/2026-09-05-geo-benchmark-mvp.md).

## 2026-09-06 — Geo Benchmark local browser UI
Use the existing React/vinext app with client-only benchmark state and bundled photos/JSON. Bundle a Natural Earth v5.1.2 SVG instead of a remote map SDK or tile API. Provide click, pan, zoom, keyboard and numeric coordinate input. Reveal answers and attribution only after five submissions; allow final JSON download with dataset/scoring versions. Reload resets progress. No backend, login, persistence or model API is added. Hosting configuration and deployment remain outside the user-authorized scope.

## 2026-09-06 — Geo Benchmark detailed map
User requested readable details when zooming. Use client-loaded Leaflet 1.9.4 and HTTPS Esri World Street Map raster tiles, which prioritize English map labels, with visible linked attribution and normal browser caching. No prefetch, bulk download, tile proxy, API keys or server added. See https://www.esri.com/en-us/legal/terms/full-master-agreement and https://leafletjs.com/reference.html . Keep the local Natural Earth map as a manual offline fallback. This changes the default map from offline to network-dependent; photo assets remain local. Public map tiles are suitable for this local MVP; review tile-provider capacity/policy before a wider release. Sites configuration and deployment remain untouched.

## 2026-09-06 — Geo Benchmark 25-photo pool and random rounds
User requested 5 easy / 15 medium / 5 hard photos and a 1 easy → 3 medium → 1 hard random game. Dataset v2 retains the original five and adds 20 reviewed real Commons photos with local files, pinned revision/license/camera-location evidence and hashes. Photo pools and selected round datasets share a validated data shape; the parser accepts the legacy 5-photo 1/3/1 shape for existing fixtures and the new 25-photo 5/15/5 shape.
A pure seeded partial Fisher-Yates draw selects without replacement within each tier. The browser supplies a fresh crypto seed after hydration and on restart. The seed and algorithm version accompany selected photo IDs only in final result JSON. No storage, server, model API or hosting changes. Per-game samples may differ in difficulty despite the same tier mix; export identifiers permit reproduction.

## 2026-09-23 — Integrate Tetris as a local App Router game

### Decision

Use the tetris game id at /games/tetris, with the feature isolated under
src/features/tetris/. Keep the rules engine pure and deterministic, and
store the browser-local best score through a versioned storage adapter that
uses the shared safe-storage helpers. Register the game in the catalog, recent
game validation, and sitemap. Keep all player-facing copy bilingual. Do not
add accounts, a backend, or an online leaderboard.

### Consequences

- The game remains usable without a network connection after the site loads.
- Browser storage stays outside the engine and is validated as untrusted input.
- Route discovery, recent-game history, and search cards all use the existing
  app integration points.

## 2026-09-23 — Tetris deterministic engine rules

Keep Tetris rules independent from React and browser APIs. Generate pieces with
a seeded seven-bag queue and use the Super Rotation System kick data. The board
has four hidden rows above the 20 visible rows. Keep scoring, combo, back-to-
back, lock delay, gravity progression, hold restrictions, and top-out rules
explicit in `docs/game-specs/tetris.md`. Gravity caps at level 15 while the
score level continues to rise. Inputs apply synchronously to the active piece
without a pre-spawn rotation buffer.

## 2026-12-27 — Block puzzle: deterministic trays with one guaranteed piece

### Decision

Add `block-puzzle` as a browser-only game under `src/features/block-puzzle/` with a
pure engine. Trays come from a seeded generator whose state is part of the game
state. Each new tray has at least one piece that fits. Rotation and undo are left
out. One unfinished game and the best score are stored locally.

### Consequences

- A saved game continues with the same future trays, so reloading cannot reroll.
- A game never ends at the moment of dealing, only through the player's placements.
- Changing piece weights or ids can change or invalidate saved games; ids are part
  of the storage schema.

## 2026-12-28 — Lane runner: Three.js for one game only

### Decision

Add Three.js, pinned to an exact version, to draw `lane-runner`. Import it only from
`src/features/lane-runner/render/`, which the game loads dynamically in the browser.
Rules stay in a pure fixed-step engine that never imports it. Models are built in
code, so no 3D assets are downloaded.

### Consequences

- Other pages do not download the library.
- Rules, generation, and collisions are tested in Node without a graphics context.
- The game needs WebGL and must explain itself when WebGL is missing or lost.
