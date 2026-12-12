// npm run scope: are your changes since your last commit inside the current task's scope and limits?
// To include your commits too: BASE=main npm run scope
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { currentTask } from './tasks-lib.js';

const task = currentTask();
if (!task) { console.error('No task set. npm run task -- 05-task'); process.exit(1); }

const sh = (c) => execSync(c, { encoding: 'utf8' }).trim();
const base = process.env.BASE ? sh(`git merge-base HEAD ${process.env.BASE}`) : 'HEAD';
const stat = sh(`git diff --numstat ${base}`).split('\n').filter(Boolean).map((l) => {
  const [a, d, f] = l.split('\t'); return { f, n: (Number(a) || 0) + (Number(d) || 0) };
});
const untracked = sh('git ls-files --others --exclude-standard').split('\n').filter(Boolean)
  .filter((f) => f !== '.current-task').map((f) => ({ f, n: readFileSync(f, 'utf8').split('\n').length }));
const changed = [...stat, ...untracked];

const outside = changed.filter((c) => !task.scope.includes(c.f));
const prod = changed.filter((c) => task.scope.includes(c.f) && !c.f.startsWith('tests/') && !c.f.endsWith('.md'));
const lines = changed.reduce((s, c) => s + c.n, 0);

console.log(`${task.id}: ${changed.length} file(s) changed, ${lines} line(s)`);
let bad = 0;
if (outside.length) { bad++; console.log(`✗ outside scope: ${outside.map((c) => c.f).join(', ')}`); }
if (prod.length > task.maxFiles) { bad++; console.log(`✗ ${prod.length} production files (max ${task.maxFiles})`); }
if (lines > task.maxLines) { bad++; console.log(`✗ ${lines} changed lines (max ${task.maxLines})`); }
console.log(bad ? 'SCOPE CHECK FAILED' : '✓ SCOPE OK');
process.exit(bad ? 1 : 0);
