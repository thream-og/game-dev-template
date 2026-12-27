// The play tool for the test player: npm run play -- <command>
//   start [query]   new session with a fresh browser (query for the producer only, e.g. "&game=b")
//   shot | click X Y | move X Y | drag X1 Y1 X2 Y2 | key KEY | type TEXT | wait MS | watch MS | stop
// Play time stands still between commands. Every command answers with a picture of the 1920x1080 screen.
// "wait" is for waiting because there is nothing to do, "watch" for looking on by choice: only "wait" counts as waiting.
// Several sessions side by side: set PLAY_SESSION=<name> in front of every command of one session.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './lib/session.mjs';

const baseDir = path.join(ROOT, 'artifacts', 'play');
const sessionName = (process.env.PLAY_SESSION ?? 'main').replace(/[^a-z0-9-]/gi, '') || 'main';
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
  if (session()) throw new Error('A session is already running. Go on with it, or first: stop');
  fs.mkdirSync(baseDir, { recursive: true });
  const logFile = path.join(baseDir, `daemon-${sessionName}.log`);
  const log = fs.openSync(logFile, 'w');
  const daemon = spawn(process.execPath, [fileURLToPath(new URL('./play-daemon.mjs', import.meta.url)), baseDir, sessionName, query ?? ''], { detached: true, stdio: ['ignore', log, log, 'ipc'] });
  const reply = await new Promise(resolve => {
    daemon.once('message', resolve);
    daemon.once('exit', () => resolve({ ok: false, error: `Start failed, see ${logFile}` }));
    setTimeout(() => resolve({ ok: false, error: 'The game did not start in time.' }), 60_000);
  });
  if (!reply.ok) { try { process.kill(daemon.pid); } catch { /* already gone */ } throw new Error(reply.error); }
  daemon.disconnect();
  daemon.unref();
  console.log('OK start | window 1920x1080, X 0 to 1919, Y 0 to 1079. Play time stands still between your commands.');
  console.log('"wait MS": time passes because there is nothing useful you can do right now. "watch MS": time passes because you want to look on.');
  console.log(`Picture: ${reply.file}`);
}

async function send(words) {
  const current = session();
  if (!current) throw new Error('No session. First: start');
  let reply;
  try {
    const response = await fetch(`http://127.0.0.1:${current.port}/`, { method: 'POST', headers: { 'x-play-token': current.token }, body: JSON.stringify(words), signal: AbortSignal.timeout(60_000) });
    reply = await response.json();
  } catch { throw new Error('The session does not answer. Begin again with: start'); }
  if (!reply.ok) throw new Error(reply.error);
  if (reply.report) {
    const r = reply.report;
    console.log(`OK stop | ${r.commands} commands`);
    console.log(`Play time over all rounds: ${seconds(r.playSeconds)}`);
    console.log(`Waited because there was nothing to do ("wait"): ${seconds(r.forcedWaitSeconds)} = ${Math.round(r.forcedWaitShare * 100)} % of the play time`);
    console.log(`Watched by choice ("watch"): ${seconds(r.watchedSeconds)}`);
    console.log(`Commands in the game before the first effective action: ${r.commandsToFirstAction ?? 'never one'}`);
    console.log(`Effective actions: ${r.actions} | clicks on nothing: ${r.emptyClicks} | refused with a reason: ${r.refused}`);
    console.log(`Most frequent actions: ${r.topActions.map(action => `${action.count}x ${action.name}`).join(', ') || 'none'} | longest run of the same: ${r.longestRepeat ? r.longestRepeat.count : 0}`);
    console.log(`Rounds played to the end: ${r.won} won, ${r.lost} lost`);
    console.log(`Browser errors: ${r.errors.length}`);
    console.log(`Pictures and report: ${reply.dir}`);
    return;
  }
  console.log(`OK ${words.join(' ')} | play time ${seconds(reply.time)}${reply.errors ? ` | browser errors: ${reply.errors}` : ''}`);
  console.log(`Picture: ${reply.file}`);
}

try {
  const words = process.argv.slice(2);
  if (words.length === 0) throw new Error('Command missing: start, shot, click X Y, move X Y, drag X1 Y1 X2 Y2, key KEY, type TEXT, wait MS, watch MS, stop');
  await (words[0] === 'start' ? start(words[1]) : send(words));
  process.exit(0);
} catch (error) {
  console.error(`ERROR ${error.message}`);
  process.exit(1);
}
