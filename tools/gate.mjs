// The quick gate for stages 1 and 2: does it start, does the core react, does the frame work, can it be read.
// Aim: under 60 seconds. It never judges whether the game is good.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openGame, ROOT, startServer } from './lib/session.mjs';

const MIN_FONT_PX = 18;
const MIN_CONTRAST = 4.5;
const SHOTS = path.join(ROOT, 'artifacts', 'shots');
const NOTES = path.join(ROOT, 'artifacts', 'gate-notes');
const began = Date.now();
const problems = [];
const fail = (where, text) => { problems.push(`${where}: ${text}`); console.log(`  ERROR ${where}: ${text}`); };

function run(label, command, args) {
  const start = Date.now();
  try {
    execFileSync(command, args, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
    console.log(`ok    ${label} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  } catch (error) {
    console.log(`${error.stdout ?? ''}${error.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n'));
    fail(label, 'failed');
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
    if (size < minFont) { bad.push(`font ${size}px: "${text.slice(0, 40)}"`); continue; }
    const front = luminance(parse(style.color)), back = luminance(background(parent));
    const contrast = (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
    if (contrast < minContrast) bad.push(`contrast ${contrast.toFixed(1)}: "${text.slice(0, 40)}"`);
  }
  const page = document.documentElement;
  if (page.scrollHeight > window.innerHeight + 1 || page.scrollWidth > window.innerWidth + 1) bad.push('the page can be scrolled');
  return bad;
}

async function checkGame(browser, baseUrl, id) {
  const where = `game ${id}`;
  const { context, page, errors, game } = await openGame(browser, baseUrl, `&game=${id}&seed=7`);
  const look = async name => {
    for (const text of await page.evaluate(readability, { minFont: MIN_FONT_PX, minContrast: MIN_CONTRAST })) fail(`${where}, ${name}`, text);
    await game.shot(path.join(SHOTS, `${id}-${name}.png`));
  };
  const expectScreen = async wanted => { const screen = await game.screen(); if (screen !== wanted) fail(where, `expected "${wanted}", got "${screen}"`); return screen === wanted; };
  try {
    // Start screen with everything a newcomer needs.
    await expectScreen('start');
    for (const name of ['new', 'load', 'howto', 'settings']) if (!(await page.$(`[data-action="${name}"]`))) fail(where, `start screen without "${name}"`);
    await look('1-start');
    await game.press('howto');
    if (await expectScreen('start+howto')) {
      if ((await page.$$('.howto section')).length === 0) fail(where, 'the "how to play" page is empty');
      await look('2-how-to-play');
    }
    await game.key('Escape');

    // New game: displays counted, first hint on screen.
    await game.press('new');
    await game.wait(300);
    if (!(await expectScreen('play'))) return;
    const hud = await page.evaluate(() => window.__GAME__.hud());
    if (hud.count > hud.limit) fail(where, `${hud.count} permanent displays, ${hud.limit} are allowed: ${hud.names.join(', ')}`);
    if (hud.unmarked > 0) fail(where, `${hud.unmarked} displays without name and explanation (use hud.add)`);
    if (!(await page.evaluate(() => window.__GAME__.hint()))) fail(where, 'no hint in the first seconds (guide is empty or already done)');
    await look('3-game');

    // "What is what" names every display.
    await game.key('KeyH');
    if (await expectScreen('play+explain')) {
      const tags = (await page.$$('.explain .tag')).length;
      if (tags < hud.count) fail(where, `"what is what" names ${tags} things, but there are ${hud.count} displays`);
      await look('4-what-is-what');
    }
    await game.key('KeyH');

    // The core reacts.
    const before = JSON.stringify(await game.state());
    try {
      // Every game brings its own run: src/game/playthrough.mjs, or src/variants/<id>/playthrough.mjs for a variant.
      const own = path.join(ROOT, 'src', 'variants', id, 'playthrough.mjs');
      const { playthrough } = await import(fs.existsSync(own) ? own : path.join(ROOT, 'src', 'game', 'playthrough.mjs'));
      await playthrough(game);
    } catch (error) { fail(`${where}, playthrough`, error.message); }
    if (JSON.stringify(await game.state()) === before) fail(where, 'the playthrough did not change the game state');
    await look('5-after-playthrough');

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
      if (!(await page.$('[data-action="continue"]'))) fail(where, 'no "continue" after reloading the page');
      await game.tap('load');
      await game.tap('slot-1');
      if ((await game.screen()) !== 'play') fail(where, 'loading does not lead into the game');
      else if (JSON.stringify(await game.state()) !== saved) fail(where, 'the loaded state differs from the saved one');
    }
    for (const error of [...errors, ...(await page.evaluate(() => window.__GAME__.errors))]) fail(where, `browser error: ${error}`);
  } finally {
    await context.close();
  }
}

/** The player's way: real time, key N, one sentence. The note must arrive as a file with picture and saved state. */
async function checkNote(browser, baseUrl, id) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/?game=${id}&new`);
    await page.waitForFunction(() => window.__GAME__?.screen() === 'play');
    await page.keyboard.press('KeyN');
    await page.keyboard.type('gate test note');
    await page.keyboard.press('Enter');
    const dir = path.join(NOTES, 'open');
    let file;
    for (let i = 0; i < 40 && !file; i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
      file = fs.existsSync(dir) ? fs.readdirSync(dir).find(name => name.endsWith('.json')) : undefined;
    }
    if (!file) { fail('note', 'does not arrive as a file'); return; }
    const note = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (note.text !== 'gate test note') fail('note', 'text is missing');
    if (!note.save?.state) fail('note', 'saved state is missing');
    if (!Array.isArray(note.log) || note.log.length === 0) fail('note', 'play log is missing');
  } finally {
    await context.close();
  }
}

fs.rmSync(SHOTS, { recursive: true, force: true });
fs.rmSync(NOTES, { recursive: true, force: true });
process.env.FRAME_NOTES_DIR = NOTES;
fs.mkdirSync(SHOTS, { recursive: true });
run('types', 'npx', ['tsc', '-p', 'tsconfig.json']);
run('tests', 'npx', ['vitest', 'run', '--reporter=dot']);
run('build', 'npx', ['vite', 'build', '--logLevel', 'error']);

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
    console.log(`${problems.length ? 'ERROR' : 'ok   '} in the browser: ${ids.join(', ')} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  } catch (error) {
    fail('browser', error.message);
  } finally {
    await browser.close();
    await server.close();
  }
}

const seconds = ((Date.now() - began) / 1000).toFixed(1);
console.log(`pictures: ${SHOTS}`);
if (problems.length) { console.log(`\nGATE FAILED (${problems.length} errors, ${seconds} s)`); process.exit(1); }
console.log(`\nGATE OK (${seconds} s)${Number(seconds) > 60 ? ' - over 60 seconds, the gate has become too slow' : ''}`);
process.exit(0);
