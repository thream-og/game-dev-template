---
name: neu
description: Stufe 0. Macht aus einer Idee einen Steckbrief auf einer Seite, ohne Code. Aufruf wie "/neu Ein Spiel über einen Leuchtturmwärter".
argument-hint: "<Idee in eigenen Worten>"
disable-model-invocation: true
---
Idee des Auftraggebers, wörtlich: $ARGUMENTS

Ziel: `docs/steckbrief.md` ist gefüllt und der Auftraggeber hat ihn gesehen. Kein Code. Obergrenze 15 Minuten.

1. `node tools/budget.mjs start brief`.
2. Schreib für dich die **ersten drei Minuten** auf: was der Spieler sieht und was er tut, mit Zeiten. Wo du raten musst, liegt die erste Frage.
3. Schreib die **zwei naheliegendsten falschen Lesarten** der Idee auf. Je ein Satz: Was täte der Spieler dann eine Minute lang? (Beispiel: „viele Leuchttürme verwalten“ gegen „einen Leuchtturm selbst betreiben“.)
4. Stell **eine Runde von höchstens fünf Fragen**, jede mit deinem Vorschlag als erster Antwort. Immer dabei:
   - Welche Lesart stimmt? Die richtige und die zwei falschen stehen zur Wahl.
   - Was darf nie vorkommen?
   Weitere Fragen nur, wenn die Antwort das Spiel ändert. Technik, Namen und Werte fragst du nie. „Entscheide du“ ist eine gültige Antwort.
5. Füll `docs/steckbrief.md` nach `docs/vorlagen/steckbrief.md`. Eine Seite, höchstens 45 Zeilen. „Deine Worte“ wird kopiert, nie umgeschrieben. Die abgelehnten Lesarten stehen durchgestrichen unter „So war es nicht gemeint“.
6. Trag in `docs/entschieden.md` ein, was du ohne Frage entschieden hast: je eine Zeile.
7. Setz den Namen des Spiels in `CLAUDE.md` (Überschrift) und `package.json`. Commit.
8. Zeig im Chat nur: die ersten drei Minuten, „Nie“ und „Gehört nicht dazu“. Schließ mit: „Stimmt das so? Dann `/probe`.“ Klingen zwei Lesarten beide gut, schlag `/probe varianten` vor.
