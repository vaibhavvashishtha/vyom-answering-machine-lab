// npm run sweep: validation at thresholds 0 to 0.95, to choose the confidence threshold from evidence.
import { validate } from './validate.js';

console.log('threshold  wrong/unsafe shown  answerable answered');
for (let t = 0; t <= 0.951; t += 0.05) {
  const r = validate({ threshold: Number(t.toFixed(2)) });
  const ok = r.wrongShown === 0 && r.answered >= 0.8;
  console.log(`  ${t.toFixed(2)}        ${String(r.wrongShown).padStart(2)}                  ${(r.answered * 100).toFixed(0).padStart(3)}%   ${ok ? '← passes' : ''}`);
}
console.log('\nPick a threshold that shows nothing wrong, answers ≥ 80%, and keeps a margin above the last unsafe one. Record it in docs/threshold.md.');
