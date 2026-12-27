// Keeps a stage inside its limit: time and written tokens since the stage began.
//   node tools/budget.mjs start <brief|core|variants|round|production> [minutes] [tokens]
//   node tools/budget.mjs            how much of the limit is used
// Tokens are read from Claude Code's own session files of this project folder, sub-agents included.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { ROOT } from './lib/session.mjs';

const LIMITS = { brief: [15, 100_000], core: [120, 500_000], variants: [120, 1_000_000], round: [120, 300_000], production: [0, 0] };
const file = path.join(ROOT, 'status', 'round.json');
const [command, stage, minutesArg, tokensArg] = process.argv.slice(2);

if (command === 'start') {
  if (!LIMITS[stage]) { console.error(`Stage missing. There are: ${Object.keys(LIMITS).join(', ')}`); process.exit(1); }
  const [minutes, tokens] = LIMITS[stage];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ stage, start: new Date().toISOString(), minutes: Number(minutesArg) || minutes, tokens: Number(tokensArg) || tokens }, null, 1));
}
if (!fs.existsSync(file)) { console.log('No stage started. Start one with: node tools/budget.mjs start core'); process.exit(0); }

const round = JSON.parse(fs.readFileSync(file, 'utf8'));
const sessions = path.join(os.homedir(), '.claude', 'projects', ROOT.replace(/[^a-zA-Z0-9]/g, '-'));
const files = [];
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== 'memory' && entry.name !== 'tool-results') walk(full); } else if (entry.name.endsWith('.jsonl') && fs.statSync(full).mtime.toISOString() >= round.start) files.push(full);
  }
})(sessions);

let written = 0;
const seen = new Set();
for (const name of files) {
  for await (const line of readline.createInterface({ input: fs.createReadStream(name), crlfDelay: Infinity })) {
    if (!line.includes('"usage"')) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    const message = entry.message;
    if (entry.type !== 'assistant' || !message?.usage || !entry.timestamp || entry.timestamp < round.start) continue;
    const id = `${message.id}:${entry.requestId ?? ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    written += message.usage.output_tokens ?? 0;
  }
}

const minutes = Math.round((Date.now() - Date.parse(round.start)) / 60_000);
const million = n => (n / 1e6).toFixed(2);
const over = (round.minutes > 0 && minutes >= round.minutes) || (round.tokens > 0 && written >= round.tokens);
const near = (round.minutes > 0 && minutes >= round.minutes * 0.8) || (round.tokens > 0 && written >= round.tokens * 0.8);
console.log(`Stage ${round.stage}, started ${round.start}`);
console.log(`Time: ${minutes}${round.minutes ? ` of ${round.minutes}` : ''} minutes`);
console.log(`Written tokens: ${million(written)}${round.tokens ? ` of ${million(round.tokens)}` : ''} million${files.length === 0 ? ' (no session files found)' : ''}`);
console.log(over ? 'LIMIT REACHED: start nothing new, show what is there.' : near ? 'Over 80 % of the limit: only finish what is open.' : 'Within the limit.');
