// Background process of the play tool: holds the browser and answers one command at a time.
// Started by tools/play.mjs. It prints nothing about the game except picture paths and the play time.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launchBrowser, openGame, startServer, VIEW } from './lib/session.mjs';

const [baseDir, sessionName, query = ''] = process.argv.slice(2);
const MAX_WAIT_MS = 15_000;
// A click or key lets this much play time pass, so the answer picture shows what the input did.
const AFTER_INPUT_MS = 300;
const IDLE_LIMIT_MS = 45 * 60_000;
const sessionFile = path.join(baseDir, `session-${sessionName}.json`);
const runDir = path.join(baseDir, `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-${sessionName}`);

let server, browser, page, errors, idleTimer, count = 0;
// Play time by kind: forced waiting ("wait"), watching by choice ("watch"), and time that passed with inputs.
const spent = { wait: 0, watch: 0, input: 0 };
let inGameSince = null, firstActionAfter = null;
const commands = [];

async function end(code = 0) {
  fs.rmSync(sessionFile, { force: true });
  setTimeout(() => process.exit(1), 8000).unref();
  await browser?.close().catch(() => {});
  await server?.close().catch(() => {});
  process.exit(code);
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => void end());
const restartIdleTimer = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => void end(), IDLE_LIMIT_MS); };

const number = (text, min, max, what) => {
  const value = Number(text);
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${what}: Zahl von ${min} bis ${max} erwartet`);
  return value;
};
const playTime = () => page.evaluate(() => window.__GAME__.playSeconds());
/** Lets time pass and returns how much play time really went by (none in menus or during pause). */
const advance = ms => page.evaluate(time => {
  const before = window.__GAME__.playSeconds();
  window.__GAME__.advance(time);
  return Math.max(0, window.__GAME__.playSeconds() - before);
}, ms);

async function answer(words) {
  const [name, ...args] = words;
  let ran = AFTER_INPUT_MS;
  const x = i => number(args[i], 0, VIEW.width - 1, 'X'), y = i => number(args[i], 0, VIEW.height - 1, 'Y');
  switch (name) {
    case 'shot': ran = 0; break;
    case 'click': await page.mouse.click(x(0), y(1)); break;
    case 'move': await page.mouse.move(x(0), y(1)); break;
    case 'drag':
      await page.mouse.move(x(0), y(1));
      await page.mouse.down();
      await page.mouse.move(x(2), y(3), { steps: 8 });
      await page.mouse.up();
      break;
    case 'key': if (!args[0]) throw new Error('key: Taste fehlt, zum Beispiel Escape, h, Space, ArrowLeft'); await page.keyboard.press(args[0]); break;
    case 'type': await page.keyboard.type(args.join(' ')); ran = 0; break;
    case 'wait': case 'watch': ran = number(args[0], 1, MAX_WAIT_MS, name); break;
    case 'stop': ran = 0; break;
    default: throw new Error(`unbekannter Befehl "${name}". Es gibt: shot, click X Y, move X Y, drag X1 Y1 X2 Y2, key TASTE, type TEXT, wait MS, watch MS, stop`);
  }
  if (ran > 0) spent[name === 'wait' || name === 'watch' ? name : 'input'] += await advance(ran);
  commands.push(words.join(' '));
  // How many commands the player needed inside the game before something they did had an effect.
  const { screen, actions } = await page.evaluate(() => ({ screen: window.__GAME__.screen(), actions: window.__GAME__.summary().actions }));
  if (inGameSince === null && screen === 'play') inGameSince = commands.length;
  if (firstActionAfter === null && actions > 0) firstActionAfter = commands.length - (inGameSince ?? commands.length);
  if (name === 'stop') {
    const summary = await page.evaluate(() => window.__GAME__.end());
    const ends = await page.evaluate(() => window.__GAME__.log().filter(entry => entry.kind === 'end').map(entry => entry.name));
    const total = spent.wait + spent.watch + spent.input;
    const report = {
      commands: commands.length, playSeconds: total, forcedWaitSeconds: spent.wait, watchedSeconds: spent.watch,
      forcedWaitShare: total > 0 ? spent.wait / total : 0, commandsToFirstAction: firstActionAfter,
      actions: summary.actions, emptyClicks: summary.emptyClicks, refused: summary.refused, longestRepeat: summary.longestRepeat, topActions: summary.topActions,
      won: ends.filter(end => end === 'won').length, lost: ends.filter(end => end === 'lost').length, errors: [...errors],
    };
    fs.writeFileSync(path.join(runDir, 'bericht.json'), JSON.stringify(report, null, 1));
    return { report, dir: runDir };
  }
  const file = path.join(runDir, `${String(++count).padStart(3, '0')}-${name}.png`);
  await page.screenshot({ path: file });
  return { file, time: await playTime(), errors: errors.length };
}

try {
  fs.mkdirSync(runDir, { recursive: true });
  server = await startServer();
  browser = await launchBrowser();
  ({ page, errors } = await openGame(browser, server.url, query));
  const token = randomUUID();
  let queue = Promise.resolve();
  const listener = http.createServer((request, response) => {
    if (request.headers['x-play-token'] !== token) { response.writeHead(403).end(); return; }
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      restartIdleTimer();
      queue = queue.then(async () => {
        let reply;
        try { reply = { ok: true, ...(await answer(JSON.parse(body))) }; } catch (error) { reply = { ok: false, error: error.message }; }
        response.end(JSON.stringify(reply));
        if (reply.report) await end();
      });
    });
  });
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  fs.writeFileSync(sessionFile, JSON.stringify({ pid: process.pid, port: listener.address().port, token, dir: runDir }));
  restartIdleTimer();
  const first = await answer(['shot']);
  process.send?.({ ok: true, ...first });
} catch (error) {
  process.send?.({ ok: false, error: error.message });
  await end(1);
}
