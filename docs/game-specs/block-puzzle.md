# Block puzzle game specification

Approved by the user on 2026-12-27. Game id `block-puzzle`, route
`/games/block-puzzle`, title 블록 퍼즐 / Block Puzzle.

## Board and turn

- The board is 8×8 and starts empty.
- The player gets a tray of three pieces and places them in any order. A new tray
  is dealt only after all three are placed.
- A piece must fit entirely inside the board on empty cells. Pieces cannot be
  rotated, moved after placement, or undone. Nothing falls after a clear.
- After a placement, every full row and column is found first, then all are
  cleared together. Crossing lines count separately and share their cell.
- The game ends when no remaining tray piece fits. Check after clears and after
  dealing. There is no time limit and no win state.

## Pieces

There are 37 fixed pieces. Each orientation is a separate piece.

| Family | Cells | Orientations |
| --- | --- | --- |
| Single | 1 | 1 |
| Lines of 2, 3, 4, 5 (four families) | 2–5 | 2 each |
| Small corner | 3 | 4 |
| 2×2 square | 4 | 1 |
| L and J | 4 | 8 |
| T | 4 | 4 |
| S and Z | 4 | 4 |
| Large corner (3×3 outline) | 5 | 4 |
| 2×3 rectangle | 6 | 2 |
| 3×3 square | 9 | 1 |

## Dealing

- Each slot draws a family by weight, then an orientation uniformly. The weights
  live in the engine's piece catalog. Duplicates are allowed.
- If none of the three drawn pieces fits the board, one random slot is redrawn
  from the pieces that do fit, using the same weights. A single cell always fits,
  because a board can never stay full after clears.
- The guarantee covers one piece only. The other pieces may become unplaceable,
  which is how a game ends.
- Dealing is seeded. The same seed and moves give the same game.

## Scoring

- Placement: 1 point per cell.
- Clear: `10 × n × (n + 1) / 2` for `n` lines at once, so 10 / 30 / 60 / 100 /
  150 / 210 for 1–6 lines. One placement cannot clear more than six.
- Combo: a clearing placement raises the combo by one, starting at 1. Clear points
  are multiplied by the new combo, up to 8. The combo resets to 0 after three
  consecutive placements without a clear and continues across trays.
- Emptying the board adds 200 points, not multiplied.

Example: a 4-cell piece that clears two lines and raises the combo to 3 scores
`4 + 30 × 3 = 94`.

## Controls

- Drag (touch, pen, mouse): the piece follows the pointer and is lifted above a
  finger. The landing cells and the lines that would clear are previewed. It snaps
  to the nearest valid position within one cell; releasing elsewhere returns it.
- Tap: select a piece, then tap a board cell. The piece is centered on that cell,
  snapping to a nearby valid position.
- Keyboard: 1–3 selects a piece, arrow keys move the preview, Enter or Space
  places it, and Escape cancels.
- Pieces that currently fit nowhere are dimmed.

## Persistence

- One unfinished game is saved after every placement at
  `online-games:block-puzzle:save:v1` and restored on return. It is removed when
  the game ends. A new game started over progress requires confirmation.
- The best score is saved at `online-games:block-puzzle:best:v1`.
- Both records are device-local, versioned, and validated on their own, so one
  damaged record does not affect the other.
