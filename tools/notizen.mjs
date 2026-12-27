// The player's notes and play logs, for the producer.
//   node tools/notizen.mjs               list open notes and unread play sessions
//   node tools/notizen.mjs bilder        also render a full picture of every note from its saved state
//   node tools/notizen.mjs erledigt      move all open notes and read logs to notizen/erledigt
import fs from 'node:fs';
import path from 'node:path';
import { summarize } from '../src/frame/playlog.ts';
import { launchBrowser, openGame, ROOT, startServer } from './lib/session.mjs';

const open = path.join(ROOT, 'notizen', 'offen');
const logs = path.join(ROOT, 'notizen', 'protokoll');
const done = path.join(ROOT, 'notizen', 'erledigt');
const list = (dir, ending) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => name.endsWith(ending)).sort() : []);
const minutes = seconds => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')} min`;
const mode = process.argv[2] ?? '';

const notes = list(open, '.json').map(name => ({ name, ...JSON.parse(fs.readFileSync(path.join(open, name), 'utf8')) }));
const sessions = list(logs, '.jsonl').map(name => ({
  name,
  entries: fs.readFileSync(path.join(logs, name), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)),
}));

if (mode === 'erledigt') {
  fs.mkdirSync(done, { recursive: true });
  for (const name of fs.existsSync(open) ? fs.readdirSync(open) : []) fs.renameSync(path.join(open, name), path.join(done, name));
  for (const { name } of sessions) fs.renameSync(path.join(logs, name), path.join(done, name));
  console.log(`${notes.length} Notizen und ${sessions.length} Protokolle nach ${done} verschoben.`);
  process.exit(0);
}

if (mode === 'bilder' && notes.some(note => note.save)) {
  const server = await startServer();
  const browser = await launchBrowser();
  for (const note of notes.filter(candidate => candidate.save)) {
    const { context, page } = await openGame(browser, server.url);
    await page.evaluate(save => { window.__GAME__.importSave(save); window.__GAME__.advance(0); }, note.save);
    note.full = note.name.replace('.json', '-voll.png');
    await page.screenshot({ path: path.join(open, note.full) });
    await context.close();
  }
  await browser.close();
  await server.close();
}

console.log(`NOTIZEN (${notes.length} offen)`);
for (const note of notes) {
  console.log(`\n- "${note.text}"`);
  console.log(`  ${note.at} | Spiel ${note.game} | Bildschirm ${note.screen} | nach ${minutes(note.playSeconds)} Spielzeit`);
  if (Object.keys(note.tweaks ?? {}).length) console.log(`  Regler verstellt: ${JSON.stringify(note.tweaks)}`);
  const pictures = [note.picture, note.full].filter(Boolean).map(name => path.join(open, name));
  if (pictures.length) console.log(`  Bild: ${pictures.join(' , ')}`);
  console.log(`  Davor: ${(note.log ?? []).slice(-6).map(entry => `${entry.kind} ${entry.name}`).join(' > ')}`);
  console.log(`  Datei: ${path.join(open, note.name)}`);
}

console.log(`\nSPIELPROTOKOLLE (${sessions.length} ungelesen)`);
for (const { name, entries } of sessions) {
  const s = summarize(entries);
  if (s.playSeconds < 5) continue;
  console.log(`\n- ${name}`);
  console.log(`  Im Spiel: ${minutes(s.playSeconds)} | erste wirksame Handlung nach ${s.firstActionAfter === null ? 'nie' : `${s.firstActionAfter} s`} | Ausgang: ${s.ended ?? 'offen'}`);
  console.log(`  Ohne Klick und Taste (Pausen ab 6 s, Lesen zählt mit): ${minutes(s.idleSeconds)} = ${Math.round(s.idleShare * 100)} % | Klicks ins Leere: ${s.emptyClicks} | abgewiesen mit Begründung: ${s.refused} | Notizen: ${s.notes}`);
  console.log(`  Häufigste Handlungen: ${s.topActions.map(action => `${action.name} ${action.count}x`).join(', ') || 'keine'} | längste Wiederholung: ${s.longestRepeat ? `${s.longestRepeat.name} ${s.longestRepeat.count}x` : 'keine'}`);
  console.log(`  Aufgehört bei: ${s.last ? `${s.last.kind} ${s.last.name} (Spielzeit ${minutes(s.last.t)})` : '-'}`);
  const tweaks = entries.filter(entry => entry.kind === 'tweak');
  if (tweaks.length) console.log(`  Regler: ${tweaks.map(entry => `${entry.name}=${entry.data}`).join(', ')}`);
}
if (notes.length + sessions.length === 0) console.log('\nNichts da. Notizen entstehen im Spiel mit der Taste N, Protokolle beim Spielen über "npm start".');
process.exit(0);
