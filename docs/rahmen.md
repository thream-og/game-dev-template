# Der Rahmen: für den Erbauer

Der Rahmen (`src/frame/`) bringt mit, was jeder Prototyp braucht: Startbildschirm, Speichern und Laden, Erklärung, Pause, Einstellungen, Notiztaste, Spielprotokoll, Regler. Du baust nur das Spiel in `src/game/`. Am Rahmen änderst du nichts. Fehlt ihm etwas, melde es in der Abgabe.

## Ein Spiel ist eine `GameDefinition`
Alle Felder stehen mit Kommentar in `src/frame/types.ts`. Das Beispiel in `src/game/` zeigt jedes davon in Gebrauch.

| Feld | Wozu |
|---|---|
| `newState(seed)` | Neues Spiel. Der Zustand ist **reine Daten** (JSON), der Zufall steckt darin (`src/frame/rng.ts`) |
| `update(state, dt, sim)` | Zeit vergeht, fester Schritt von 1/60 s. Kein DOM, keine Uhr, kein `Math.random` |
| `mount(ctx)` | Baut die Ansicht einmal und gibt `render(state, seconds)` zurück |
| `howTo` | Die Seite „So spielst du“. Vier kurze Blöcke genügen |
| `guide` | Geführte erste Minuten: je Schritt ein Satz und `done(state)`. Der Hinweis verschwindet erst, wenn der Spieler es wirklich getan hat |
| `tweaks` | Regler, die der Auftraggeber im Spiel verstellt (Taste R). Immer mit `sim.tweak(id)` lesen |
| `summary(state)` | Eine Zeile für den Speicherplatz |
| `outcome(state)` | Gewonnen oder verloren. Ohne Ende: weglassen |
| `describe(state)` | Zahlen für Werkzeuge und den Probelauf. Nie für den Spieler |

## In der Ansicht (`ctx`)
- `ctx.stage`: die Fläche von 1920×1080. Canvas, DOM oder ein 3D-Renderer, der Rahmen skaliert alles aufs Fenster.
- `ctx.act(name, change)`: **jede Handlung des Spielers läuft hier durch.** Sie wird protokolliert. Gib `false` zurück, wenn nichts geschah.
- `ctx.onPointer`, `ctx.onKey`: Eingaben in Bildschirmkoordinaten. Gib `true` zurück, wenn der Klick etwas bedeutete, sonst zählt er als Klick ins Leere.
- `ctx.hud.add(name, { place, explain })`: eine dauerhafte Anzeige. **Höchstens 7** mit der Tastenleiste des Rahmens, also 6 für dich. Eine neue ersetzt eine alte.
- `labels(state)` in der Ansicht: Namen für Dinge auf der Fläche. Die Taste H zeigt sie.
- `ctx.say(text)`: eine kurze Zeile für den Spieler. **Immer, wenn ein Klick nichts bewirkt:** Sag ihm, warum („Die Laterne ist voll.“).
- `ctx.log(name)`, `ctx.sound(name)`: Ereignis ins Protokoll, kurzer Ton.

## Tasten
Dem Rahmen gehören: **Esc, P, H, N, R, F**, dazu **+ und −**, wenn das Spiel `speeds` angibt. Alle anderen sind frei.

## Regeln
- **Kein Warten auf Balken.** Wenn der Spieler nur zusieht, bis etwas voll ist, ist der Kern falsch, nicht der Wert.
- Der Spieler kommt in 60 Sekunden ohne Hilfe zur ersten sinnvollen Handlung. Der erste `guide`-Schritt sagt, was zu tun ist.
- Ein Hinweis mit `at` zeigt auf etwas, das stillsteht. Ohne `at` steht er oben in der Mitte. Kein Hinweis verdeckt, was der Spieler gerade anklicken soll.
- Alles passt auf einen Bildschirm. Kein Scrollen. Schrift ab 18 px, auch im Canvas.
- Sichtbare Texte deutsch in `src/game/texts.ts`. Code englisch.
- Graue Formen genügen, bis der Auftraggeber „Das ist es“ sagt. Keine Bilddateien, kein Ton außer `ctx.sound`.
- Alter Spielstand nicht mehr ladbar? `saveVersion` erhöhen.

## Abgabe
1. `src/game/playthrough.mjs` spielt den Kern einmal durch, wenn möglich bis zum Ende. Das Tor macht danach ein Bild. Schreib ihn passend zum Spiel um.
2. `npm run gate` endet mit `GATE OK`. Sieh dir die Bilder in `artifacts/shots/` an, bevor du abgibst.
3. Bericht, höchstens 20 Zeilen: jede Zeile des Steckbriefs als **gebaut, fehlt oder anders**; was du geraten hast; was kaputt ist.

Keine weiteren Tests, keine Programme, die das Spiel spielen, kein Austarieren per Skript. Das kommt erst mit `/ernst`.

## Varianten und 3D
- Varianten liegen in `src/variants/<a|b|c>/` mit eigener `index.ts` und eigener `playthrough.mjs`. Die `id` des Spiels ist der Name des Ordners.
- 3D: `npm install three`, den Renderer in `mount` an `ctx.stage` hängen, `preserveDrawingBuffer: true` setzen (für das Bild zur Notiz). Der Rahmen bleibt gleich.
