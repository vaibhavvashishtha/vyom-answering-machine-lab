// npm run task -- T-801   sets the task boundary (.current-task); npm run task   shows it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const id = process.argv[2];
if (!id) {
  console.log(existsSync('.current-task') ? `Current task: ${readFileSync('.current-task', 'utf8').trim()}` : 'No task set. npm run task -- T-801');
  process.exit(0);
}
if (!existsSync(`tasks/${id}.md`)) { console.error(`No tasks/${id}.md`); process.exit(1); }
writeFileSync('.current-task', `${id}\n`);
const head = readFileSync(`tasks/${id}.md`, 'utf8').split('---')[1];
console.log(`Task set: ${id}\n${head.trim()}`);
