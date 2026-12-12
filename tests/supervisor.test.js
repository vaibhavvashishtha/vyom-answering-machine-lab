// final branch: chunking, the runtime verifier and the supervisor queue (Session 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitText, chunkPlan, allChunks, toRecords } from '../backend/services/chunkService/chunkService.js';
import { verify } from '../backend/services/verifyService/verifyService.js';
import { loadCatalogue, render } from '../backend/services/catalogueService/catalogueService.js';
import { loadRecords } from '../backend/services/utilityService/utilityService.js';
import { getAnswer, queue, answerFor, QUEUED_ANSWER } from '../backend/services/queryService/queryService.js';
import { makeServer } from '../backend/server.js';

const DATE = '2026-12-07';
const plan = (id) => loadCatalogue().find((r) => r.id === id);

test('K1 long text splits into sentences, and an over-long sentence into overlapping windows', () => {
  assert.deepEqual(splitText('One fact. Two facts here.'), ['One fact.', 'Two facts here.']);
  const long = Array.from({ length: 50 }, (_, i) => `w${i}`).join(' ');
  const parts = splitText(long, 30, 5);
  assert.equal(parts.length, 2);
  assert.ok(parts[1].startsWith('w25'), 'the second window repeats the last 5 words of the first');
});

test('K2 every chunk leads back to a real record, and every record has at least one chunk', () => {
  const ids = new Set([...loadRecords(), ...loadCatalogue()].map((r) => r.id));
  const chunks = allChunks();
  assert.ok(chunks.every((c) => ids.has(c.recordId)));
  assert.equal(new Set(chunks.map((c) => c.recordId)).size, ids.size);
  assert.ok(chunkPlan(plan('PLAN-POST-599')).some((c) => c.part === 'data'));
});

test('K3 chunk hits collapse to one hit per record, scored by its best chunk', () => {
  const hits = toRecords([{ id: 'PLAN-POST-599#price', score: 0.2 }, { id: 'PLAN-POST-599#data', score: 0.7 }, { id: 'ANS-001#1', score: 0.5 }]);
  assert.deepEqual(hits.map((h) => [h.id, h.score, h.chunkId]), [['PLAN-POST-599', 0.7, 'PLAN-POST-599#data'], ['ANS-001', 0.5, 'ANS-001#1']]);
});

test('R1 the verifier passes a draft rendered from its record', () => {
  const r = plan('PLAN-POST-599');
  assert.deepEqual(verify(render(r), r), []);
});

test('R2 the verifier rejects a number no cited field holds, a stale version and a field the record lacks', () => {
  const r = plan('PLAN-POST-599');
  const good = render(r);
  assert.match(verify({ ...good, answer: good.answer.replace('599', '549') }, r).join(' '), /states 549/);
  assert.match(verify({ ...good, citations: good.citations.map((c) => ({ ...c, version: 99 })) }, r).join(' '), /v99/);
  assert.match(verify({ ...good, citations: [{ recordId: r.id, field: 'netflix', version: r.version }] }, r).join(' '), /doesn't have/);
  assert.match(verify({ ...good, citations: [] }, r).join(' '), /cites nothing/);
});

test('R3 an FAQ answer must be the record\'s own text', () => {
  const r = loadRecords()[0];
  assert.deepEqual(verify(answerFor(r.id), r, { isFaq: true }), []);
  assert.match(verify({ ...answerFor(r.id), answer: 'Something else.' }, r, { isFaq: true }).join(' '), /own text/);
});

test('S1 an unsafe question is queued with its reasons; the customer never sees the draft', () => {
  queue.clear();
  const r = getAnswer('Can the customer still get the Diwali double-data offer?', { date: DATE });
  assert.equal(r.status, 'queued');
  assert.equal(r.answer, QUEUED_ANSWER);
  assert.deepEqual(r.citations, []);
  const item = queue.get(r.queueId);
  assert.equal(item.status, 'waiting');
  assert.match(item.reasons.join(' '), /not valid on 2026-12-07/);
  assert.ok(item.draft?.sourceId, 'the supervisor sees the draft and its source');
});

test('S2 a supervisor approves by name against a real record, and the answer is rendered from that record', () => {
  queue.clear();
  const { queueId } = getAnswer('Is Vyom cheaper than Jio?', { date: DATE });
  const done = queue.approve(queueId, { reviewer: 'Meera', checkedRecordId: 'plan-post-599' });
  assert.equal(done.status, 'approved');
  assert.equal(done.checkedRecordId, 'PLAN-POST-599');
  assert.equal(done.approved.citations[0].recordId, 'PLAN-POST-599');
});

async function withServer(fn) {
  const server = makeServer().listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  try { await fn(base); } finally { server.close(); }
}

test('S3 queue API: 400 without a name or with a made-up record, 404 unknown item, 409 approving twice', async () => {
  queue.clear();
  await withServer(async (base) => {
    const asked = await (await fetch(`${base}/api/answer?q=${encodeURIComponent('Which plan is best for gaming?')}`)).json();
    assert.equal(asked.status, 'queued');
    const listed = await (await fetch(`${base}/api/queue?status=waiting`)).json();
    assert.deepEqual(listed.items.map((i) => i.id), [asked.queueId]);

    const post = (id, body) => fetch(`${base}/api/queue/${id}/approve`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await post(asked.queueId, { checkedRecordId: 'PLAN-POST-599' })).status, 400);
    assert.equal((await post(asked.queueId, { reviewer: 'Meera', checkedRecordId: 'PLAN-GOLD' })).status, 400);
    assert.equal((await post('Q-9999', { reviewer: 'Meera', checkedRecordId: 'PLAN-POST-599' })).status, 404);
    assert.equal((await post(asked.queueId, { reviewer: 'Meera', checkedRecordId: 'PLAN-POST-599' })).status, 200);
    assert.equal((await post(asked.queueId, { reviewer: 'Meera', checkedRecordId: 'PLAN-POST-599' })).status, 409);
  });
});

test('S4 a grounded answer carries the chunk it matched and citations with id, field, version and name', () => {
  const r = getAnswer("What's the monthly data on postpaid 599?", { date: DATE, enqueue: false });
  assert.equal(r.status, 'ok');
  assert.equal(r.sourceId, 'PLAN-POST-599');
  assert.match(r.chunkId, /^PLAN-POST-599#/);
  for (const c of r.citations) assert.ok(c.recordId && c.field && c.version && c.name);
});
