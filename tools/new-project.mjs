// Starts a new project from this template: node tools/new-project.mjs <name>
// Copies everything except what was installed, built or noted, into ../<name>, with a fresh git history.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/session.mjs';

const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) { console.error('Name missing: lower-case letters, digits and hyphens only. Example: node tools/new-project.mjs mygame'); process.exit(1); }
const target = path.join(path.dirname(ROOT), name);
if (fs.existsSync(target)) { console.error(`${target} already exists.`); process.exit(1); }

const skip = new Set(['node_modules', '.git', 'dist', 'artifacts']);
const skipPaths = new Set(['notes/open', 'notes/done', 'notes/log', 'status/round.json', '.claude/settings.local.json'].map(entry => path.join(ROOT, entry)));
fs.cpSync(ROOT, target, { recursive: true, filter: source => !skip.has(path.basename(source)) && !skipPaths.has(source) });

const packageFile = path.join(target, 'package.json');
fs.writeFileSync(packageFile, `${JSON.stringify({ ...JSON.parse(fs.readFileSync(packageFile, 'utf8')), name }, null, 2)}\n`);
const git = (...args) => execFileSync('git', args, { cwd: target, stdio: 'pipe' });
// GitHub creates new repositories with SHA-256. A local repository with the older SHA-1 cannot be pushed there.
git('init', '-q', '-b', 'main', '--object-format=sha256');
git('add', '-A');
git('commit', '-q', '-m', 'Start from the game template');

console.log(`Created: ${target}`);
console.log('Next:');
console.log('  1. Open that folder in Claude Code and run "npm install" once.');
console.log('  2. Start a new chat there and type the first command from its README, followed by your idea in your own words.');
console.log('For GitHub: create an empty repository there (no README), then "git remote add origin <address>" and "git push -u origin main".');
