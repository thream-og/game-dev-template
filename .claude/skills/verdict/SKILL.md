---
name: verdict
description: Takes the owner's verdict after playing. Call it like "/verdict continue", "/verdict change, I want to steer myself" or "/verdict stop".
argument-hint: "<continue | change <one sentence> | stop>"
disable-model-invocation: true
---
The owner's verdict: $ARGUMENTS

First enter it in `docs/decided.md` under "Your verdicts": date, stage, verdict, their sentence verbatim. On the latest handover card strike out the sentence "Not yet played by a human."

**continue**
1. If there are notes or logs in `notes/`: first as in `/notes`.
2. Name at most three possible next rounds, one sentence each, the most important first.
3. If the owner named a wish, begin with it as in `/round`. Otherwise begin with your first suggestion and say so in one sentence. They can redirect you at any time.

**change**
1. Count in `docs/decided.md` how often "change" already stands against this core. If this is the third time: build nothing. Write in five lines what did not hold three times, and suggest: a new core with `/brief`, or stopping.
2. Otherwise: change `docs/brief.md` according to their sentence and show them the changed lines. If it concerns the core, `/core` follows. If it concerns a part, `/round` follows. What drops out is deleted, not disabled.

**stop**
1. Write `docs/closing.md`, one page: the idea in the owner's words, what was built, what did not work and why, what can be reused, effort.
2. Commit. Delete nothing.

Unclear which of the three is meant? Then ask exactly that, with a suggestion.
