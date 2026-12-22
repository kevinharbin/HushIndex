# HushIndex

Suppressor scores calculated from AHAAH (Auditory Hazard Assessment Algorithm for Humans) results at the shooter's ear and at the muzzle. The page has a sortable table and a graph that share the same filters.

Each test gets two scores from 0 to 100, one for the ear and one for the muzzle. Higher means less modeled hearing hazard. Scores compare tests; they do not mean a setup is safe without hearing protection.

## Add a test

Add one line per test to [`data/tests.csv`](data/tests.csv) and open a pull request, or fork the repo and keep your own list.

| Column | What goes in it |
|---|---|
| `suppressor` | Make and model |
| `ammo` | Caliber, spelled the same way as existing rows. Add `SUB` for subsonic loads, e.g. `.300 BLK SUB` |
| `host` | The gun it was tested on, spelled the same way as existing rows |
| `test_date` | Date of the audio test, `YYYY-MM-DD` |
| `tester` | Name of the tester |
| `test_url` | Link to the test |
| `ear_unwarned`, `ear_warned` | Average AHAAH results at the ear |
| `muzzle_unwarned`, `muzzle_warned` | Average AHAAH results at the muzzle |

Run the audio through AHAAH and average the shots for each position yourself; the file takes the finished numbers. If a position has no AHAAH results yet, leave both of its values blank; the test is listed without that score. If only one position has results, the graph uses that score for both and marks the test with an asterisk. Put a value in double quotes if it contains a comma. Bullet weight, load and other conditions belong in the linked test.

Don't add scores. They are always calculated. Every pull request is checked for mistakes automatically.

## Silencer Summit data

The Silencer Summit rows come from the 2024, 2025 and 2026 SILENCER SUMMIT, published by Thunder Beast Arms (TBAC) on its [consolidated results page](https://thunderbeastarms.com/sound/consolidated/). TBAC allows anyone to use the numbers and recordings if they are credited this way. Bare muzzle tests are included for comparison.

TBAC doesn't publish AHAAH results, so these rows have no scores yet. It does publish recordings of every shot, linked from each year's page, which could be run through AHAAH.

`ammo` and `host` come from TBAC's `CART` code and the host list on its yearly pages:

| TBAC code | `ammo` | `host` | Load |
|---|---|---|---|
| `.22LR-PS` | .22 LR | Sig P322 pistol | CCI Standard Velocity |
| `5.56-16AR` | 5.56 NATO | Daniel Defense 16 in AR-15 | LC M193 55gr |
| `.300BO-16AR-SUB` | .300 BLK SUB | Daniel Defense 16 in AR | Ammo Inc Stelth 220gr subsonic |
| `.300BO-16BA` | .300 BLK SUB | 16 in bolt action | Ammo Inc Stelth 220gr subsonic |
| `.300WM-BA` | .300 Win Mag | Savage 110 26 in bolt action | Federal 150gr Soft Point |
| `.308-20BA` | .308 Win | AI-AX 20 in | M118LR |
| `9mm-PS` | 9mm | Canik METE SFX pistol | Ammo Inc Stelth 165gr |

## Change the equation

The equation is defined once, in [`formula.js`](formula.js). Edit it, commit, and every score is recalculated the next time the page loads. The current one, as a spreadsheet formula with `A2` = unwarned and `B2` = warned:

```excel
=MAX(0, MIN(100, 25 * LOG10(IF(A2>=200, 200/A2, 1 + (200 - A2)/B2))))
```

This takes one unwarned shot followed by warned shots, counts how many fit within 200 units, and puts that count on a log scale. An unwarned result of 200 or more always scores 0.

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

Names follow TBAC's spelling, except where the same maker or model was spelled more than one way and has been corrected here.
