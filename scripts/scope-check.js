// npm run scope: are your changes since BASE (default: your last commit) inside the current task's scope and limits?
// To include commits: BASE=final npm run scope
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

if (!existsSync('.current-task')) { console.error('No task set. npm run task -- T-801'); process.exit(1); }
const id = readFileSync('.current-task', 'utf8').trim();
const head = readFileSync(`tasks/${id}.md`, 'utf8').split('---')[1];
const field = (k) => head.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1].trim();
const scope = field('scope').replace(/^\[|\]$/g, '').split(',').map((s) => s.trim());
const maxFiles = Number(field('max_prod_files'));
const maxLines = Number(field('max_changed_lines'));

const sh = (c) => execSync(c, { encoding: 'utf8' }).trim();
const base = process.env.BASE ? sh(`git merge-base HEAD ${process.env.BASE}`) : 'HEAD';
const stat = sh(`git diff --numstat ${base}`).split('\n').filter(Boolean).map((l) => {
  const [a, d, f] = l.split('\t'); return { f, n: Number(a) + Number(d) };
});
const untracked = sh('git ls-files --others --exclude-standard').split('\n').filter(Boolean)
  .filter((f) => f !== '.current-task').map((f) => ({ f, n: readFileSync(f, 'utf8').split('\n').length }));
const changed = [...stat, ...untracked];

const outside = changed.filter((c) => !scope.includes(c.f));
const prod = changed.filter((c) => scope.includes(c.f) && !c.f.startsWith('tests/') && !c.f.endsWith('.md'));
const lines = changed.reduce((s, c) => s + c.n, 0);

console.log(`${id}: ${changed.length} file(s) changed, ${lines} line(s)`);
let bad = 0;
if (outside.length) { bad++; console.log(`✗ outside scope: ${outside.map((c) => c.f).join(', ')}`); }
if (prod.length > maxFiles) { bad++; console.log(`✗ ${prod.length} production files (max ${maxFiles})`); }
if (lines > maxLines) { bad++; console.log(`✗ ${lines} changed lines (max ${maxLines})`); }
console.log(bad ? 'SCOPE CHECK FAILED' : '✓ SCOPE OK');
process.exit(bad ? 1 : 0);
