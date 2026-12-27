# Game development template for Claude Code

Every new game project starts from here. The template brings two things:

1. **A finished frame** for games in the browser: start screen, saving and loading in three slots, explanation in three layers, pause, settings, note key, play log and tweaks.
2. **A way of working** for Claude Code: small stages with a fixed limit. Each one ends with you playing.

## Starting a new project
**If the template is already on your machine,** inside the template folder:
```
node tools/new-project.mjs mygame
```
This creates the folder `mygame` next to it, with a git history of its own.

**Otherwise** open an empty folder in Claude Code and say in the chat:
> Fetch the template from github.com/thream-og/game-dev-template into this folder. Without its git history, with a fresh git repository of its own. Then run npm install.

**Then, either way:** open the new folder in Claude Code, run `npm install` once, and **start a new chat**. Only a chat that begins in this folder knows the rules and the commands. There:
```
/brief A game about ...
```
A German edition of this template lives in the branch `de`.

## The commands
| Command | What happens | Your part |
|---|---|---|
| `/brief <idea>` | A one-page brief, no code | One round of at most five questions |
| `/core` | The core is built and checked, at most 2 hours | Play for 10 minutes |
| `/core variants` | Two or three cores side by side | Play each for 5 minutes, choose one |
| `/verdict continue` · `change <sentence>` · `stop` | Your verdict | One word or one sentence |
| `/round <wish>` | One thing more or better, at most 2 hours | Play for 5 to 10 minutes |
| `/notes` | Your notes and your play log are worked through | nothing |
| `/production` | The prototype becomes a real game | Only once you say: "This is it." |

## While playing
`npm start` opens the game.

| Key | |
|---|---|
| **N** | Note: one sentence is enough. Picture and saved state are stored with it |
| **H** | What is what? Names everything on the screen |
| **R** | Tweaks: change values yourself. What you leave in place becomes the new default |
| **Esc** | Menu: save, load, explanation, settings |
| **P** · **F** | Pause · full screen |

You do not have to explain anything after playing. Notes and play log are in `notes/` and get read.

## What is fixed
It fits on one page in [CLAUDE.md](CLAUDE.md). The most important points:
- You play after every stage. Nothing continues without your verdict.
- No limit is exceeded. Once it is reached, you see what is there.
- If the playtester waits too much or everything repeats, the build stops instead of being polished.

## Inspiration
This way of working grew out of an attempt of my own that turned out far too heavy. Two projects helped with the fresh start:
- [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios): the one-page brief, the handover with the sentence "Not yet played by a human", and the three verdicts.
- [OhMyGame](https://github.com/WhiteTowerAI/ohmygame): the playthrough after every change, and a game that hands its state to the tester.

Ideas were taken, no code and no text.

## Technology
Browser, TypeScript, Vite. 2D by default, 3D is prepared. Needs Node 22.18 or newer.
On a new machine run `npx playwright install chromium` once, so the gate and the playtester have a browser.
`npm run gate` checks within seconds whether everything starts, the frame is whole and the texts can be read.
The example game "Spark Catch" in `src/game/` only shows that the frame works. `/core` replaces it.

## License
MIT, see [LICENSE](LICENSE).
