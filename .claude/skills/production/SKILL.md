---
name: production
description: Stage 3. Only once the owner has said "This is it" about the core. Agrees scope and budget and turns the prototype into a real game.
disable-model-invocation: true
---
The owner wants to turn the prototype into a game. Up to here everything was built to be thrown away. From now on it is not.

1. Check in `docs/decided.md`: is there a "continue" for the current core after real play? If not, say so and suggest another `/round`.
2. **One round of questions**, at most five, each with a suggestion:
   - What should be there in the end? (Play time, amount of content)
   - How should it look and sound?
   - Where should it run?
   - Which limit of time and tokens applies to the whole and to each section?
3. Write `docs/production.md`, one page: sections of at most one day. **Each ends with the owner playing.** Plus what applies from now on:
   - Tests for the game rules in `src/game/`, the gate may run longer than 60 seconds.
   - Clean up the code, one code reviewer per section.
   - Final look and sound.
   - Saves stay loadable across versions.
4. What continues to apply: the brief as the yardstick, playtester and checker, stop findings, at most 7 displays, no exceeded limit, no "it is fun" from your mouth.
5. Show the owner the plan. Begin only after their yes.
