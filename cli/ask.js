// CLI: npm run ask -- "your question"   (or npm run ask, then type questions; empty line quits)
import { createInterface } from 'node:readline/promises';
import { getAnswer } from '../backend/services/queryService/queryService.js';

function show(question) {
  // The CLI's queue would vanish when it exits, so it doesn't queue; `npm start` has the real queue panel.
  const r = getAnswer(question, { enqueue: false });
  if (r.status === 'invalid') console.log(`  ✗ ${r.error}`);
  else if (r.status === 'no_match') console.log(`  · ${r.answer}`);
  else if (r.status === 'queued') console.log(`  → ${r.answer} (in the app it waits in the supervisor queue)`);
  else {
    console.log(`  ✓ [${r.category} · ${r.sourceId}${r.chunkId ? ` via ${r.chunkId}` : ''} · confidence ${r.confidence}] ${r.answer}`);
    for (const c of r.citations ?? []) console.log(`      cites ${c.recordId} · ${c.field} · v${c.version}`);
  }
  if ((r.status === 'no_match' || r.status === 'queued') && r.reasons?.length) console.log(`    why: ${r.reasons.join('; ')}`);
}

const arg = process.argv.slice(2).join(' ');
if (arg) {
  show(arg);
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  for (;;) {
    const q = await rl.question('Ask Vyom (empty to quit): ');
    if (!q.trim()) break;
    show(q);
  }
  rl.close();
}
