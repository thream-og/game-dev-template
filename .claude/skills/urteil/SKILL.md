---
name: urteil
description: Nimmt das Urteil des Auftraggebers nach dem Spielen auf. Aufruf wie "/urteil weiter", "/urteil anders, ich will selbst steuern" oder "/urteil aufhören".
argument-hint: "<weiter | anders <ein Satz> | aufhören>"
disable-model-invocation: true
---
Urteil des Auftraggebers: $ARGUMENTS

Trag es zuerst in `docs/entschieden.md` unter „Deine Urteile“ ein: Datum, Stufe, Urteil, sein Satz wörtlich. Streich auf der letzten Übergabekarte den Satz „Noch von keinem Menschen gespielt.“

**weiter**
1. Liegen Notizen oder Protokolle in `notizen/`: zuerst wie `/notizen`.
2. Nenn höchstens drei mögliche nächste Runden, je ein Satz, die wichtigste zuerst.
3. Hat er einen Wunsch genannt, beginn damit wie `/runde`. Sonst beginn mit deinem ersten Vorschlag und sag das in einem Satz. Er kann jederzeit umlenken.

**anders**
1. Zähl in `docs/entschieden.md`, wie oft „anders“ schon zu diesem Kern steht. Ist dies das dritte Mal: nichts bauen. Schreib in fünf Zeilen, was dreimal nicht getragen hat, und schlag vor: neuer Kern mit `/neu` oder aufhören.
2. Sonst: Ändere `docs/steckbrief.md` nach seinem Satz und zeig ihm die geänderten Zeilen. Betrifft es den Kern, folgt `/probe`. Betrifft es einen Teil, folgt `/runde`. Was wegfällt, wird gelöscht, nicht stillgelegt.

**aufhören**
1. Schreib `docs/abschluss.md`, eine Seite: die Idee in seinen Worten, was gebaut wurde, was nicht funktioniert hat und warum, was sich wiederverwenden lässt, Aufwand.
2. Commit. Nichts löschen.

Unklar, welches der drei gemeint ist? Dann frag genau das, mit einem Vorschlag.
