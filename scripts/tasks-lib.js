// Shared by npm run task and npm run scope: find a task file and read its front matter.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';

/** T-801, t-801, T-801.md, tasks/T-801.md, 05-task, docs/05-task.md → the file's path, or null. */
export function findTask(arg) {
  const name = basename(String(arg ?? '')).replace(/\.md$/i, '');
  if (!name) return null;
  // Match the real file name in any case, so t-801 works on Linux too and shows as tasks/T-801.md.
  for (const dir of ['tasks', 'docs']) {
    if (!existsSync(dir)) continue;
    const hit = readdirSync(dir).find((f) => f.toLowerCase() === `${name.toLowerCase()}.md`);
    if (hit) return `${dir}/${hit}`;
  }
  return null;
}

/** The task's front matter, or null if the file has none. Handles Windows line endings and a BOM. */
export function readTask(path) {
  const text = readFileSync(path, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const field = (k) => m[1].match(new RegExp(`^${k}:[ \\t]*(.*)$`, 'm'))?.[1]?.trim();
  const list = (v) => (v ?? '').replace(/^\[|\]$/g, '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    path,
    id: field('id') ?? basename(path, '.md'),
    title: field('title') ?? '',
    head: m[1],
    scope: list(field('scope')),
    reads: list(field('reads')),
    maxFiles: Number(field('max_prod_files') ?? Infinity),
    maxLines: Number(field('max_changed_lines') ?? Infinity),
  };
}

/** The current task from .current-task (a path, or an id from older versions), or null. */
export function currentTask() {
  if (!existsSync('.current-task')) return null;
  const saved = readFileSync('.current-task', 'utf8').trim();
  const path = existsSync(saved) ? saved : findTask(saved);
  return path ? readTask(path) : null;
}
