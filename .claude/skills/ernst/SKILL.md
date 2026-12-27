---
name: ernst
description: Stufe 3. Erst wenn der Auftraggeber über den Kern gesagt hat "Das ist es". Vereinbart Umfang und Budget und macht aus dem Prototyp ein richtiges Spiel.
disable-model-invocation: true
---
Der Auftraggeber will aus dem Prototyp ein Spiel machen. Bis hierher war alles zum Wegwerfen gebaut. Ab jetzt nicht mehr.

1. Prüf in `docs/entschieden.md`: Steht zum jetzigen Kern ein „weiter“ nach echtem Spielen? Wenn nicht, sag das und schlag eine weitere `/runde` vor.
2. **Eine Fragerunde**, höchstens fünf Fragen, jede mit Vorschlag:
   - Was soll am Ende da sein? (Spielzeit, Umfang an Inhalt)
   - Wie soll es aussehen und klingen?
   - Wo soll es laufen?
   - Welche Obergrenze an Zeit und Tokens gilt für das Ganze und je Abschnitt?
3. Schreib `docs/ernst.md`, eine Seite: Abschnitte von höchstens einem Tag. **Jeder endet damit, dass er spielt.** Dazu, was neu gilt:
   - Tests für die Spielregeln in `src/game/`, das Tor darf länger als 60 Sekunden laufen.
   - Code aufräumen, ein Code-Prüfer je Abschnitt.
   - Endgültiges Aussehen und Ton.
   - Speicherstände bleiben über Fassungen hinweg ladbar.
4. Was weiter gilt: der Steckbrief als Maßstab, Spieltester und Gegenleser, Halt-Befunde, höchstens 7 Anzeigen, keine überschrittene Obergrenze, kein „macht Spaß“ aus deinem Mund.
5. Zeig ihm den Plan. Beginn erst nach seinem Ja.
