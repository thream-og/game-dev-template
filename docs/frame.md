# The frame: for the builder

The frame (`src/frame/`) brings what every prototype needs: start screen, saving and loading, explanation, pause, settings, note key, play log, tweaks. You build only the game in `src/game/`. You change nothing in the frame. If it lacks something, report that in your delivery.

## A game is a `GameDefinition`
All fields are commented in `src/frame/types.ts`. The example in `src/game/` shows each of them in use.

| Field | What for |
|---|---|
| `newState(seed)` | New game. The state is **plain data** (JSON), randomness lives inside it (`src/frame/rng.ts`) |
| `update(state, dt, sim)` | Time passes, fixed step of 1/60 s. No DOM, no clock, no `Math.random` |
| `mount(ctx)` | Builds the view once and returns `render(state, seconds)` |
| `howTo` | The page "How to play". Four short blocks are enough |
| `guide` | Guided first minutes: one sentence per step and `done(state)`. The hint only disappears once the player has really done it |
| `tweaks` | Values the owner changes inside the game (R key). Always read them with `sim.tweak(id)` |
| `summary(state)` | One line for the save slot |
| `outcome(state)` | Won or lost. Without an ending: leave it out |
| `describe(state)` | Numbers for tools and the playthrough. Never for the player |

## In the view (`ctx`)
- `ctx.stage`: the surface of 1920×1080. Canvas, DOM or a 3D renderer, the frame scales everything to the window.
- `ctx.act(name, change)`: **every action of the player goes through here.** It is logged. Return `false` if nothing happened.
- `ctx.onPointer`, `ctx.onKey`: input in screen coordinates. Return `true` if the click meant something, otherwise it counts as a click on nothing.
- `ctx.hud.add(name, { place, explain })`: a permanent display. **At most 7** including the frame's key strip, so 6 for you. A new one replaces an old one.
- `labels(state)` in the view: names for things on the surface. The H key shows them.
- `ctx.say(text)`: a short line for the player. **Whenever a click has no effect:** tell them why ("The lantern is full.").
- `ctx.log(name)`, `ctx.sound(name)`: an event for the log, a short sound.

## Keys
The frame owns: **Esc, P, H, N, R, F**, plus **+ and −** if the game sets `speeds`. All others are free.

## Rules
- **No waiting for bars.** If the player only watches until something is full, the core is wrong, not the value.
- The player reaches the first meaningful action within 60 seconds without help. The first `guide` step says what to do.
- A hint with `at` points at something that stands still. Without `at` it sits at the top centre. No hint covers what the player is supposed to click right now.
- Everything fits on one screen. No scrolling. Font size from 18 px, in the canvas too.
- Visible texts go into `src/game/texts.ts`. Code in English.
- Grey shapes are enough until the owner says "This is it". No image files, no sound except `ctx.sound`.
- Old saves can no longer be loaded? Raise `saveVersion`.

## Delivery
1. `src/game/playthrough.mjs` plays the core through once, to the end if possible. The gate takes a picture afterwards. Rewrite it to fit the game.
2. `npm run gate` ends with `GATE OK`. Look at the pictures in `artifacts/shots/` before you deliver.
3. Report, at most 20 lines: every line of the brief as **built, missing or different**; what you guessed; what is broken.

No further tests, no programs that play the game, no balancing by script. That only comes with `/production`.

## Variants and 3D
- Variants live in `src/variants/<a|b|c>/` with an `index.ts` and a `playthrough.mjs` of their own. The `id` of the game is the name of the folder.
- 3D: `npm install three`, attach the renderer to `ctx.stage` in `mount`, set `preserveDrawingBuffer: true` (for the picture that goes with a note). The frame stays the same.
