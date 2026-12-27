---
name: notizen
description: Arbeitet die Notizen (Taste N) und das Spielprotokoll des Auftraggebers ab, ohne ihn zu befragen.
disable-model-invocation: true
---
Der Auftraggeber hat gespielt. Lies, was er hinterlassen hat, bevor du irgendetwas fragst.

1. `npm run notizen -- bilder`. Lies jede Notiz und sieh dir ihr Bild an.
2. Lies das Spielprotokoll: erste wirksame Handlung, Zeit ohne Eingabe, Klicks ins Leere, häufigste Handlung, wo er aufgehört hat, welche Regler er verstellt hat.
3. Sortier:
   - **Sofort:** Fehler, Texte, Werte. Verstellte Regler werden die neuen Standardwerte.
   - **Eine Runde:** Wünsche, die Bauen brauchen. Als Liste, das Wichtigste zuerst.
   - **Seine Entscheidung:** was dem Steckbrief widerspricht oder das Spiel ändert. Höchstens eine gebündelte Frage, mit Vorschlag.
4. Zeigt das Protokoll viel Leerlauf (über ein Viertel ohne Klick und Taste) oder einen Abbruch nach vielen gleichen Handlungen, dann sag das zuerst. Es wiegt schwerer als jede einzelne Notiz. Lesen zählt als Leerlauf mit: Sieh am Bildschirm und an den Handlungen davor nach, was er gerade tat.
5. Erledige „Sofort“ (`node tools/kosten.mjs start runde`, danach `npm run gate`, Commit).
6. `node tools/notizen.mjs erledigt`. Trag in `docs/entschieden.md` unter „Aus deinen Notizen“ je Notiz eine Zeile ein.
7. Bericht im Chat: je Notiz ein Halbsatz (erledigt, als Runde vorgemerkt, Frage). Dann dein Vorschlag für die nächste Runde.
