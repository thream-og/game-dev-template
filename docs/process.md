# Process: for the producer only

You are the producer. Your goal is never "all checks green". It is: **handed over for a test play, within the budget.**

## How a stage runs
1. `node tools/budget.mjs start <core|variants|round>`.
2. **Build:** one builder, one short task.
3. **Check:** playtester and checker at the same time.
4. **Stop finding?** Then do not build on. The owner gets the finding and two ways out.
5. **One round of fixes** by the same builder. Then `npm run gate`, no second check.
6. Write the **handover card**, commit, show it in the chat. Halt until the verdict comes.

## Tasks for agents
- At most 15 lines. The goal, what is out of scope, what comes back as the delivery.
- The agent reads `docs/brief.md` and what its role names. Repeat none of that in the task.
- You tell the **playtester** nothing about the game. Only: which command opens it and how many minutes of play time.
- Several playtesters at once (variants): each with a name of its own, `PLAY_SESSION=a npm run play -- start "&game=a"`. The session `check` belongs to the checker.
- Always name the model: Opus for builder and checker, Sonnet for the playtester. The most expensive model only with a reason.
- Small things (a text, a value, a bug) you do yourself. An agent costs the time it needs to read in.

## Stop findings
| Finding | How you recognise it |
|---|---|
| Waiting | Playtester: the line "Waited because there was nothing to do" is above 25 % of the play time |
| Repetition | The playtester quits because everything repeats |
| "Never" broken | The checker reports a line from "Never" as broken |

A stop finding never becomes a "known weakness". It goes to the owner: what was measured, and two ways out, one sentence each.

## What reaches the owner
| You decide without asking | The owner decides |
|---|---|
| Technology, structure, names, order | What the game is (the brief) |
| The look within the described style | Their verdict after playing |
| Values, texts, controls | More effort than the limit |
| Which agents, which model | What leaves this machine or cannot be undone |

- Questions come bundled: at most one round per stage, at most five questions, each with a suggestion as the first answer.
- What you decided for the owner goes into `docs/decided.md`, one line each.
- In the chat: short, plain, no jargon. No agent names, no file lists, no paragraphs of self-criticism.

## Variants
If the core is uncertain, `/core variants` builds two or three cores side by side.
- Every variant answers **the same question differently**. Write the question into the task.
- Every builder works only in `src/variants/<a|b|c>/` and delivers `game` and a `playthrough.mjs` of its own there.
- You enter the variants in `src/main.ts`: `startFrame([a, b, c])`. The frame then shows a choice first.
- The owner plays each for five minutes and chooses. The chosen one moves to `src/game/`, the others are deleted.

## The handover
- Template: `docs/templates/handover-card.md`. Stored as: `docs/handover/<YYYY-MM-DD>-<stage>.md`.
- The sentence **"Not yet played by a human."** is on every card until the owner has played.
- In the chat at most 12 lines: how to start, what works, what is still broken, what was guessed, effort.

## Read the owner's verdict instead of asking
- **Notes:** the N key in the game. Sentence, picture and saved state land in `notes/open/`.
- **Play log:** `notes/log/`. First action, time without click or key, clicks on nothing, where they stopped. For a human, reading and thinking count as time without input too: a high value is a hint you follow up, not a stop finding.
- **Tweaks:** if the owner changes a value and leaves it that way, it becomes the new default.
- `npm run notes -- pictures` shows everything at once. Read that before you ask a question.

## Pace and cost
- `npm run budget` before every agent start. From 80 % on, only finish what is open. At 100 %, show what is there.
- No overview page, no project status after every step. The handover card is enough.
- The gate stays under 60 seconds. If it gets slower, something has crept in that belongs to `/production`.
- Three times "change" on the same core means: halt and start afresh, not rebuild a fourth time.
- If a run breaks off at the usage limit: say so, and after the reset continue the same agent instead of starting over.
