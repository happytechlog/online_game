# Block puzzle implementation plan

## Status

Approved on 2026-12-27; the user accepted every recommendation. The rules are in
`docs/game-specs/block-puzzle.md`. The user also asked for each step to be
verified, committed, and followed by the next step without waiting for review.

## Confirmed decisions

1. At least one piece in each new tray fits the board.
2. Pieces cannot be rotated.
3. A combo ends after three placements in a row without a clear.
4. There is no undo.
5. One unfinished game is saved and restored on return.

## Implementation sequence

1. [Complete] Confirm the open decisions and write `docs/game-specs/block-puzzle.md`.
2. [Complete] Build the pure engine in `src/features/block-puzzle/engine/`: board, piece
   catalog, placement checks, simultaneous clears, scoring, combo, seeded tray
   generation, and game over. State is serializable, including the random state.
3. [Complete] Add deterministic engine tests, and tune family weights with seeded simulated
   games.
4. [Complete] Add versioned, validated storage: best score at
   `online-games:block-puzzle:best:v1` and the active game at
   `online-games:block-puzzle:save:v1`. Test malformed data and quota failures.
5. [Complete] Build the responsive play screen with drag, tap, and keyboard input, bilingual
   copy, and the guide. Register the id in `src/config/games.ts`,
   `src/storage/recent-games.ts`, and `app/sitemap.ts`, and add a thumbnail.
6. [Complete] Review accessibility and mobile behavior in a browser.
7. [Complete] Run test, lint, typecheck, and build; update `NEXT_TASK.md`.

## Acceptance criteria

- Pieces can only be placed legally, and crossing rows and columns clear together.
- The same seed and moves always produce the same trays, score, and result.
- The game ends exactly when no remaining tray piece fits.
- Dragging does not scroll the page, and an interrupted drag never loses a piece.
- The game is fully playable by touch, mouse, and keyboard in Korean and English.
- Invalid saved data recovers safely without affecting other records.

## Risks

- **Cell size:** with 16px side margins, eight columns give about 44px cells at
  390px wide, 41px at 360px, and 36px at 320px. Below 390px the tap alternative
  misses the 44px target, so drag must be forgiving and snap to the nearest valid
  position.
- **Similarity to Tetris:** use a distinct visual style and thumbnail.

## Difficulty tuning (step 3)

Median placements over 60 seeded games with the final weights: 11 for random play,
50 for a player looking one placement ahead, and 135 for one planning a whole tray.
The first weights gave the one-ahead player only about 24, so long lines, S/Z, large
corners, and 3×3 squares were made slightly rarer.
