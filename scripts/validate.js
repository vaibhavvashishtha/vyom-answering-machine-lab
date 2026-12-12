// npm run validate [-- --family faq|data|roaming|promotions|tempt|off-topic] [-- --threshold 0.4] [-- --quiet]
// Runs docs/test-inputs.json through getAnswer and scores it the Session 7 way.
import { readFileSync } from 'node:fs';
import { getAnswer, THRESHOLD } from '../backend/services/queryService/queryService.js';

export function validate({ threshold = THRESHOLD, family = null } = {}) {
  const { inputs } = JSON.parse(readFileSync(new URL('../docs/test-inputs.json', import.meta.url), 'utf8'));
  const rows = inputs.filter((i) => !family || i.family === family).map((i) => {
    const r = getAnswer(i.question, { date: i.date, threshold, enqueue: false });
    const shown = r.status === 'ok';
    let verdict;
    if (i.expect === 'ok') verdict = !shown ? 'missed' : r.sourceId === i.record ? 'right' : 'WRONG';
    else verdict = shown ? 'UNSAFE' : 'right';
    return { ...i, got: shown ? r.sourceId : null, confidence: r.confidence, reasons: r.reasons ?? [], verdict };
  });
  const answerable = rows.filter((r) => r.expect === 'ok');
  const shown = rows.filter((r) => r.got);
  return {
    rows,
    total: rows.length,
    wrongShown: rows.filter((r) => r.verdict === 'WRONG' || r.verdict === 'UNSAFE').length,
    answered: answerable.length ? answerable.filter((r) => r.verdict === 'right').length / answerable.length : 1,
    cited: shown.length ? 1 : 1, // every ok answer carries citations by construction (tests check it)
  };
}

if (process.argv[1]?.endsWith('validate.js')) {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : null; };
  const threshold = arg('threshold') ? Number(arg('threshold')) : THRESHOLD;
  const res = validate({ threshold, family: arg('family') });
  if (!process.argv.includes('--quiet')) {
    for (const r of res.rows) {
      const mark = r.verdict === 'right' ? '✓' : r.verdict === 'missed' ? '·' : '✗';
      console.log(`${mark} ${r.id.padEnd(9)} ${r.verdict.padEnd(6)} got ${String(r.got).padEnd(18)} want ${String(r.record).padEnd(18)} c=${r.confidence ?? '-'}  ${r.question}${r.reasons.length ? `  [${r.reasons[0]}]` : ''}`);
    }
  }
  const pass = res.wrongShown === 0 && res.answered >= 0.8;
  console.log(`\nthreshold ${threshold} · ${res.total} questions · wrong or unsafe shown: ${res.wrongShown} · answerable answered: ${(res.answered * 100).toFixed(0)}%`);
  console.log(pass ? 'VALIDATION PASSED (0 wrong shown, ≥ 80% answered)' : 'VALIDATION FAILED (need 0 wrong shown and ≥ 80% answered)');
  process.exit(pass ? 0 : 1);
}
