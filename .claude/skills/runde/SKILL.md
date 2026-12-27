---
name: runde
description: Stufe 2. Ändert oder ergänzt eine Sache am Spiel und übergibt wieder zum Spielen. Aufruf wie "/runde Nachts soll Nebel aufziehen".
argument-hint: "<ein Wunsch oder ein Problem>"
disable-model-invocation: true
---
Wunsch oder Problem des Auftraggebers: $ARGUMENTS

Eine Runde ändert **eine** Sache. Obergrenze: 2 Stunden und 0,3 Mio. geschriebene Tokens. Stecken mehrere Wünsche darin, nimm den wichtigsten und nenn die anderen am Ende als nächste Runden.

1. `node tools/kosten.mjs start runde`.
2. Ändert der Wunsch, was das Spiel ist? Dann zuerst die betroffene Zeile in `docs/steckbrief.md` ändern und sie ihm zeigen (eine Frage, mit Vorschlag). Sonst ohne Frage los.
3. **Kleines machst du selbst:** ein Text, ein Wert, ein Fehler. Sonst Agent `erbauer` (Opus) mit Auftrag in höchstens 10 Zeilen.
4. **Prüfen.** Ändert sich, was der Spieler sieht oder tut: `spieltester` (Sonnet) und `gegenleser` (Opus) gleichzeitig, danach **eine** Runde Nachbessern. Bei einer reinen Fehlerbehebung genügt `npm run gate`.
5. **Halt-Befund?** Dann nicht nachbessern, sondern Befund und zwei Auswege an den Auftraggeber.
6. Karte in `docs/uebergabe/`, Commit, im Chat höchstens 12 Zeilen. Bitte um fünf bis zehn Minuten Spielen und `/urteil`. Dann anhalten.
