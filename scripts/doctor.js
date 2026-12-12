// npm run doctor: is this machine ready for the lab?
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';

let bad = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const fail = (m) => { console.log(`  ✗ ${m}`); bad++; };

const major = Number(process.versions.node.split('.')[0]);
major >= 22 ? ok(`Node ${process.versions.node}`) : fail(`Node ${process.versions.node}: need 22 or newer`);

try {
  const records = JSON.parse(readFileSync(new URL('../data/answers.json', import.meta.url), 'utf8'));
  ok(`data/answers.json: ${records.length} records`);
} catch (e) {
  fail(`data/answers.json unreadable: ${e.message}`);
}

const port = Number(process.env.PORT ?? 4500);
await new Promise((resolve) => {
  const s = createServer();
  s.once('error', () => { fail(`port ${port} is busy (stop the other server, or PORT=4600 npm start)`); resolve(); });
  s.listen(port, () => s.close(() => { ok(`port ${port} is free`); resolve(); }));
});

console.log(bad ? `\n${bad} problem(s) to fix.` : '\nALL GOOD');
process.exit(bad ? 1 : 0);
