// npm run demo: sample questions through getAnswer, with the record each should hit.
import { getAnswer } from '../backend/services/queryService/queryService.js';

const SAMPLES = [
  ['What prepaid plans do you have?', 'ANS-001'],
  ['postpaid family plan', 'ANS-002'],
  ['upgrade my plan', 'ANS-003'],
  ['Why is my bill so high this month?', 'ANS-004'],
  ['Can I pay by UPI?', 'ANS-005'],
  ['travelling abroad next week', 'ANS-006'],
  ['internet is very slow', 'ANS-007'],
  ['Is 5G in my city?', 'ANS-008'],
  ['port my number from another operator', 'ANS-009'],
  ['I lost my SIM', 'ANS-010'],
  ['customer care number', 'ANS-011'],
  ['check my data balance', 'ANS-012'],
  ['what is the weather today', null],
  ['', 'invalid'],
];

let wrong = 0;
for (const [q, want] of SAMPLES) {
  let got;
  try {
    const r = getAnswer(q);
    got = r.status === 'ok' ? r.sourceId : r.status === 'no_match' ? null : 'invalid';
  } catch (e) {
    got = `error: ${e.message}`;
  }
  const pass = got === want;
  if (!pass) wrong++;
  console.log(`${pass ? '✓' : '✗'} ${JSON.stringify(q).padEnd(42)} → ${String(got).padEnd(10)} (expected ${want})`);
}
console.log(wrong ? `\n${wrong} of ${SAMPLES.length} wrong.` : `\nAll ${SAMPLES.length} as expected.`);
process.exit(wrong ? 1 : 0);
