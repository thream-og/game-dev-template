// The player's notes and play logs, for the producer.
//   node tools/notes.mjs               list open notes and unread play sessions
//   node tools/notes.mjs pictures      also render a full picture of every note from its saved state
//   node tools/notes.mjs done          move all open notes and read logs to notes/done
import fs from 'node:fs';
import path from 'node:path';
import { summarize } from '../src/frame/playlog.ts';
import { launchBrowser, openGame, ROOT, startServer } from './lib/session.mjs';

const open = path.join(ROOT, 'notes', 'open');
const logs = path.join(ROOT, 'notes', 'log');
const done = path.join(ROOT, 'notes', 'done');
const list = (dir, ending) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => name.endsWith(ending)).sort() : []);
const minutes = seconds => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')} min`;
const mode = process.argv[2] ?? '';

const notes = list(open, '.json').map(name => ({ name, ...JSON.parse(fs.readFileSync(path.join(open, name), 'utf8')) }));
const sessions = list(logs, '.jsonl').map(name => ({
  name,
  entries: fs.readFileSync(path.join(logs, name), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)),
}));

if (mode === 'done') {
  fs.mkdirSync(done, { recursive: true });
  for (const name of fs.existsSync(open) ? fs.readdirSync(open) : []) fs.renameSync(path.join(open, name), path.join(done, name));
  for (const { name } of sessions) fs.renameSync(path.join(logs, name), path.join(done, name));
  console.log(`Moved ${notes.length} notes and ${sessions.length} logs to ${done}.`);
  process.exit(0);
}

if (mode === 'pictures' && notes.some(note => note.save)) {
  const server = await startServer();
  const browser = await launchBrowser();
  for (const note of notes.filter(candidate => candidate.save)) {
    const { context, page } = await openGame(browser, server.url);
    await page.evaluate(save => { window.__GAME__.importSave(save); window.__GAME__.advance(0); }, note.save);
    note.full = note.name.replace('.json', '-full.png');
    await page.screenshot({ path: path.join(open, note.full) });
    await context.close();
  }
  await browser.close();
  await server.close();
}

console.log(`NOTES (${notes.length} open)`);
for (const note of notes) {
  console.log(`\n- "${note.text}"`);
  console.log(`  ${note.at} | game ${note.game} | screen ${note.screen} | after ${minutes(note.playSeconds)} of play`);
  if (Object.keys(note.tweaks ?? {}).length) console.log(`  Tweaks changed: ${JSON.stringify(note.tweaks)}`);
  const pictures = [note.picture, note.full].filter(Boolean).map(name => path.join(open, name));
  if (pictures.length) console.log(`  Picture: ${pictures.join(' , ')}`);
  console.log(`  Before: ${(note.log ?? []).slice(-6).map(entry => `${entry.kind} ${entry.name}`).join(' > ')}`);
  console.log(`  File: ${path.join(open, note.name)}`);
}

console.log(`\nPLAY LOGS (${sessions.length} unread)`);
for (const { name, entries } of sessions) {
  const s = summarize(entries);
  if (s.playSeconds < 5) continue;
  console.log(`\n- ${name}`);
  console.log(`  Played: ${minutes(s.playSeconds)} | first effective action after ${s.firstActionAfter === null ? 'never' : `${s.firstActionAfter} s`} | outcome: ${s.ended ?? 'open'}`);
  console.log(`  Without click or key (gaps of 6 s and more, reading counts too): ${minutes(s.idleSeconds)} = ${Math.round(s.idleShare * 100)} % | clicks on nothing: ${s.emptyClicks} | refused with a reason: ${s.refused} | notes: ${s.notes}`);
  console.log(`  Most frequent actions: ${s.topActions.map(action => `${action.name} ${action.count}x`).join(', ') || 'none'} | longest repetition: ${s.longestRepeat ? `${s.longestRepeat.name} ${s.longestRepeat.count}x` : 'none'}`);
  console.log(`  Stopped at: ${s.last ? `${s.last.kind} ${s.last.name} (play time ${minutes(s.last.t)})` : '-'}`);
  const tweaks = entries.filter(entry => entry.kind === 'tweak');
  if (tweaks.length) console.log(`  Tweaks: ${tweaks.map(entry => `${entry.name}=${entry.data}`).join(', ')}`);
}
if (notes.length + sessions.length === 0) console.log('\nNothing here. Notes are made in the game with the N key, logs while playing through "npm start".');
process.exit(0);
