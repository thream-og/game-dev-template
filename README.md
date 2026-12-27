# Spielvorlage

Von hier startet jedes neue Spielprojekt. Die Vorlage bringt zwei Dinge mit:

1. **Einen fertigen Rahmen** für Spiele im Browser: Startbildschirm, Speichern und Laden in drei Plätzen, Erklärung in drei Schichten, Pause, Einstellungen, Notiztaste, Spielprotokoll und Regler.
2. **Ein Vorgehen** für Claude Code: kleine Stufen mit fester Obergrenze. Jede endet damit, dass du spielst.

## Neues Projekt beginnen
**Liegt die Vorlage schon auf dem Rechner,** im Ordner der Vorlage:
```
node tools/new-project.mjs meinspiel
```
Das legt daneben den Ordner `meinspiel` an, mit eigener Git-Geschichte.

**Sonst** einen leeren Ordner in Claude Code öffnen und im Chat sagen:
> Hol die Vorlage von github.com/thream-og/game-dev-template, Zweig de, in diesen Ordner. Ohne deren Git-Geschichte, mit eigenem neuen Git. Dann npm install.

**Danach in beiden Fällen:** den neuen Ordner in Claude Code öffnen, einmal `npm install`, und **einen neuen Chat beginnen**. Erst ein Chat, der in diesem Ordner beginnt, kennt die Regeln und die Befehle. Dort:
```
/neu Ein Spiel über ...
```
Die englische Fassung dieser Vorlage liegt im Zweig `main`.

## Die Befehle
| Befehl | Was passiert | Dein Anteil |
|---|---|---|
| `/neu <Idee>` | Steckbrief auf einer Seite, kein Code | Eine Runde von höchstens fünf Fragen |
| `/probe` | Der Kern wird gebaut und geprüft, höchstens 2 Stunden | 10 Minuten spielen |
| `/probe varianten` | Zwei oder drei Kerne nebeneinander | Jede 5 Minuten spielen, eine wählen |
| `/urteil weiter` · `anders <Satz>` · `aufhören` | Dein Urteil | Ein Wort oder ein Satz |
| `/runde <Wunsch>` | Eine Sache mehr oder besser, höchstens 2 Stunden | 5 bis 10 Minuten spielen |
| `/notizen` | Deine Notizen und dein Spielprotokoll werden abgearbeitet | nichts |
| `/ernst` | Aus dem Prototyp wird ein richtiges Spiel | Erst wenn du sagst: „Das ist es.“ |

## Beim Spielen
`npm start` öffnet das Spiel.

| Taste | |
|---|---|
| **N** | Notiz: ein Satz genügt. Bild und Spielstand werden mitgespeichert |
| **H** | Was ist was? Benennt alles auf dem Schirm |
| **R** | Regler: Werte selbst verstellen. Was du stehen lässt, wird übernommen |
| **Esc** | Menü: speichern, laden, Erklärung, Einstellungen |
| **P** · **F** | Pause · Vollbild |

Du musst nach dem Spielen nichts erklären. Notizen und Spielprotokoll liegen in `notes/` und werden gelesen.

## Was fest ist
Steht auf einer Seite in [CLAUDE.md](CLAUDE.md). Das Wichtigste:
- Du spielst nach jeder Stufe. Ohne dein Urteil geht es nicht weiter.
- Keine Obergrenze wird überschritten. Ist sie erreicht, siehst du, was da ist.
- Wartet der Testspieler zu viel oder wiederholt sich alles, wird angehalten statt poliert.

## Anregungen
Das Vorgehen ist aus einem eigenen, zu schwer geratenen Versuch entstanden. Zwei Projekte haben beim Neuansatz geholfen:
- [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios): der Steckbrief auf einer Seite, die Übergabe mit dem Satz „Noch von keinem Menschen gespielt“ und die drei Urteile.
- [OhMyGame](https://github.com/WhiteTowerAI/ohmygame): der Probelauf nach jeder Änderung und ein Spiel, das seinen Zustand für den Tester herausgibt.

Übernommen sind Ideen, kein Code und kein Text.

## Technik
Browser, TypeScript, Vite. 2D als Standard, 3D ist vorbereitet. Gebraucht wird Node ab Version 22.18.
Auf einem neuen Rechner einmal `npx playwright install chromium`, damit Prüfung und Testspieler einen Browser haben.
`npm run gate` prüft in wenigen Sekunden, ob alles startet, der Rahmen ganz ist und die Texte lesbar sind.
Das Beispielspiel „Funkenfang“ in `src/game/` zeigt nur, dass der Rahmen läuft. `/probe` ersetzt es.

## Lizenz
MIT, siehe [LICENSE](LICENSE).
