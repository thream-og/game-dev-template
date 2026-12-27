// The quick gate for stages 1 and 2: does it start, does the core react, does the frame work, can it be read.
// Aim: under 60 seconds. It never judges whether the game is good.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openGame, ROOT, startServer } from './lib/session.mjs';

const MIN_FONT_PX = 18;
const MIN_CONTRAST = 4.5;
const SHOTS = path.join(ROOT, 'artifacts', 'shots');
const NOTES = path.join(ROOT, 'artifacts', 'gate-notizen');
const began = Date.now();
const problems = [];
const fail = (where, text) => { problems.push(`${where}: ${text}`); console.log(`  FEHLER ${where}: ${text}`); };

function run(label, command, args) {
  const start = Date.now();
  try {
    execFileSync(command, args, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
    console.log(`ok   ${label} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  } catch (error) {
    console.log(`${error.stdout ?? ''}${error.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n'));
    fail(label, 'fehlgeschlagen');
  }
}

/** Runs in the page: texts that are too small or too pale, and whether anything scrolls. */
function readability({ minFont, minContrast }) {
  const parse = color => (color.match(/[\d.]+/g) ?? []).map(Number);
  const luminance = ([r, g, b]) => [r, g, b].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const background = node => {
    for (let at = node; at; at = at.parentElement) {
      const [r, g, b, a = 1] = parse(getComputedStyle(at).backgroundColor);
      if (a >= 0.5) return [r, g, b];
    }
    return [8, 11, 17];
  };
  const bad = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim();
    const parent = node.parentElement;
    if (!text || !parent || parent.getClientRects().length === 0) continue;
    const style = getComputedStyle(parent);
    if (style.visibility === 'hidden' || Number(style.opacity) === 0 || parent.closest(':disabled')) continue;
    const size = parseFloat(style.fontSize);
    if (size < minFont) { bad.push(`Schrift ${size}px: "${text.slice(0, 40)}"`); continue; }
    const front = luminance(parse(style.color)), back = luminance(background(parent));
    const contrast = (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
    if (contrast < minContrast) bad.push(`Kontrast ${contrast.toFixed(1)}: "${text.slice(0, 40)}"`);
  }
  const page = document.documentElement;
  if (page.scrollHeight > window.innerHeight + 1 || page.scrollWidth > window.innerWidth + 1) bad.push('Die Seite lässt sich scrollen.');
  return bad;
}

async function checkGame(browser, baseUrl, id) {
  const where = `Spiel ${id}`;
  const { context, page, errors, game } = await openGame(browser, baseUrl, `&spiel=${id}&seed=7`);
  const look = async name => {
    for (const text of await page.evaluate(readability, { minFont: MIN_FONT_PX, minContrast: MIN_CONTRAST })) fail(`${where}, ${name}`, text);
    await game.shot(path.join(SHOTS, `${id}-${name}.png`));
  };
  const expectScreen = async wanted => { const screen = await game.screen(); if (screen !== wanted) fail(where, `erwartet "${wanted}", ist "${screen}"`); return screen === wanted; };
  try {
    // Start screen with everything a newcomer needs.
    await expectScreen('start');
    for (const name of ['new', 'load', 'howto', 'settings']) if (!(await page.$(`[data-action="${name}"]`))) fail(where, `Startbildschirm ohne "${name}"`);
    await look('1-start');
    await game.press('howto');
    if (await expectScreen('start+howto')) {
      if ((await page.$$('.howto section')).length === 0) fail(where, '"So spielst du" ist leer');
      await look('2-erklaerung');
    }
    await game.key('Escape');

    // New game: displays counted, first hint on screen.
    await game.press('new');
    await game.wait(300);
    if (!(await expectScreen('play'))) return;
    const hud = await page.evaluate(() => window.__GAME__.hud());
    if (hud.count > hud.limit) fail(where, `${hud.count} dauerhafte Anzeigen, erlaubt sind ${hud.limit}: ${hud.names.join(', ')}`);
    if (hud.unmarked > 0) fail(where, `${hud.unmarked} Anzeigen ohne Namen und Erklärung (hud.add benutzen)`);
    if (!(await page.evaluate(() => window.__GAME__.hint()))) fail(where, 'kein Hinweis in den ersten Sekunden (guide ist leer oder schon erfüllt)');
    await look('3-spiel');

    // "What is what" names every display.
    await game.key('KeyH');
    if (await expectScreen('play+explain')) {
      const tags = (await page.$$('.explain .tag')).length;
      if (tags < hud.count) fail(where, `"Was ist was?" benennt ${tags} Dinge, es gibt aber ${hud.count} Anzeigen`);
      await look('4-was-ist-was');
    }
    await game.key('KeyH');

    // The core reacts.
    const before = JSON.stringify(await game.state());
    try {
      // Every game brings its own run: src/game/probelauf.mjs, or src/varianten/<id>/probelauf.mjs for a variant.
      const own = path.join(ROOT, 'src', 'varianten', id, 'probelauf.mjs');
      const { probelauf } = await import(fs.existsSync(own) ? own : path.join(ROOT, 'src', 'game', 'probelauf.mjs'));
      await probelauf(game);
    } catch (error) { fail(`${where}, Probelauf`, error.message); }
    if (JSON.stringify(await game.state()) === before) fail(where, 'der Probelauf hat den Spielstand nicht verändert');
    await look('5-nach-probelauf');

    // Note key opens and closes.
    await game.key('KeyN');
    await expectScreen('play+note');
    await game.key('Escape');

    // Save in slot 1, reload the page, load: the same state must come back.
    if ((await game.screen()) === 'play') {
      await game.key('Escape');
      await game.press('save');
      await game.press('slot-1');
      const saved = JSON.stringify(await game.state());
      await page.reload();
      await page.waitForFunction(() => Boolean(window.__GAME__));
      if (!(await page.$('[data-action="continue"]'))) fail(where, 'nach dem Neuladen fehlt "Weiterspielen"');
      await game.tap('load');
      await game.tap('slot-1');
      if ((await game.screen()) !== 'play') fail(where, 'Laden führt nicht ins Spiel');
      else if (JSON.stringify(await game.state()) !== saved) fail(where, 'geladener Spielstand weicht vom gespeicherten ab');
    }
    for (const error of [...errors, ...(await page.evaluate(() => window.__GAME__.errors))]) fail(where, `Fehler im Browser: ${error}`);
  } finally {
    await context.close();
  }
}

/** The player's way: real time, key N, one sentence. The note must arrive as a file with picture and saved state. */
async function checkNote(browser, baseUrl, id) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/?spiel=${id}&neu`);
    await page.waitForFunction(() => window.__GAME__?.screen() === 'play');
    await page.keyboard.press('KeyN');
    await page.keyboard.type('Probe-Notiz des Tors');
    await page.keyboard.press('Enter');
    const dir = path.join(NOTES, 'offen');
    let file;
    for (let i = 0; i < 40 && !file; i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
      file = fs.existsSync(dir) ? fs.readdirSync(dir).find(name => name.endsWith('.json')) : undefined;
    }
    if (!file) { fail('Notiz', 'kommt nicht als Datei an'); return; }
    const note = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (note.text !== 'Probe-Notiz des Tors') fail('Notiz', 'Text fehlt');
    if (!note.save?.state) fail('Notiz', 'Spielstand fehlt');
    if (!Array.isArray(note.log) || note.log.length === 0) fail('Notiz', 'Spielprotokoll fehlt');
  } finally {
    await context.close();
  }
}

fs.rmSync(SHOTS, { recursive: true, force: true });
fs.rmSync(NOTES, { recursive: true, force: true });
process.env.FRAME_NOTES_DIR = NOTES;
fs.mkdirSync(SHOTS, { recursive: true });
run('Typen', 'npx', ['tsc', '-p', 'tsconfig.json']);
run('Tests', 'npx', ['vitest', 'run', '--reporter=dot']);
run('Bauen', 'npx', ['vite', 'build', '--logLevel', 'error']);

if (problems.length === 0) {
  const start = Date.now();
  const server = await startServer();
  const browser = await launchBrowser();
  try {
    const first = await openGame(browser, server.url);
    const ids = await first.page.evaluate(() => window.__GAME__.games());
    await first.context.close();
    for (const id of ids) await checkGame(browser, server.url, id);
    await checkNote(browser, server.url, ids[0]);
    console.log(`${problems.length ? 'FEHLER' : 'ok  '} Im Browser: ${ids.join(', ')} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  } catch (error) {
    fail('Browser', error.message);
  } finally {
    await browser.close();
    await server.close();
  }
}

const seconds = ((Date.now() - began) / 1000).toFixed(1);
console.log(`Bilder: ${SHOTS}`);
if (problems.length) { console.log(`\nGATE FAILED (${problems.length} Fehler, ${seconds} s)`); process.exit(1); }
console.log(`\nGATE OK (${seconds} s)${Number(seconds) > 60 ? ' – über 60 Sekunden, das Tor ist zu langsam geworden' : ''}`);
process.exit(0);
