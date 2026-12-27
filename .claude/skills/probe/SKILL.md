---
name: probe
description: Stufe 1. Baut den Kern des Spiels in den fertigen Rahmen, bis der Auftraggeber zehn Minuten spielen kann. Mit "varianten" entstehen zwei oder drei Kerne nebeneinander.
argument-hint: "[varianten]"
disable-model-invocation: true
---
Zusatz: $ARGUMENTS

Ziel: Der Auftraggeber kann den Kern zehn Minuten spielen. Obergrenze: 2 Stunden und 0,5 Mio. geschriebene Tokens, mit Varianten 1 Mio. Der Ablauf steht in `docs/vorgehen.md`.

1. Ist `docs/steckbrief.md` noch leer oder nicht bestätigt: anhalten, `/neu` nennen.
2. `node tools/kosten.mjs start probe` (mit Varianten: `start varianten`). Vor jedem Agent-Start `npm run kosten`.
3. **Bauen.** Agent `erbauer`, Modell Opus. Auftrag in höchstens 15 Zeilen:
   - Bau, was „Die ersten drei Minuten“ beschreiben, so weit, dass ein Spieler zehn Minuten zu tun hat.
   - Was diesmal ausdrücklich nicht dazugehört.
   - Abgabe wie in seiner Rolle beschrieben.
   Mit Varianten: zwei oder drei Erbauer gleichzeitig. Jeder bekommt dieselbe Frage und eine andere Antwort darauf und arbeitet nur in `src/varianten/<a|b|c>/`. Danach trägst du sie in `src/main.ts` ein.
4. **Prüfen.** `spieltester` (Sonnet) und `gegenleser` (Opus) gleichzeitig. Auftrag an den Spieltester, sonst nichts: „Spiel das Spiel, das `npm run play -- start` öffnet, etwa zehn Minuten Spielzeit.“ Bei Varianten ein Spieltester je Variante, jeder mit eigenem Sitzungsnamen: „Setz vor jeden Befehl `PLAY_SESSION=<id>` und beginn mit `start "&spiel=<id>"`.“
5. **Halt-Befund?** (Über 25 % der Spielzeit gewartet, Abbruch wegen Wiederholung, ein „Nie“ verletzt.) Dann nicht nachbessern. Zeig dem Auftraggeber den Befund mit den gemessenen Zahlen und zwei Auswege, je ein Satz. Ende.
6. **Eine Runde Nachbessern.** Derselbe Erbauer bekommt die Befunde, das Wichtigste zuerst, höchstens fünf Punkte. Danach `npm run gate`. Keine zweite Prüfung.
7. **Übergabe.** Karte nach `docs/vorlagen/uebergabekarte.md` in `docs/uebergabe/` schreiben, mit `npm run kosten` für den Aufwand. Commit.
8. Zeig die Karte im Chat, höchstens 12 Zeilen. Bitte den Auftraggeber: zehn Minuten spielen, Taste N für Notizen, dann `/urteil`. Dann anhalten.

Ist die Obergrenze erreicht, bevor Schritt 7 dran ist: sofort zu Schritt 7, mit dem, was da ist.
