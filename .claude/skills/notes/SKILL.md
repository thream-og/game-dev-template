---
name: notes
description: Works through the owner's notes (N key) and play log without questioning them.
disable-model-invocation: true
---
The owner has played. Read what they left behind before you ask anything.

1. `npm run notes -- pictures`. Read every note and look at its picture.
2. Read the play log: first effective action, time without input, clicks on nothing, most frequent action, where they stopped, which tweaks they changed.
3. Sort:
   - **At once:** bugs, texts, values. Changed tweaks become the new defaults.
   - **A round:** wishes that need building. As a list, the most important first.
   - **The owner's decision:** what contradicts the brief or changes the game. At most one bundled question, with a suggestion.
4. If the log shows a lot of idle time (more than a quarter without click or key) or quitting after many identical actions, say that first. It weighs more than any single note. Reading counts as idle time too: look at the screen and the actions before it to see what they were doing.
5. Do "At once" (`node tools/budget.mjs start round`, then `npm run gate`, commit).
6. `node tools/notes.mjs done`. Enter one line per note in `docs/decided.md` under "From your notes".
7. Report in the chat: half a sentence per note (done, noted as a round, question). Then your suggestion for the next round.
