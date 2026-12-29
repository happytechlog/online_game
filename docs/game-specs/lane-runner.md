# Lane runner game specification

Approved by the user on 2026-12-28. Game id `lane-runner`, route
`/games/lane-runner`, title 도시 러너 / City Runner.

## Run

- The character runs forward automatically in one of three lanes and starts in the
  middle. The run has no end and no win state.
- One collision ends the run. There are no extra lives.
- Speed depends only on distance. It rises from 12 m/s to a cap of 26 m/s.
- The engine advances in fixed steps of 1/60 second, so the display refresh rate
  does not change the result. The same seed and inputs give the same run.

## Actions

- Left and right change the target lane at once; the move takes 0.15 seconds per
  lane. Pressing toward an outer edge does nothing.
- A jump lasts about 0.68 seconds. Lanes can be changed in the air. Jumping while
  sliding ends the slide.
- A slide lasts 0.6 seconds. Pressing it in the air drops quickly and slides on landing.
- A jump pressed up to 0.15 seconds before landing happens on landing.

## Obstacles

| Obstacle | How to pass |
| --- | --- |
| Low barrier | Jump, or use another lane |
| Overhead barrier | Slide, or use another lane |
| Parked bus | Use another lane. Its side is solid too |

- Obstacles come in rows. Every row leaves at least one lane without a bus.
- The gap between rows shrinks from 1.3 to 0.85 seconds of running. That is always enough
  to react for 0.35 seconds, cross two lanes, and then jump or slide.

- The first two rows use fewer buses.

## Coins and score

- Score is whole meters run plus 10 points per coin.
- Coins mark a passable lane and arc over low barriers. They have no other use.

## Pausing

- P, Escape, or the pause button pauses. Hiding the tab pauses automatically.
- Starting and continuing both begin with a three-second countdown.

## Controls

- Keyboard: arrow keys or WASD; Space also jumps.
- Touch: swipe left, right, up, or down. Optional on-screen buttons can be shown.

## Display

- Bright low-poly city street built from simple shapes. No sound.
- Coins, landings, and crashes throw off small particles. After a crash the character
  falls for a moment before the result opens, so a late key press does not restart.
- Low graphics mode turns off shadows and particles and lowers resolution.
- Reduced motion removes camera sway, speed effects, particles, and the fall animation.
- Without WebGL the page explains that the game cannot run. A lost WebGL context
  pauses the run until it is restored.

## Persistence

- Only the best score is saved, at `online-games:lane-runner:best:v1`. An
  unfinished run is not saved. A lower score never replaces a higher one, and
  damaged data counts as no score.
