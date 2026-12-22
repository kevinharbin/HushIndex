// Checks data/tests.csv and prints the recalculated scores. Run: npm run check
import { readFileSync } from 'node:fs';
import { loadTests } from '../data.js';

const file = process.argv[2] ?? new URL('../data/tests.csv', import.meta.url);
try {
  const { rows, errors } = loadTests(readFileSync(file, 'utf8'));
  const show = s => (s === null ? null : Number(s.toFixed(1)));
  console.table(rows.map(r => ({
    suppressor: r.suppressor, caliber: r.caliber, date: r.test_date,
    ear: show(r.ear_score), muzzle: show(r.muzzle_score),
  })));
  for (const e of errors) console.error(e);
  console.log(`${rows.length} valid, ${errors.length} with errors`);
  if (errors.length) process.exitCode = 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
