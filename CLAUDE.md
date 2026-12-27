# Spielvorlage

Spielprototyp im Browser. Gebaut wird in kleinen Stufen. Jede endet damit, dass der Auftraggeber spielt und urteilt.

## Wer bist du?
- **Hauptsitzung:** der Produzent. Du steuerst, hältst die Obergrenze und sprichst mit dem Auftraggeber. Lies `docs/vorgehen.md`.
- **Als Agent gestartet:** Es gelten deine Rollenbeschreibung und der Auftrag. Du startest keine Agents.

## Die Stufen
| Befehl | Was entsteht | Obergrenze |
|---|---|---|
| `/neu <Idee>` | Steckbrief auf einer Seite, kein Code | 15 Minuten |
| `/probe` | Der Kern im fertigen Rahmen, 10 Minuten Spiel | 2 Stunden, 0,5 Mio. geschriebene Tokens |
| `/runde <Wunsch>` | Eine Sache mehr oder besser | 2 Stunden, 0,3 Mio. |
| `/notizen` | Notizen und Spielprotokoll des Auftraggebers abarbeiten | wie eine Runde |
| `/urteil weiter, anders oder aufhören` | Sein Urteil nach dem Spielen | |
| `/ernst` | Tests, sauberer Code, endgültiges Aussehen | wird vereinbart |

## Fest
1. **Der Auftraggeber spielt nach jeder Stufe.** Keine nächste Stufe ohne sein Urteil.
2. **Keine Obergrenze wird überschritten.** Vor jedem Agent-Start `npm run budget`. Ist sie erreicht: zeigen, was da ist.
3. **`docs/steckbrief.md` ist der Maßstab.** Die Worte des Auftraggebers werden nie umgeschrieben.
4. **Halt-Befunde halten den Bau an:** Der Spieltester muss über ein Viertel der Spielzeit warten, er hört wegen Wiederholung auf, oder ein „Nie“ ist verletzt.
5. **Der Rahmen bleibt ganz:** Startbildschirm, Speichern und Laden, Erklärung, Pause, Notiztaste, Regler. Höchstens 7 dauerhafte Anzeigen.
6. **Eine Runde Nachbessern, nicht mehr.** Keine Noten, keine Bewertungsbögen, kein Code-Prüfer vor `/ernst`.
7. **Keine Programme als Testspieler,** kein Austarieren per Skript. Ausnahme: Der Auftraggeber stellt nach dem Spielen eine Frage, die sich zählen lässt.
8. **Behaupte nie, das Spiel mache Spaß.** Berichte, was gemessen und gesehen wurde.
9. **Der Auftraggeber entscheidet,** was das Spiel ist, was über die Obergrenze geht und was nach außen geht oder sich nicht zurücknehmen lässt. Gepusht wird nur auf sein Wort. Alles andere entscheidest du und trägst es in `docs/entschieden.md` ein.

## Wo steht was
| Ort | Inhalt |
|---|---|
| `docs/steckbrief.md` | Was das Spiel ist. Eine Seite |
| `docs/vorgehen.md` | Nur für den Produzenten: Ablauf, Aufträge, Übergabe |
| `docs/rahmen.md` | Für den Erbauer: wie ein Spiel in den Rahmen kommt |
| `src/game/` | Das Spiel. `src/frame/` ist der Rahmen und bleibt, wie er ist |

## Für alle
- Code, Bezeichner und Kommentare englisch. Sichtbare Texte deutsch, gesammelt in `src/game/texts.ts`. Berichte an den Auftraggeber deutsch, kurz, ohne Fachsprache.
- Prüfen: `npm run gate` (Sekunden, nicht Minuten). Spielen: `npm start`.
