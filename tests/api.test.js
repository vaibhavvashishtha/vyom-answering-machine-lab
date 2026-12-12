// REST API: spec §5. Red on the starter until the services are done.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../backend/server.js';

let server;
let base;
before(async () => {
  server = makeServer();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('A1 GET /api/health is 200', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
});

test('A2 GET /api/answer?q=... returns 200 with the ok shape', async () => {
  const res = await fetch(`${base}/api/answer?q=${encodeURIComponent('Is 5G in my city?')}`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.sourceId, 'ANS-008');
});

test('A3 no match is still 200, with status no_match', async () => {
  const res = await fetch(`${base}/api/answer?q=weather`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'no_match');
});

test('A4 an invalid question is 400 with an error message', async () => {
  const res = await fetch(`${base}/api/answer?q=`);
  assert.equal(res.status, 400);
  assert.ok((await res.json()).error);
});

test('A5 POST /api/answer is 405; an unknown path is 404', async () => {
  assert.equal((await fetch(`${base}/api/answer?q=bill`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${base}/nope`)).status, 404);
});

test('A6 GET / serves the UI with the 100 and 500 character limits', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /id="query"[^>]*maxlength="100"/);
  assert.match(html, /id="answer"[^>]*maxlength="500"/);
});
