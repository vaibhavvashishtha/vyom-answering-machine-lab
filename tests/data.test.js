// The golden source: every record must be well formed. These pass on the starter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const records = JSON.parse(readFileSync(new URL('../data/answers.json', import.meta.url), 'utf8'));
const CATEGORIES = ['plans', 'billing', 'roaming', 'network', 'account', 'support'];

test('D1 data has at least 10 records', () => {
  assert.ok(records.length >= 10);
});

test('D2 every record has id, category, question, keywords and answer', () => {
  for (const r of records) {
    assert.match(r.id, /^ANS-\d{3}$/, `bad id ${r.id}`);
    assert.ok(CATEGORIES.includes(r.category), `${r.id}: unknown category ${r.category}`);
    assert.ok(r.question.length > 0, `${r.id}: empty question`);
    assert.ok(Array.isArray(r.keywords) && r.keywords.length > 0, `${r.id}: no keywords`);
    assert.ok(r.answer.length > 0 && r.answer.length <= 500, `${r.id}: answer must be 1–500 characters`);
  }
});

test('D3 ids are unique and in ascending order', () => {
  const ids = records.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), ids);
});
