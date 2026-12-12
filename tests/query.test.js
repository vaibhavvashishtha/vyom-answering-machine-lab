// queryService: spec §4. Red on the starter until the TODO is done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAnswer, NO_MATCH_ANSWER } from '../backend/services/queryService/queryService.js';

test('Q1 a matching question returns ok with answer, category and source id', () => {
  const r = getAnswer('How do I pay my bill?');
  assert.equal(r.status, 'ok');
  assert.equal(r.category, 'billing');
  assert.equal(r.sourceId, 'ANS-005');
  assert.match(r.answer, /Autopay/);
});

test('Q2 no match returns the fixed no_match answer with null category and source', () => {
  // final branch: the response also carries confidence, citations and reasons.
  const r = getAnswer('what is the weather today');
  assert.deepEqual({ status: r.status, answer: r.answer, category: r.category, sourceId: r.sourceId }, {
    status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null,
  });
  assert.deepEqual(r.citations, []);
});

test('Q3 empty, blank or non-string questions (undefined) are invalid, not a crash', () => {
  assert.equal(getAnswer('').status, 'invalid');
  assert.equal(getAnswer('   ').status, 'invalid');
  assert.equal(getAnswer(undefined).status, 'invalid');
});

test('Q4 questions over 100 characters (after trimming) are invalid; exactly 100 is fine', () => {
  assert.equal(getAnswer('roaming '.repeat(13)).status, 'invalid');
  const hundred = ('roaming ' + 'x'.repeat(100)).slice(0, 100);
  assert.equal(hundred.length, 100);
  assert.notEqual(getAnswer(hundred).status, 'invalid');
  assert.notEqual(getAnswer('  roaming  ' + ' '.repeat(120)).status, 'invalid');
});

test('Q5 answers never exceed 500 characters', () => {
  for (const q of ['prepaid plans', 'postpaid', 'roaming abroad', 'slow internet', 'port my number']) {
    assert.ok(getAnswer(q).answer.length <= 500);
  }
});
