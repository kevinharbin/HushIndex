# HushIndex

Suppressor scores calculated from AHAAH (Auditory Hazard Assessment Algorithm for Humans) results at the shooter's ear and at the muzzle. The page has a sortable table and a graph that share the same filters.

Each test gets two scores from 0 to 100, one for the ear and one for the muzzle. Higher means less modeled hearing hazard. Scores compare tests; they do not mean a setup is safe without hearing protection.

## Add a test

Add one line per test to [`data/tests.csv`](data/tests.csv) and open a pull request, or fork the repo and keep your own list.

| Column | What goes in it |
|---|---|
| `suppressor` | Make and model |
| `ammo` | Caliber, spelled the same way as existing rows. Add `SUB` for subsonic loads, e.g. `.300 BLK SUB` |
| `load` | Exact load, e.g. `LC M193 55gr`. Leave blank if unknown. The table shows it under the ammo |
| `host` | The gun it was tested on, spelled the same way as existing rows |
| `test_date` | Date of the audio test, `YYYY-MM-DD` |
| `tester` | Name of the tester |
| `test_url` | Link to the test |
| `ear_unwarned`, `ear_warned` | Average AHAAH results at the ear |
| `muzzle_unwarned`, `muzzle_warned` | Average AHAAH results at the muzzle |

Run the audio through AHAAH and average the shots for each position yourself; the file takes the finished numbers. If a position has no AHAAH results yet, leave both of its values blank; the test is listed without that score. If only one position has results, the graph uses that score for both and marks the test with an asterisk. Put a value in double quotes if it contains a comma. Other conditions belong in the linked test.

Don't add scores. They are always calculated. Every pull request is checked for mistakes automatically.

## Silencer Summit data

The Silencer Summit rows come from the 2024, 2025 and 2026 SILENCER SUMMIT, published by Thunder Beast Arms (TBAC) on its [consolidated results page](https://thunderbeastarms.com/sound/consolidated/). TBAC allows anyone to use the numbers and recordings if they are credited this way. Bare muzzle tests are included for comparison.

TBAC doesn't publish AHAAH results. HushIndex calculates them from TBAC's recordings, and [methodology.html](https://kevinharbin.github.io/HushIndex/methodology.html) explains how. So far that covers every bare muzzle test, plus three suppressors for each ammo and host: the quietest, the middle one and the loudest by TBAC's sound level at the shooter's ear. The other rows have no scores yet.

`ammo`, `load` and `host` come from TBAC's `CART` code and the host list on its [2024](https://thunderbeastarms.com/sound/summit2024/#HOSTS), [2025](https://thunderbeastarms.com/sound/summit2025/#HOSTS) and [2026](https://thunderbeastarms.com/sound/summit2026/#HOSTS) pages. Every code used here has the same gun and load in each year that lists it:

| TBAC code | `ammo` | `host` | `load` | Tests from |
|---|---|---|---|---|
| `.22LR-PS` | .22 LR | Sig P322 pistol | CCI Standard Velocity | 2025, 2026 |
| `5.56-16AR` | 5.56 NATO | Daniel Defense 16 in AR-15 | LC M193 55gr | 2024, 2025, 2026 |
| `.300BO-16AR-SUB` | .300 BLK SUB | Daniel Defense 16 in .300 BLK AR | Ammo Inc Stelth 220gr subsonic | 2024 |
| `.300BO-16BA` | .300 BLK SUB | 16 in .300 BLK bolt action | Ammo Inc Stelth 220gr subsonic | 2025, 2026 |
| `.300WM-BA` | .300 Win Mag | Savage 110 26 in bolt action | Federal 150gr Soft Point | 2025, 2026 |
| `.308-20BA` | .308 Win | AI-AX 20 in bolt action | M118LR | 2024, 2025, 2026 |
| `9mm-PS` | 9mm | Canik METE SFX pistol | Ammo Inc Stelth 165gr | 2024, 2025, 2026 |

Three 2024 Allen Engineering tests (AEM5 30K, AEM5-30 and M24) have the host "Allen Engineering 20 in bolt action". TBAC lists no length or weight for them, which its host notes say means they were shot on Allen Engineering's own gun of the same type and barrel length.

Names follow TBAC's spelling, except where the same maker or model was spelled more than one way and has been corrected here.

## Change the equation

The equation is defined once, in [`formula.js`](formula.js). Edit it, commit, and every score is recalculated the next time the page loads. The current one, as a spreadsheet formula with `B2` = warned:

```excel
=MAX(0, MIN(100, 10 * LN(500/B2) - 10))
```

This counts how many shots fit within 500 AHU, the AHAAH limit for occasional exposure, and puts that count on a log scale. About 3 shots scores 0 and about 60,000 scores 100. Unwarned results are recorded but don't affect the score.

It is meant to give results similar to the PEW Science Suppression Rating, whose exact calculation isn't public. It uses what PEW Science does publish: [warned AHAAH results and the 500 limit for occasional exposure](https://pewscience.com/silencer-sound-standard-hearing-effects), and [the rating scale](https://pewscience.com/silencer-sound-standard-suppression-rating), a straight line against the logarithm of the shot count. For 36 pairs of tests of the same, or nearly the same, suppressor, the scores differ from PEW Science's by 4 points on average. HushIndex is not affiliated with PEW Science.

If you change the equation, update the spreadsheet version here and in the comment in `formula.js`.

## Run it locally

Check the data and print the scores (needs Node.js, nothing to install):

```bash
npm run check
```

View the page at http://localhost:8000:

```bash
python3 -m http.server
```

## Publish

In the repository's Settings, open Pages, choose "Deploy from a branch", then `main` and `/ (root)`. There is no build step.
