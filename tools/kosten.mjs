// Keeps a stage inside its limit: time and written tokens since the stage began.
//   node tools/kosten.mjs start <probe|varianten|runde|neu|ernst> [minutes] [tokens]
//   node tools/kosten.mjs            how much of the limit is used
// Tokens are read from Claude Code's own session files of this project folder, sub-agents included.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { ROOT } from './lib/session.mjs';

const LIMITS = { neu: [15, 100_000], probe: [120, 500_000], varianten: [120, 1_000_000], runde: [120, 300_000], ernst: [0, 0] };
const file = path.join(ROOT, 'status', 'runde.json');
const [command, stage, minutesArg, tokensArg] = process.argv.slice(2);

if (command === 'start') {
  if (!LIMITS[stage]) { console.error(`Stufe fehlt. Es gibt: ${Object.keys(LIMITS).join(', ')}`); process.exit(1); }
  const [minutes, tokens] = LIMITS[stage];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ stufe: stage, start: new Date().toISOString(), minuten: Number(minutesArg) || minutes, tokens: Number(tokensArg) || tokens }, null, 1));
}
if (!fs.existsSync(file)) { console.log('Keine Stufe begonnen. Beginnen mit: node tools/kosten.mjs start probe'); process.exit(0); }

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
const million = n => (n / 1e6).toFixed(2).replace('.', ',');
const over = (round.minuten > 0 && minutes >= round.minuten) || (round.tokens > 0 && written >= round.tokens);
const near = (round.minuten > 0 && minutes >= round.minuten * 0.8) || (round.tokens > 0 && written >= round.tokens * 0.8);
console.log(`Stufe ${round.stufe}, begonnen ${round.start}`);
console.log(`Zeit: ${minutes}${round.minuten ? ` von ${round.minuten}` : ''} Minuten`);
console.log(`Geschriebene Tokens: ${million(written)}${round.tokens ? ` von ${million(round.tokens)}` : ''} Mio.${files.length === 0 ? ' (keine Sitzungsdateien gefunden)' : ''}`);
console.log(over ? 'GRENZE ERREICHT: nichts Neues beginnen, zeigen, was da ist.' : near ? 'Über 80 % der Grenze: nur noch abschließen.' : 'Im Rahmen.');
