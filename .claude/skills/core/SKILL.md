---
name: core
description: Stage 1. Builds the core of the game into the finished frame until the owner can play for ten minutes. With "variants", two or three cores are built side by side.
argument-hint: "[variants]"
disable-model-invocation: true
---
Addition: $ARGUMENTS

Goal: the owner can play the core for ten minutes. Limit: 2 hours and 0.5 million written tokens, with variants 1 million. The sequence is in `docs/process.md`.

1. If `docs/brief.md` is still empty or not confirmed: halt, name `/brief`.
2. `node tools/budget.mjs start core` (with variants: `start variants`). Before every agent start `npm run budget`.
3. **Build.** Agent `builder`, model Opus. Task in at most 15 lines:
   - Build what "The first three minutes" describe, far enough that a player has ten minutes of things to do.
   - What is explicitly out of scope this time.
   - Delivery as described in its role.
   With variants: two or three builders at the same time. Each gets the same question and a different answer to it, and works only in `src/variants/<a|b|c>/`. Afterwards you enter them in `src/main.ts`.
4. **Check.** `playtester` (Sonnet) and `checker` (Opus) at the same time. Task for the playtester, nothing else: "Play the game that `npm run play -- start` opens, about ten minutes of play time." With variants one playtester per variant, each with a session name of its own: "Put `PLAY_SESSION=<id>` in front of every command and begin with `start "&game=<id>"`."
5. **Stop finding?** (Waited for more than 25 % of the play time, quit because of repetition, a "Never" broken.) Then do not fix. Show the owner the finding with the measured numbers and two ways out, one sentence each. End.
6. **One round of fixes.** The same builder gets the findings, the most important first, at most five points. Then `npm run gate`. No second check.
7. **Handover.** Write the card following `docs/templates/handover-card.md` into `docs/handover/`, with `npm run budget` for the effort. Commit.
8. Show the card in the chat, at most 12 lines. Ask the owner: play for ten minutes, N key for notes, then `/verdict`. Then halt.

If the limit is reached before step 7 is due: go to step 7 at once, with what is there.
