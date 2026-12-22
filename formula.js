// THE HUSHINDEX EQUATION. This is the only place it is defined.
// Edit score() and every result on the page is recalculated on the next load;
// no scores are stored in the data file.
//
// Called once per position (ear, then muzzle) with that position's average
// AHAAH results. Must return a number from 0 to 100, higher = less hazard.
//
// It follows what PEW Science publishes about its Suppression Rating: warned
// AHAAH results, a limit of 500 for occasional exposure, and a scale that is a
// straight line against the logarithm of the number of shots. README.md has more.
//
// Spreadsheet version (B2 = warned):
// =MAX(0, MIN(100, 10 * LN(500/B2) - 10))

export function score(unwarned, warned) {
  const LIMIT = 500;                // most AHU in 24 hours, for occasional exposure
  const shots = LIMIT / warned;     // shots before reaching the limit
  return Math.max(0, Math.min(100, 10 * Math.log(shots) - 10));
}
