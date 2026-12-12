// HTTP layer only: routes, status codes, static UI. No matching logic lives here.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getAnswer } from './services/queryService/queryService.js';

const UI_FILE = fileURLToPath(new URL('../ui/index.html', import.meta.url));

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

export function makeServer() {
  return createServer((req, res) => {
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
      return sendJson(res, 404, { error: 'Not found.' });
    } catch (err) {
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
