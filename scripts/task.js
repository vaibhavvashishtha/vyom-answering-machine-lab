// npm run task -- 05-task  (or T-801, docs/05-task.md)   sets the task boundary; npm run task   shows it.
import { writeFileSync, readdirSync, existsSync } from 'node:fs';
import { findTask, readTask, currentTask } from './tasks-lib.js';

const available = () => [
  ...(existsSync('docs/05-task.md') ? ['05-task'] : []),
  ...(existsSync('tasks') ? readdirSync('tasks').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)) : []),
].join(', ');

const arg = process.argv[2];
if (!arg) {
  const t = currentTask();
  console.log(t ? `Current task: ${t.id} (${t.path})\n${t.head}` : `No task set. Try: npm run task -- 05-task\nTasks: ${available()}`);
  process.exit(0);
}
const path = findTask(arg);
if (!path) { console.error(`No task called "${arg}". Tasks: ${available()}`); process.exit(1); }
const task = readTask(path);
if (!task) { console.error(`${path} has no front matter (--- id / scope / max_prod_files / max_changed_lines ---), so it can't be a task boundary.`); process.exit(1); }
writeFileSync('.current-task', `${path}\n`);
console.log(`Task set: ${task.id} (${path})\n${task.head}\n\nWhen you're done: npm run scope`);
