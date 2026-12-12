// npm run context -- T-804 (or -- 05-task, or -- all): estimates how much of the model's context a task needs.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { findTask, readTask } from './tasks-lib.js';

const arg = process.argv[2];
if (!arg) { console.error('Which task? Example: npm run context -- T-804 (or: npm run context -- all)'); process.exit(1); }
const budget = Number(process.env.CONTEXT_BUDGET ?? 20_000);

const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((n) => {
  const rel = `${dir}/${n}`;
  return statSync(rel).isDirectory() ? walk(rel) : [rel];
}) : []);

let files;
if (arg === 'all') {
  files = ['backend', 'tests', 'docs', 'data'].flatMap(walk);
  console.log('Every file in backend/, tests/, docs/ and data/\n');
} else {
  const path = findTask(arg);
  const task = path && readTask(path);
  if (!task) { console.error(`No task with front matter called "${arg}".`); process.exit(1); }
  files = [...new Set([task.path, ...task.reads, ...task.scope])];
  console.log(`${task.id} · ${task.title}: the task, the files it reads and the files it may change\n`);
}

const n = (x) => x.toLocaleString('en-US');
const width = Math.max(4, ...files.map((f) => f.length));
console.log(`${'file'.padEnd(width)}  ${'characters'.padStart(10)}  ${'~tokens'.padStart(8)}`);
let total = 0;
for (const file of files) {
  const chars = existsSync(file) ? readFileSync(file, 'utf8').length : 0;
  const tokens = Math.round(chars / 4);
  total += tokens;
  console.log(`${file.padEnd(width)}  ${n(chars).padStart(10)}  ${n(tokens).padStart(8)}${chars ? '' : '  (not there yet)'}`);
}
const pct = Math.round((total / budget) * 100);
console.log(`\nTotal: ~${n(Math.round(total / 100) * 100)} of ${n(budget)} tokens (${pct}%) ${total <= budget ? '✓' : '✗'}`);
if (total > budget) console.log('✗ Too much for one task: split it, or give the agent less to read.');
console.log('\nAn estimate (4 characters ≈ 1 token). In Claude Code, /context shows what is really loaded.');
