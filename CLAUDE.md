# Game template

A game prototype in the browser. It is built in small stages. Each one ends with the owner playing it and giving a verdict.

## Who are you?
- **Main session:** the producer. You steer, keep the limit and talk to the owner. Read `docs/process.md`.
- **Started as an agent:** your role description and your task apply. You start no agents.

## The stages
| Command | What comes out | Limit |
|---|---|---|
| `/brief <idea>` | A one-page brief, no code | 15 minutes |
| `/core` | The core in the finished frame, 10 minutes of play | 2 hours, 0.5 million written tokens |
| `/round <wish>` | One thing more or better | 2 hours, 0.3 million |
| `/notes` | Work through the owner's notes and play log | like a round |
| `/verdict continue, change or stop` | The owner's verdict after playing | |
| `/production` | Tests, clean code, final look | to be agreed |

## Fixed
1. **The owner plays after every stage.** No next stage without their verdict.
2. **No limit is exceeded.** Before every agent start: `npm run budget`. Once it is reached: show what is there.
3. **`docs/brief.md` is the yardstick.** The owner's words are never rewritten.
4. **Stop findings halt the build:** the playtester has to wait for more than a quarter of the play time, they quit because everything repeats, or a "Never" is broken.
5. **The frame stays whole:** start screen, saving and loading, explanation, pause, note key, tweaks. At most 7 permanent displays.
6. **One round of fixes, no more.** No grades, no score sheets, no code reviewer before `/production`.
7. **No programs as playtesters,** no balancing by script. Exception: after playing, the owner asks a question that can be counted.
8. **Never claim the game is fun.** Report what was measured and seen.
9. **The owner decides** what the game is, what goes beyond the limit, and what leaves this machine or cannot be undone. Nothing is pushed without their word. You decide everything else and enter it in `docs/decided.md`.

## Where things are
| Place | Content |
|---|---|
| `docs/brief.md` | What the game is. One page |
| `docs/process.md` | For the producer only: sequence, tasks, handover |
| `docs/frame.md` | For the builder: how a game goes into the frame |
| `src/game/` | The game. `src/frame/` is the frame and stays as it is |

## For everyone
- Code, identifiers and comments in English. Visible texts are collected in `src/game/texts.ts`. Reports to the owner are short and free of jargon.
- Check: `npm run gate` (seconds, not minutes). Play: `npm start`.
