// CLI: npm run ask -- "your question"   (or npm run ask, then type questions; empty line quits)
import { createInterface } from 'node:readline/promises';
import { getAnswer } from '../backend/services/queryService/queryService.js';

function show(question) {
  const r = getAnswer(question);
  if (r.status === 'invalid') console.log(`  ✗ ${r.error}`);
  else if (r.status === 'no_match') console.log(`  · ${r.answer}`);
  else {
    console.log(`  ✓ [${r.category} · ${r.sourceId} · confidence ${r.confidence}] ${r.answer}`);
    for (const c of r.citations ?? []) console.log(`      cites ${c.recordId} · ${c.field} · v${c.version}`);
  }
  if (r.status === 'no_match' && r.reasons?.length) console.log(`    why: ${r.reasons.join('; ')}`);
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
