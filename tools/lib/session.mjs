// Shared by the tools: a dev server on a free port and a browser page with the game in test mode.
// In test mode play time stands still until a tool lets it pass, so every run can be repeated.
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const VIEW = { width: 1920, height: 1080 };

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => resolve(port)); });
  });
}

export async function startServer() {
  const { createServer } = await import('vite');
  const port = await freePort();
  // No file watching and no hot reload: a running test must never restart because somebody saved a file.
  const server = await createServer({ root: ROOT, logLevel: 'error', server: { port, strictPort: true, host: '127.0.0.1', open: false, hmr: false, watch: null } });
  await server.listen();
  return { url: `http://127.0.0.1:${port}`, close: () => server.close() };
}

export async function launchBrowser() {
  const { chromium } = await import('playwright');
  return chromium.launch();
}

/** Opens the game. `query` is added to "?test", for example "&spiel=a" or "&seed=7". */
export async function openGame(browser, baseUrl, query = '') {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(`${baseUrl}/?test${query}`);
  await page.waitForFunction(() => Boolean(window.__GAME__), undefined, { timeout: 20_000 });
  return { context, page, errors, game: driver(page) };
}

/** What a scripted run may do. Coordinates are screen pixels of the 1920x1080 picture. */
export function driver(page) {
  const advance = ms => page.evaluate(time => window.__GAME__.advance(time), ms);
  return {
    page,
    describe: () => page.evaluate(() => window.__GAME__.describe()),
    state: () => page.evaluate(() => window.__GAME__.state()),
    screen: () => page.evaluate(() => window.__GAME__.screen()),
    wait: advance,
    click: async (x, y) => { await page.mouse.click(x, y); await advance(100); },
    key: async code => { await page.keyboard.press(code); await advance(100); },
    press: async name => { await page.click(`[data-action="${name}"]`); await advance(100); },
    /** Like press, but no play time passes afterwards. */
    tap: name => page.click(`[data-action="${name}"]`),
    shot: file => page.screenshot({ path: file }),
  };
}
