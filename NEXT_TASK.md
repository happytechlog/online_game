# Latest update — Stronger Othello advanced AI (2026-12-28)

The advanced level now has its own search (`ai/search.ts`): make/unmake on a
typed board, iterative deepening with a transposition table, an evaluation with
frontier and anchored edge discs, exact endgame solving from 16 empty cells, and
a 1.5 second budget (was depth 5 and 0.9 seconds). Beginner and intermediate are
unchanged. Against the previous advanced AI it won all 16 games from 8 seeded
openings with both colors (average margin about 45 discs, median depth 9). All
215 tests, lint, typecheck, and the build passed, and three moves were played in
a local browser. Not measured on a phone, where the search will be shallower.
In pull request #3; not merged or deployed.

# Latest update — Lane runner (2026-12-28)

Added the bilingual 3D lane runner 도시 러너 / City Runner at `/games/lane-runner`:
a seeded fixed-step engine, a Three.js city street loaded only by this game, keyboard,
swipe, and optional on-screen buttons, pause, low graphics mode, a best score, and a
guide. It is in the catalog, recent games, and sitemap. Rules are in
`docs/game-specs/lane-runner.md`; the plan and difficulty tuning are in
`docs/plans/2026-12-28-lane-runner.md`.

Headless Chrome checks covered keyboard and emulated touch play, crash and restart,
pause, a hidden tab, WebGL loss and absence, reduced motion, low graphics, Korean and
English, damaged saved data, and widths from 320px to 1280px. All 213 automated tests,
lint, typecheck, and the production build passed. It has not been tried on a physical
phone or with a screen reader. The home hero now shows City Runner, Block Puzzle, and
Tetris, the three newest games, and its play button opens City Runner. Nothing has
been merged or deployed to production.

# Latest update — Block puzzle (2026-12-27)

Added the bilingual 8×8 block puzzle at `/games/block-puzzle` with drag, tap, and
keyboard input, combo scoring, a saved unfinished game, and a best score. Rules
are in `docs/game-specs/block-puzzle.md`; the completed plan and difficulty
tuning are in `docs/plans/2026-12-27-block-puzzle.md`.

Headless Edge checks covered emulated touch, mouse, and keyboard play, reload,
game over, reduced motion, Korean and English, and widths from 320px to 1280px.
All 193 automated tests, lint, typecheck, and the production build passed. It has
not been tried on a physical phone or with a screen reader. The home hero now
shows Block Puzzle, Geo Benchmark, and Tetris, the three newest games, and its
play button opens Block Puzzle. Nothing has been pushed or deployed.

# Latest update — Tetris desktop board balance (2026-09-25)

After review showed the first 280px desktop cap made the board too small,
increased the cap to 320px and compacted the heading and score cards. At the
reported 1023×808 Chrome viewport, the board is 301.5px wide instead of 239px,
and the title, score, HOLD/NEXT, board, and controls fit without scrolling.
Start, pause, and resume keep focus without moving the viewport. Chrome checks
also covered Korean and English, a 1280×720 desktop window, and 390×844 mobile;
controls remain at least 44px tall. Lint, typecheck, the production build, and
`git diff --check` passed. No required work remains for this fix.

# Latest update — Tetris mobile movement input (2026-09-25)

Fixed mobile left/right buttons moving twice on a short tap. The repeat controls
acted on `pointerdown`, then could act again on the delayed `click` after their
suppression flag was cleared. Pointer input now acts only on `pointerdown`;
keyboard and assistive activation continue through `click`. Mobile browser QA
covered one-cell left/right taps, a delayed click, keyboard activation, and
held repeat. All 163 automated tests, lint, typecheck, the production build,
and `git diff --check` passed. No required work remains for this fix.

# Latest update — Operator site links in the footer (2026-09-24)

Added Free Online Tools and Looplist English learning beside the operator blog
in the footer. The links open in new tabs and have Korean and English labels.
Browser QA confirmed the desktop layout, link destinations, and both language
variants. Lint, typecheck, and `git diff --check` passed. No required work
remains for this request.

