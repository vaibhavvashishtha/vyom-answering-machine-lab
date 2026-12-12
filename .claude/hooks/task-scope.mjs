// PreToolUse hook (Session 7): blocks Edit/Write/MultiEdit on files outside the current task's scope.
// Exit 0 = allow. Exit 2 = block (Claude Code shows stderr to the agent). Reads are never blocked.
// The task comes from `npm run task -- <id>` (.current-task); scope is the task file's `scope:` list.
import { readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || resolve(import.meta.dirname, '..', '..');
process.chdir(root);
const { currentTask } = await import(new URL('../../scripts/tasks-lib.js', import.meta.url));

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const filePath = input.tool_input?.file_path;
if (!['Edit', 'Write', 'MultiEdit'].includes(input.tool_name) || !filePath) process.exit(0);

const file = relative(root, resolve(root, filePath)).split(sep).join('/');
if (file.startsWith('..')) process.exit(0); // outside this project: not this hook's job

const task = currentTask();
if (!task) {
  console.error('Reminder: no current task is set. Run npm run task -- 05-task (or T-801..T-806) to set the boundary.');
  process.exit(0);
}
if (!task.scope.includes(file)) {
  console.error(`Blocked by task boundary: ${file} is not in ${task.id}'s scope (${task.scope.join(', ')}). ` +
    'Ask the human to widen the task or start a new one.');
  process.exit(2);
}
process.exit(0);
