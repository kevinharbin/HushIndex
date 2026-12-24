// Reads and checks data/tests.csv. Used by the page and by scripts/check.js.
import { score } from './formula.js';

export const COLUMNS = ['suppressor', 'ammo', 'load', 'host', 'test_date', 'tester', 'test_url',
  'ear_unwarned', 'ear_warned', 'muzzle_unwarned', 'muzzle_warned'];

// Every source and the tester names that belong to it. Tests from one source share a method, and the
// page shows a note when the tests in view come from more than one.
const SOURCES = [
  ['Silencer Summit', /^TBAC Silencer Summit \d{4}$/],
  ['OpenPew', /^OpenPew$/],
];
export const sourceOf = tester => SOURCES.find(([, names]) => names.test(tester))?.[0] ?? null;

export function parseCsv(text) {
  const records = [];
  let record = [], field = '', quoted = false, line = 1, start = 1;
  const inchHint = 'Inside double quotes, write an inch mark twice, like "AI-AX 20"" bolt action"';
  const endRecord = () => {
    record.push(field.trim());
    if (record.some(v => v !== '')) records.push({ line: start, values: record });
    record = []; field = '';
  };
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\n') line++;
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else {
        quoted = false;
        if (/^[^\S\n]*[^\s,]/.test(text.slice(i + 1, i + 50))) throw new Error(`Line ${start}: there is text after a closing double quote. ${inchHint}`);
      }
    } else if (c === '"' && field.trim() === '') { quoted = true; field = ''; }   // an inch mark later in a value is just text
    else if (c === ',') { record.push(field.trim()); field = ''; }
    else if (c === '\n') { endRecord(); start = line; }
    else field += c;
  }
  if (quoted) throw new Error(`Line ${start}: a quoted value is never closed. ${inchHint}`);
  endRecord();
  return records;
}

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

function validUrl(s) {
  try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; }
}

// Returns { rows, errors }. Rows with an error are left out of rows.
export function loadTests(text) {
  const [header, ...records] = parseCsv(text);
  if (!header || header.values.join() !== COLUMNS.join()) {
    throw new Error(`The first line must be exactly: ${COLUMNS.join(',')}`);
  }
  const rows = [], errors = [], seen = new Map();
  for (const { line, values } of records) {
    const problems = [];
    if (values.length !== COLUMNS.length) {
      errors.push(`Line ${line}: expected ${COLUMNS.length} values, found ${values.length}`);
      continue;
    }
    const row = Object.fromEntries(COLUMNS.map((c, i) => [c, values[i]]));
    for (const c of ['suppressor', 'ammo', 'host', 'tester']) if (!row[c]) problems.push(`${c} is empty`);
    if (/[“”″]/.test(values.join())) problems.push('use a straight " for inches, not a curly one');
    if (!validDate(row.test_date)) problems.push('test_date must be a real date written YYYY-MM-DD, like 2026-08-14');
    if (!validUrl(row.test_url)) problems.push('test_url must be a full link starting with https://');

    for (const position of ['ear', 'muzzle']) {
      const names = [`${position}_unwarned`, `${position}_warned`];
      const blank = names.filter(n => row[n] === '').length;
      if (blank === 1) problems.push(`${position} needs both unwarned and warned, or neither`);
      for (const n of names) {
        if (row[n] === '') { row[n] = null; continue; }
        const ok = /^\d+(\.\d+)?$/.test(row[n]) && Number(row[n]) > 0;
        if (!ok) problems.push(`${n} must be a plain number above 0`);
        row[n] = Number(row[n]);
      }
      row[`${position}_score`] = row[names[0]] === null || row[names[1]] === null
        ? null : score(row[names[0]], row[names[1]]);
    }

    const key = values.join('\u0000');
    if (seen.has(key)) problems.push(`exact duplicate of line ${seen.get(key)}`);
    seen.set(key, line);

    if (!problems.length) {
      for (const s of [row.ear_score, row.muzzle_score]) {
        if (s !== null && !(s >= 0 && s <= 100)) problems.push(`formula.js returned ${s}, not a number from 0 to 100`);
      }
    }
    if (problems.length) errors.push(`Line ${line}: ${problems.join('; ')}`);
    else rows.push(row);
  }
  return { rows, errors };
}
