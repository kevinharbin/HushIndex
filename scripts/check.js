// Checks data/tests.csv and prints the recalculated scores. Run: npm run check
import { readFileSync } from 'node:fs';
import { loadTests, sourceOf } from '../data.js';

const file = process.argv[2] ?? new URL('../data/tests.csv', import.meta.url);
try {
  const notes = [];   // things for the site's owner to do, which don't fail the check
  const { rows, errors } = loadTests(readFileSync(file, 'utf8'));
  for (const tester of new Set(rows.map(r => r.tester))) {
    if (!sourceOf(tester)) notes.push(`New tester "${tester}". Before merging, add it as a source (see "Sources" in the README)`);
  }
  const show = s => (s === null ? null : Number(s.toFixed(1)));
  const scored = rows.filter(r => r.ear_score !== null || r.muzzle_score !== null);
  if (scored.length) console.table(scored.map(r => ({
    suppressor: r.suppressor, ammo: r.ammo, date: r.test_date,
    ear: show(r.ear_score), muzzle: show(r.muzzle_score),
  })));
  for (const n of notes) console.log(process.env.GITHUB_ACTIONS ? `::warning::${n}` : n);
  for (const e of errors) console.error(process.env.GITHUB_ACTIONS ? `::error::${e}` : e);
  console.log(`${rows.length} valid (${scored.length} with scores), ${errors.length} with errors`);
  if (errors.length) process.exitCode = 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
