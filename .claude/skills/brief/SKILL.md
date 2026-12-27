---
name: brief
description: Stage 0. Turns an idea into a one-page brief, without code. Call it like "/brief A game about a lighthouse keeper".
argument-hint: "<idea in your own words>"
disable-model-invocation: true
---
The owner's idea, verbatim: $ARGUMENTS

Goal: `docs/brief.md` is filled in and the owner has seen it. No code. Limit: 15 minutes.

1. `node tools/budget.mjs start brief`.
2. Write down for yourself the **first three minutes**: what the player sees and what they do, with times. Where you have to guess is where the first question lies.
3. Write down the **two most obvious wrong readings** of the idea. One sentence each: what would the player then do for a minute? (Example: "manage many lighthouses" versus "run one lighthouse yourself".)
4. Ask **one round of at most five questions**, each with your suggestion as the first answer. Always included:
   - Which reading is right? The right one and the two wrong ones are on offer.
   - What must never happen?
   Further questions only if the answer changes the game. You never ask about technology, names or values. "You decide" is a valid answer.
5. Fill `docs/brief.md` following `docs/templates/brief.md`. One page, at most 45 lines. "Your words" is copied, never rewritten. The rejected readings stand struck out under "Not what was meant".
6. Enter in `docs/decided.md` what you decided without asking: one line each.
7. Put the game's name into `CLAUDE.md` (heading) and `package.json`. Commit.
8. Show in the chat only: the first three minutes, "Never" and "Out of scope". Close with: "Is that right? Then `/core`." If two readings both sound good, suggest `/core variants`.
