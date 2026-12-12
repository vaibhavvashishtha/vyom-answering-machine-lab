// npm run check: doctor, then the tests, then the demo.
import { spawnSync } from 'node:child_process';

const steps = [
  ['doctor', ['scripts/doctor.js']],
  ['tests', ['--test', 'tests/*.test.js']],
  ['demo', ['scripts/demo.js']],
  ['validate', ['scripts/validate.js', '--quiet']],
];
let failed = 0;
for (const [name, args] of steps) {
  console.log(`\n── ${name} ──`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n✗ ${failed} step(s) failed` : '\n✓ CHECK PASSED');
process.exit(failed ? 1 : 0);
