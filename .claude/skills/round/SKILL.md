---
name: round
description: Stage 2. Changes or adds one thing in the game and hands it over for playing again. Call it like "/round Fog should roll in at night".
argument-hint: "<one wish or one problem>"
disable-model-invocation: true
---
The owner's wish or problem: $ARGUMENTS

A round changes **one** thing. Limit: 2 hours and 0.3 million written tokens. If several wishes are in there, take the most important one and name the others at the end as next rounds.

1. `node tools/budget.mjs start round`.
2. Does the wish change what the game is? Then first change the affected line in `docs/brief.md` and show it to the owner (one question, with a suggestion). Otherwise start without asking.
3. **Small things you do yourself:** a text, a value, a bug. Otherwise agent `builder` (Opus) with a task of at most 10 lines.
4. **Check.** If what the player sees or does changes: `playtester` (Sonnet) and `checker` (Opus) at the same time, then **one** round of fixes. For a pure bug fix `npm run gate` is enough.
5. **Stop finding?** Then do not fix, but give the finding and two ways out to the owner.
6. Card into `docs/handover/`, commit, at most 12 lines in the chat. Ask for five to ten minutes of play and `/verdict`. Then halt.
