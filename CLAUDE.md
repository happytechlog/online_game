# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Repository rules (style, commits, reporting, planning workflow) live in AGENTS.md and apply here:

@AGENTS.md

## Commands beyond AGENTS.md

Requires Node.js >= 22.13.

```bash
node --test tests/tetris-engine.test.mjs                               # one file
node --test --test-name-pattern="T-Spin" tests/tetris-engine.test.mjs  # one test
node --test --experimental-test-isolation=none tests/*.test.mjs        # if a sandbox blocks subprocesses (EPERM)

npm run assemble:sudoku   # seeds -> assembled release source
npm run prepare:sudoku    # source -> validated gameplay bundle (see docs/sudoku-puzzle-pipeline.md)
```

`npm test` only picks up `tests/*.test.mjs`. A test in a subdirectory, beside a
feature, or named `*.test.ts` will not run unless the script is changed.

## Runtime and build

Pages follow Next.js App Router conventions, but `dev`, `build`, and `start` run
**vinext** (Next on Vite), not the Next CLI. Build behavior is configured in
`vite.config.ts`, which targets a Cloudflare Worker (`worker/index.ts`).
`build/sites-vite-plugin.ts` is tracked source, not output: it copies
`.openai/hosting.json` into `dist/`. Leave hosting configuration and deployment
alone unless the user asks for them.

## Architecture

- **Tests run TypeScript directly in Node**, with no bundler or alias support.
  Any module reachable from a test must use relative imports with explicit
  `.ts` extensions, and JSON imports need `with { type: "json" }`. The `@/`
  alias (repository root, so `@/src/...`) is only for app and React code that
  tests do not import.
- **UI is tested as source text.** `tests/foundation.test.mjs` reads routes,
  components, content, and `app/globals.css` and matches them with regexes, so
  harmless-looking markup, copy, or color changes can fail it.
- **Game layering:** `app/games/<id>/page.tsx` exports metadata and renders the
  feature component. That client component owns session state, timers, and input,
  and calls the pure engine for every rule. Randomness is injected or seeded.
  Shared code never imports a game feature.
- **Othello advanced AI** runs in a Web Worker
  (`src/features/othello/ai/ai.worker.ts`) with request IDs, deadlines, and a
  deterministic fallback; the other levels run on the main thread.
- **Persistence:** each feature owns its schema and validator under `storage/`,
  built on the guarded helpers in `src/storage/safe-storage.ts`. Adapters take a
  `StorageLike` argument, so tests pass a fake. Keys look like
  `online-games:<game-id>:<record>:v1`.
- **Localization is client-side:** the server renders Korean, then
  `LanguageProvider` switches to the saved or browser language after hydration.
  Shared strings are in `src/i18n/messages.ts` (`t(key)`); longer game copy is in
  per-game modules in `src/i18n/`, indexed by `language`.
- **Styling:** Tailwind CSS 4, imported by `app/globals.css`, which also holds
  shared custom styles.
- **Geo Benchmark is the exception:** it has no persistence, and its detailed map
  loads Esri tiles over the network, with a bundled offline map as the fallback.
  Its photos and datasets are pinned by hash in tests.

## Adding a game

Follow `docs/adding-a-game.md`. Besides the catalog entry, these are updated by
hand: the `GameCatalogItem["id"]` union in `src/config/games.ts`, the `GAME_IDS`
set in `src/storage/recent-games.ts`, and `app/sitemap.ts`. An ID missing from
`GAME_IDS` makes the entire stored recent-games record fail validation once that
game is recorded. `geo-benchmark` is currently absent from the set, which is
harmless only because it never calls `markGameAsRecent`.

## Where decisions live

- `docs/DECISIONS.md`: structural decisions and their consequences.
- `docs/game-specs/<id>.md`: the behavior contract; read it before changing rules.
- `NEXT_TASK.md`: running status log, newest entry first.
- `PLANS.md` and `docs/plans/`: roadmap and dated execution plans.
