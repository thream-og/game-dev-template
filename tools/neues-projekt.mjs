// Starts a new project from this template: node tools/neues-projekt.mjs <name>
// Copies everything except what was installed, built or noted, into ../<name>, with a fresh git history.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/session.mjs';

const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) { console.error('Name fehlt: nur Kleinbuchstaben, Ziffern und Bindestrich. Beispiel: node tools/neues-projekt.mjs meinspiel'); process.exit(1); }
const target = path.join(path.dirname(ROOT), name);
if (fs.existsSync(target)) { console.error(`${target} gibt es schon.`); process.exit(1); }

const skip = new Set(['node_modules', '.git', 'dist', 'artifacts']);
const skipPaths = new Set(['notizen/offen', 'notizen/erledigt', 'notizen/protokoll', 'status/runde.json', '.claude/settings.local.json'].map(entry => path.join(ROOT, entry)));
fs.cpSync(ROOT, target, { recursive: true, filter: source => !skip.has(path.basename(source)) && !skipPaths.has(source) });

const packageFile = path.join(target, 'package.json');
fs.writeFileSync(packageFile, `${JSON.stringify({ ...JSON.parse(fs.readFileSync(packageFile, 'utf8')), name }, null, 2)}\n`);
const git = (...args) => execFileSync('git', args, { cwd: target, stdio: 'pipe' });
// GitHub creates new repositories with SHA-256. A local repository with the older SHA-1 cannot be pushed there.
git('init', '-q', '-b', 'main', '--object-format=sha256');
git('add', '-A');
git('commit', '-q', '-m', 'Start from the game template');

console.log(`Angelegt: ${target}`);
console.log('Weiter so:');
console.log(`  1. Den Ordner in Claude Code öffnen und einmal "npm install" laufen lassen.`);
console.log(`  2. /neu <deine Idee in deinen Worten>`);
console.log('Für GitHub: dort ein leeres Repo anlegen (ohne README), dann "git remote add origin <Adresse>" und "git push -u origin main".');
