// THE HUSHINDEX EQUATION. This is the only place it is defined.
// Edit score() and every result on the page is recalculated on the next load;
// no scores are stored in the data file.
//
// Called once per position (ear, then muzzle) with that position's average
// AHAAH results. Must return a number from 0 to 100, higher = less hazard.
//
// Spreadsheet version (A2 = unwarned, B2 = warned):
// =MAX(0, MIN(100, 25 * LOG10(IF(A2>=200, 200/A2, 1 + (200 - A2)/B2))))

export function score(unwarned, warned) {
  const LIMIT = 200;
  const SCALE = 25;
  const shots = unwarned >= LIMIT
    ? LIMIT / unwarned
    : 1 + (LIMIT - unwarned) / warned;
  return Math.max(0, Math.min(100, SCALE * Math.log10(shots)));
}
