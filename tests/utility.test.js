// utilityService: spec §3. Red on the starter until the TODOs are done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalise, tokens, score, backendConnectToJSON } from '../backend/services/utilityService/utilityService.js';

test('U1 normalise lowercases, turns punctuation into spaces and collapses spaces', () => {
  assert.equal(normalise('  How do I PAY my bill?? '), 'how do i pay my bill');
  assert.equal(normalise('5G—available?'), '5g available');
});

test('U2 tokens drops stop words and a trailing s on words over 3 letters', () => {
  assert.deepEqual(tokens('What plans do you have?'), ['plan']);
  assert.deepEqual(tokens('Extra charges on my bills'), ['extra', 'charge', 'bill']);
  assert.deepEqual(tokens('how do I'), []);
  assert.deepEqual(tokens('SMS'), ['sms']);
});

test('U3 score is 2 per keyword hit plus 1 per question-word hit', () => {
  const record = { keywords: ['upgrade', 'change'], question: 'How do I upgrade my plan?' };
  assert.equal(score(new Set(['upgrade']), record), 3);
  assert.equal(score(new Set(['plan']), record), 1);
  assert.equal(score(new Set(['weather']), record), 0);
});

test('U4 finds the right record for plain questions', () => {
  assert.equal(backendConnectToJSON('How do I pay my bill?').id, 'ANS-005');
  assert.equal(backendConnectToJSON('going abroad, need roaming').id, 'ANS-006');
  assert.equal(backendConnectToJSON('I lost my SIM').id, 'ANS-010');
});

test('U5 a question word breaks a keyword tie the right way', () => {
  // "plan" is a keyword of ANS-001, but "upgrade" + "plan" belong to ANS-003.
  assert.equal(backendConnectToJSON('upgrade my plan').id, 'ANS-003');
  assert.equal(backendConnectToJSON('check my data balance').id, 'ANS-012');
});

test('U6 returns null when nothing matches; never invents a record', () => {
  assert.equal(backendConnectToJSON('what is the weather today'), null);
  assert.equal(backendConnectToJSON('how do I'), null);
  assert.equal(backendConnectToJSON(''), null);
});

test('U7 ties go to the lowest id', () => {
  const records = [
    { id: 'ANS-002', keywords: ['alpha'], question: 'x' },
    { id: 'ANS-001', keywords: ['alpha'], question: 'y' },
  ];
  assert.equal(backendConnectToJSON('alpha', records).id, 'ANS-001');
});