# Latest update — Home hero and random picks (2026-09-24)

The home hero now shows Tetris, Geo Benchmark, and Minesweeper, the three most
recently added games. Its primary play button opens Tetris. Today's Pick
selects three distinct available games at random on each page load. Catalog
flags for the former fixed picks were removed. Verification: 163 tests passed
using Node's single-process test option, lint and typecheck passed, and the
production build completed. No required work remains for this request.
Browser QA confirmed the three hero images at a narrow viewport, distinct
recommendations after reload, and Korean and English labels.

# Latest update — Game catalog thumbnails (2026-09-24)

Replaced the game list and featured-card icon art with six lightweight SVG
thumbnails showing recognizable game scenes. Each asset is under 2.1 KB and
loads successfully. Browser checks covered all six cards at desktop width and
a single-column mobile layout without horizontal overflow. All 163 tests,
lint, typecheck, and the production build passed. No required work remains
for this request.

# Latest update — Tetris play screen revision complete (2026-09-24)

Implemented the mobile and desktop layout update, fixed the zero-height next
piece preview cells, and added the three bilingual lower guide sections.
Browser checks covered queue progression, hold, 390×844 and 320×568 mobile
layouts, 1280×900 desktop alignment, and guide content. On very short mobile
screens, the board stays usable and limited vertical scrolling is allowed.
All 163 tests, lint, typecheck, production build, and `git diff --check` passed.
No required Tetris work remains from this request.

# Latest update — Tetris step 7: final verification (2026-09-23)

Added five tests for versioned best-score persistence, monotonic saves, malformed
records, invalid score inputs, and storage failures. All 163 repository tests
passed. Lint, typecheck, production build, and `git diff --check` passed; the
build includes `/games/tetris`.

The test runner used `--experimental-test-isolation=none` because the default
test subprocess is blocked by this Windows sandbox (`EPERM`). The build passed
with elevated local process permissions after Vite's package-path helper was
blocked in the sandbox. No required Tetris work remains; await the next request.

# Latest update — Tetris step 6: bilingual accessibility review (2026-09-23)

Reviewed the Korean and English accessible UI, clarified the keyboard rotation
directions, connected the board to its keyboard guide, and gave the score HUD
definition-list semantics. In the local browser, Left/Up movement and rotation,
P pause, Enter resume, and the on-screen Move left button worked. Keyboard focus
was visibly outlined on the board and resume button. Visible game controls
measured at least 44px in both dimensions at the inspected desktop viewport; no
browser warnings or errors were reported.

Automated tests, lint, typecheck, and build remain for final verification;
storage-specific automated tests are outstanding. Next: complete that final
verification phase.

# Latest update — Tetris step 5: responsive play screen (2026-09-23)

Added the client play screen and `/games/tetris` route. The responsive board
shows the active and ghost pieces, hold and next previews, score, best score,
level, and cleared lines. Start, pause, resume, game-over, keyboard controls,
and touch buttons are connected to the deterministic engine. Movement keys
and held pointer controls repeat at a fixed delay and interval. Tetris is now
registered in the game catalog, recent-game validation, and sitemap; new best
scores use the versioned local adapter.

The screen copy is available in Korean and English through the feature content
catalog. Tests and runtime checks were not run in this phase. The next step is
the bilingual accessibility review: keyboard operation, focus visibility,
semantic labels, and 44px minimum touch targets. Automated storage tests remain
for final verification.

# Latest update — Tetris step 4: versioned best-score storage (2026-09-23)

Added `src/features/tetris/storage/` with a validated version 1 record at
`online-games:tetris:best:v1`. Invalid or malformed records load as score 0,
invalid score inputs are rejected, and saving keeps the highest score. Shared
safe-storage helpers handle JSON parse and write failures, including quota
errors.

