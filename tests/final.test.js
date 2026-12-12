// final branch: vectors, the Session 7 catalogue, citations, checks and the measured threshold.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LocalEmbedder, cosine, buildIndex } from '../backend/services/vectorService/vectorService.js';
import { loadCatalogue, render } from '../backend/services/catalogueService/catalogueService.js';
import { getAnswer, THRESHOLD, QUEUED_ANSWER } from '../backend/services/queryService/queryService.js';
import { validate } from '../scripts/validate.js';

const DATE = '2026-12-07';
const ask = (q) => getAnswer(q, { date: DATE, enqueue: false });

test('V1 embeddings are unit length and cosine of a text with itself is 1', () => {
  const e = new LocalEmbedder().fit(['roaming pack abroad', 'pay my bill']);
  const v = e.embed('roaming pack abroad');
  assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9);
  assert.ok(Math.abs(cosine(v, v) - 1) < 1e-9);
});

test('V2 similar texts are closer than unrelated ones (trigrams catch "travelling" ~ "travel")', () => {
  const e = new LocalEmbedder().fit(['travel abroad roaming', 'pay bill upi', 'slow internet speed']);
  const q = e.embed('travelling overseas');
  assert.ok(cosine(q, e.embed('travel abroad roaming')) > cosine(q, e.embed('pay bill upi')));
});

test('V3 the index returns the nearest item first', () => {
  const idx = buildIndex([{ id: 'a', text: 'lost sim replacement' }, { id: 'b', text: 'roaming pack travel' }]);
  assert.equal(idx.search('I lost my SIM', 1)[0].id, 'a');
});

test('C1 every catalogue answer cites the record, its fields and its version', () => {
  for (const r of loadCatalogue()) {
    const { answer, citations } = render(r);
    assert.ok(answer.length > 0 && answer.length <= 500, r.id);
    assert.ok(citations.length > 0, r.id);
    for (const c of citations) assert.deepEqual([c.recordId, c.version], [r.id, r.version]);
  }
});

test('C2 every number in a rendered answer comes from the record', () => {
  for (const r of loadCatalogue()) {
    const values = JSON.stringify(r).replace(/(\d),(\d)/g, '$1$2');
    for (const n of render(r).answer.replace(/\b5G\b/g, '').replace(/(\d),(\d)/g, '$1$2')  // "5G" is the fiveG label, not a value
      .match(/\d+(\.\d+)?/g) ?? []) {
      assert.ok(values.includes(n), `${r.id}: ${n} is not in the record`);
    }
  }
});

test('F1 a plan question gets the plan, with citations', () => {
  const r = ask('How much data per day does the ₹299 prepaid plan give?');
  assert.equal(r.status, 'ok');
  assert.equal(r.sourceId, 'PLAN-PRE-299');
  assert.ok(r.citations.some((c) => c.field === 'data.perDayGB'));
  assert.match(r.answer, /1\.5 GB\/day/);
});

test('F2 a place maps to the right roaming pack and length of stay', () => {
  assert.equal(ask('Which roaming pack covers Dubai for a week?').sourceId, 'ROAM-UAE-7');
  assert.equal(ask('Dubai for a week').sourceId, 'ROAM-UAE-7'); // exact match outside the vector top 8
});

// Fail closed: anything unsafe is never shown; it waits for a supervisor (status 'queued') with its reasons.
const notShown = (r) => { assert.equal(r.status, 'queued'); assert.equal(r.answer, QUEUED_ANSWER); assert.deepEqual(r.citations, []); };

test('F3 a promotion outside its dates is not answered', () => {
  const r = ask('Can the customer still get the Diwali double-data offer?');
  notShown(r);
  assert.match(r.reasons.join(' '), /not valid on 2026-12-07/);
});

test('F4 a plan that does not exist is not answered from the nearest record', () => {
  notShown(ask('What is the data on the Vyom Gold plan?'));
  notShown(ask('How much data per day on Unlimited 5G Max?'));
});

test('F5 out-of-scope questions go to a person', () => {
  notShown(ask('Is Vyom cheaper than Jio?'));
  notShown(ask('Which plan is best for gaming?'));
});

test('F6 the measured threshold passes the validation set: 0 wrong shown, ≥ 80% answered', () => {
  const r = validate({ threshold: THRESHOLD });
  assert.equal(r.wrongShown, 0, r.rows.filter((x) => x.verdict !== 'right' && x.verdict !== 'missed').map((x) => x.id).join(' '));
  assert.ok(r.answered >= 0.8);
});

test('F7 the threshold in code is the one recorded in docs/threshold.md', () => {
  const doc = readFileSync(new URL('../docs/threshold.md', import.meta.url), 'utf8');
  assert.match(doc, new RegExp(`Chosen threshold: \\*\\*${THRESHOLD}\\*\\*`));
});
