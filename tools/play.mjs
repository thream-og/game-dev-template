// The play tool for the test player: npm run play -- <Befehl>
//   start [query]   new session with a fresh browser (query for the producer only, e.g. "&spiel=b")
//   shot | click X Y | move X Y | drag X1 Y1 X2 Y2 | key TASTE | type TEXT | wait MS | watch MS | stop
// Play time stands still between commands. Every command answers with a picture of the 1920x1080 screen.
// "wait" is for waiting because there is nothing to do, "watch" for looking on by choice: only "wait" counts as waiting.
// Several sessions side by side: set PLAY_SESSION=<name> in front of every command of one session.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './lib/session.mjs';

const baseDir = path.join(ROOT, 'artifacts', 'play');
const sessionName = (process.env.PLAY_SESSION ?? 'haupt').replace(/[^a-z0-9-]/gi, '') || 'haupt';
const sessionFile = path.join(baseDir, `session-${sessionName}.json`);
const seconds = value => `${Number(value).toFixed(1)} s`;

function session() {
  try {
    const data = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
    process.kill(data.pid, 0);
    return data;
  } catch { fs.rmSync(sessionFile, { force: true }); return undefined; }
}

async function start(query) {
  if (session()) throw new Error('Es läuft schon eine Sitzung. Weiter damit, oder zuerst: stop');
  fs.mkdirSync(baseDir, { recursive: true });
  const logFile = path.join(baseDir, `daemon-${sessionName}.log`);
  const log = fs.openSync(logFile, 'w');
  const daemon = spawn(process.execPath, [fileURLToPath(new URL('./play-daemon.mjs', import.meta.url)), baseDir, sessionName, query ?? ''], { detached: true, stdio: ['ignore', log, log, 'ipc'] });
  const reply = await new Promise(resolve => {
    daemon.once('message', resolve);
    daemon.once('exit', () => resolve({ ok: false, error: `Start fehlgeschlagen, siehe ${logFile}` }));
    setTimeout(() => resolve({ ok: false, error: 'Das Spiel ist nicht rechtzeitig gestartet.' }), 60_000);
  });
  if (!reply.ok) { try { process.kill(daemon.pid); } catch { /* already gone */ } throw new Error(reply.error); }
  daemon.disconnect();
  daemon.unref();
  console.log('OK start | Fenster 1920x1080, X 0 bis 1919, Y 0 bis 1079. Zwischen deinen Befehlen steht die Spielzeit still.');
  console.log('"wait MS": Zeit vergeht, weil du gerade nichts Sinnvolles tun kannst. "watch MS": Zeit vergeht, weil du zusehen willst.');
  console.log(`Bild: ${reply.file}`);
}

async function send(words) {
  const current = session();
  if (!current) throw new Error('Keine Sitzung. Zuerst: start');
  let reply;
  try {
    const response = await fetch(`http://127.0.0.1:${current.port}/`, { method: 'POST', headers: { 'x-play-token': current.token }, body: JSON.stringify(words), signal: AbortSignal.timeout(60_000) });
    reply = await response.json();
  } catch { throw new Error('Die Sitzung antwortet nicht. Neu beginnen mit: start'); }
  if (!reply.ok) throw new Error(reply.error);
  if (reply.report) {
    const r = reply.report;
    console.log(`OK stop | ${r.commands} Befehle`);
    console.log(`Spielzeit über alle Runden: ${seconds(r.playSeconds)}`);
    console.log(`Gewartet, weil nichts zu tun war ("wait"): ${seconds(r.forcedWaitSeconds)} = ${Math.round(r.forcedWaitShare * 100)} % der Spielzeit`);
    console.log(`Freiwillig zugesehen ("watch"): ${seconds(r.watchedSeconds)}`);
    console.log(`Befehle im Spiel bis zur ersten wirksamen Handlung: ${r.commandsToFirstAction ?? 'nie eine'}`);
    console.log(`Wirksame Handlungen: ${r.actions} | Klicks ins Leere: ${r.emptyClicks} | Abgewiesen mit Begründung: ${r.refused}`);
    console.log(`Häufigste Handlungen: ${r.topActions.map(action => `${action.count}x ${action.name}`).join(', ') || 'keine'} | längste Folge derselben: ${r.longestRepeat ? r.longestRepeat.count : 0}`);
    console.log(`Runden zu Ende gespielt: ${r.won} gewonnen, ${r.lost} verloren`);
    console.log(`Fehler im Browser: ${r.errors.length}`);
    console.log(`Bilder und Bericht: ${reply.dir}`);
    return;
  }
  console.log(`OK ${words.join(' ')} | Spielzeit ${seconds(reply.time)}${reply.errors ? ` | Fehler im Browser: ${reply.errors}` : ''}`);
  console.log(`Bild: ${reply.file}`);
}

try {
  const words = process.argv.slice(2);
  if (words.length === 0) throw new Error('Befehl fehlt: start, shot, click X Y, move X Y, drag X1 Y1 X2 Y2, key TASTE, type TEXT, wait MS, watch MS, stop');
  await (words[0] === 'start' ? start(words[1]) : send(words));
  process.exit(0);
} catch (error) {
  console.error(`FEHLER ${error.message}`);
  process.exit(1);
}