Tests and runtime checks were not run in this phase. The next step is the
responsive Tetris play screen: board, score/level/lines, previews, game states,
keyboard support, and touch controls. Automated storage-specific tests remain
for the final verification phase.

# Latest update — Tetris step 3: deterministic engine coverage (2026-09-23)

Added 12 deterministic tests for seeded seven-bag generation, SRS kicks,
collisions, row settling, hold limits, scoring bonuses, T-Spin qualification,
level and gravity progression, lock delay, drop points, and top-out.
node --test tests/tetris-engine.test.mjs passed all 12 tests; npm test passed all 158 repository tests; npm run typecheck and git diff --check passed.

The tests exposed and fixed a T-Spin bug: hard drop alone no longer qualifies;
a successful rotation remains eligible when immediately locked. Best-score
storage validation moves to the next phase, when its versioned browser adapter
is added.
# Latest update — Tetris step 2: deterministic engine (2026-09-23)

Implemented the pure engine in `src/features/tetris/engine/` and documented the
agreed scoring, gravity, lock, rotation, spawn, and top-out rules. The game is
not yet registered in the app and has no route, UI, or browser storage.

Tests and runtime checks were not run in this phase. The user reviewed this phase
and requested a commit. The next planned phase is deterministic engine test coverage.
## Latest update — Tetris step 1: repository integration (2026-09-23)

Confirmed the App Router path /games/tetris and game id tetris.
Implementation must register the id in the game catalog and recent-game
validator, add the route to the sitemap, and use the existing bilingual
feature-copy and safe-storage patterns. The first phase was documentation-only; the engine was added in step 2.

Completed in step 3: deterministic engine coverage is now in place. The next planned phase is versioned browser-local best-score storage. Continue one phase at a time and return for review before moving on.

## Latest update — English detailed-map labels (2026-09-06)

Changed the network detail-map tiles from OpenStreetMap standard raster tiles to Esri World Street Map so country, city and road labels prioritize English. The local offline map, map controls, answer markers and tile-failure fallback are unchanged. Validate the English labels in the browser and run typecheck/lint/tests before the next commit.
# Latest update — 25-photo random pool (2026-09-06)

Completed dataset v2: 5 easy / 15 medium / 5 hard, retaining the previous five photos and adding 20 reviewed Commons photos with license/camera-location evidence, neutral local assets, metadata stripping and hash-pinned reproduction. Detailed provenance: docs/datasets/geo-benchmark-v2.md.
Each game draws 1 easy → 3 distinct medium → 1 hard. Browser crypto supplies a fresh seed after hydration and on restart; the pure seeded selector fixes the five rounds for the session. Final JSON records seed, selection version and selected IDs for reproduction. Different games can repeat photos.
Validation: 146 tests, lint, typecheck and build passed. Image preparation reproduced all 25 matching files. Tests cover 1,000 seeds, tier counts/order, uniqueness, pool coverage, input isolation and final-only seed disclosure. Browser QA completed two perfect games (seeds 42 and 43), verified different draws after restart, no early answers, matching exported IDs and reproducible final JSON; no page errors. Artifacts: work/geo-benchmark/pool-v2-qa.mjs, pool-v2-run-0.json, pool-v2-run-1.json and pool-v2-desktop.png (ignored).
All 20 additions were visually reviewed. Coordinates are publisher-provided camera locations, not survey measurements; Vienna uses its camera template instead of the separate object coordinates reported in API metadata. Difficulty remains editorial.
No required work remains for this request. No Sites configuration changes or deployment. Country/city reverse geocoding remains unimplemented; its interaction choice was not finalized.

# Latest update — map controls (2026-09-06)

Added bilingual Clear selection for editable guesses, clearing marker and coordinate inputs together. Both maps zoom around the current viewport center with buttons and mouse wheel. Submitted responses remain locked.
Validation: 143 tests, lint, typecheck and build passed. Browser QA verified clearing and center-preserving button/wheel zoom in both detailed and offline maps (work/geo-benchmark/map-controls-qa.mjs).
No hosting changes or deployment.

