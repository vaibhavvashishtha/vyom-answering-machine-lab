// npm run chunks [-- ANS-006 | PLAN-POST-599 | --stats]: see what goes into each vector.
import { allChunks } from '../backend/services/chunkService/chunkService.js';

const arg = process.argv[2];
const chunks = allChunks();
if (!arg || arg === '--stats') {
  const records = new Set(chunks.map((c) => c.recordId)).size;
  const words = chunks.map((c) => c.text.split(/\s+/).length);
  console.log(`${chunks.length} chunks from ${records} records · ${(chunks.length / records).toFixed(1)} per record · ${Math.min(...words)}–${Math.max(...words)} words each`);
  if (!arg) console.log('Show one record: npm run chunks -- ANS-006   (or PLAN-POST-599, ROAM-ASIA-10, PROMO-WINTER-2026)');
} else {
  const mine = chunks.filter((c) => c.recordId === arg.toUpperCase());
  if (!mine.length) { console.error(`No chunks for ${arg}`); process.exit(1); }
  for (const c of mine) console.log(`${c.chunkId.padEnd(26)} ${c.text}`);
}
