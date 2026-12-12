// HTTP layer only: routes, status codes, static UI. No matching logic lives here.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getAnswer, queue } from './services/queryService/queryService.js';
import { QueueError } from './services/queueService/queueService.js';

const UI_FILE = fileURLToPath(new URL('../ui/index.html', import.meta.url));

async function readJson(req) {
  let raw = '';
  for await (const part of req) { raw += part; if (raw.length > 10_000) throw new QueueError(413, 'Body too large.'); }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw new QueueError(400, 'Body must be JSON.'); }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

export function makeServer() {
  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname === '/' || url.pathname === '/index.html') {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Use GET.' });
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        return res.end(readFileSync(UI_FILE));
      }
      if (url.pathname === '/api/health') {
        return sendJson(res, 200, { ok: true });
      }
      if (url.pathname === '/api/answer') {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Use GET /api/answer?q=...' });
        const result = getAnswer(url.searchParams.get('q') ?? '');
        return sendJson(res, result.status === 'invalid' ? 400 : 200, result);
      }
      // Supervisor queue (Session 7): list what's waiting; approve by name against a real record.
      if (url.pathname === '/api/queue') {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Use GET /api/queue[?status=waiting]' });
        return sendJson(res, 200, { items: queue.list(url.searchParams.get('status') ?? undefined) });
      }
      const approve = url.pathname.match(/^\/api\/queue\/([A-Za-z0-9-]+)\/approve$/);
      if (approve) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST with { reviewer, checkedRecordId }.' });
        return sendJson(res, 200, queue.approve(approve[1], await readJson(req)));
      }
      return sendJson(res, 404, { error: 'Not found.' });
    } catch (err) {
      if (err instanceof QueueError) return sendJson(res, err.statusCode, { error: err.message });
      return sendJson(res, 500, { error: err.message });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4500);
  makeServer().listen(port, () => {
    console.log(`Vyom's Answering Machine on http://localhost:${port}`);
  });
}