# Latest update — detailed map (2026-09-06)

Implemented Leaflet detail map with city, road and building tiles, zoom up to 19, click and keyboard selection, numeric-coordinate sync, localized instructions and tile-failure notice. Local Natural Earth map remains available via the offline toggle.
Validation: 143 tests, lint, typecheck and build passed. Headless Edge verified real loaded OSM tiles at zoom 14, click/numeric/keyboard selection, switching map modes, 390px overflow and simulated tile failure. Screenshot: work/geo-benchmark/detail-map.png (ignored).
No Sites changes or deployment. Detailed map requires internet; no API key needed. No required implementation remains for this request.

# Previous project notes — Geo Benchmark

## Previous focus — Geo Benchmark phase 3 (2026-09-06)

Browser MVP implemented at /games/geo-benchmark: five local photos, local world
map with click/pan/zoom/keyboard and numeric coordinates, bilingual manual input,
unknown country/city, mandatory confidence/reasoning, immediate scores, final
answers/credits, JSON export and restart. Game catalog and sitemap registered.
No hosting configuration or deployment was changed.

## Verification

- npm test: 143 passed, including 13 Geo Benchmark tests.
- npm run lint: passed.
- npm run typecheck -- --incremental false: passed.
- npm run build: passed after final JSON export changes.
- Headless Edge at 1440x1000: five rounds, map selection, immediate scores,
  no intermediate credits, five final results, download and restart passed.
- English, keyboard map selection, zoom, whitespace-only rejection, export
  structure/totals and 390px viewport overflow checks passed. No page errors.
- Desktop screenshot visually inspected. QA artifacts are in ignored
  work/geo-benchmark/ (ui-desktop.png, ui-results.png, result-test.json).

## Delivery notes

Run npm run dev and open http://localhost:3000/games/geo-benchmark.
The existing vinext runtime remains; a standalone static HTML export was not
created. Core benchmark logic/data run in the browser without a backend API.
Reload resets progress. Answers are inspectable in bundled data; screen reveal
timing is not an exam security boundary. Photo coordinates use publisher evidence
and difficulty is editorial. See docs/datasets/geo-benchmark-v1.md.

## Remaining optional work

Model integration and deployment require a new user request. No hosting work is
authorized. The requested local manual benchmark MVP is ready for user review.

## Previous focus — Minesweeper (preserved)

Minesweeper is now available at `/games/minesweeper`. It includes the pure
first-click-safe engine, versioned local active-game and best-time storage,
responsive keyboard/touch board controls, and catalog, sitemap, metadata, and
recent-game integration. Intermediate and Advanced boards now scale their
cells to the available viewport instead of requiring internal board scrolling,
and win/loss results remain fixed at the center of the viewport.

## Pending Minesweeper follow-up (preserved)

Complete device-level QA for the responsive dense board, 550ms long-press
gesture, and page-visibility timer pause on a touch device before publishing
the branch. Investigate the local `vinext start` static-asset 404 if
production-preview parity is required; the application build itself succeeds
and the built client was exercised with a temporary local asset proxy.

## Constraints

- Do not deploy or change site access without explicit authorization.
- Preserve storage schemas unless the approved interaction model genuinely
  requires a documented version change.
- Keep all user-facing copy bilingual and all controls keyboard and
  screen-reader accessible.

## Verification

- `npm test`: 130 passed, including responsive-board and centered-result
  regression assertions.
- `npm run lint`: passed.
- `npm run typecheck -- --incremental false`: passed.
- `npm run build`: passed.
- Browser QA at 614×600: Intermediate rendered 26.6px cells and Advanced
  rendered 17.5px cells with no internal or page horizontal overflow. The
  Advanced game frame measured about 456px high.
- Browser QA at 390×844: pending because local-page reload was blocked by the
  browser security policy after applying the temporary viewport.
- Browser interaction QA covered first-click safety, keyboard and secondary-click
  flagging, bilingual content, roving focus, active-game restore and timer resume.
