# ShushIndex

Suppressor scores calculated from [AHAAH](https://arl.devcom.army.mil/resources/ahaah/) (Auditory Hazard Assessment Algorithm for Humans) results at the shooter's ear and at the muzzle. The page has a sortable table and a graph that share the same filters.

Each test gets two scores from 0 to 100, one for the ear and one for the muzzle. Higher means less modeled hearing hazard. Scores compare tests; they do not mean a setup is safe without hearing protection. Read [how to use ShushIndex](https://kevinharbin.github.io/ShushIndex/how-to-use.html) for what affects a result and why to use caution when extrapolating from it.

## Add a test

First post your data publicly, so anyone can check it: [how you can help](https://kevinharbin.github.io/ShushIndex/help.html) lists what to include. Then add one line per test to [`data/tests.csv`](data/tests.csv) and open a pull request, or fork the repo and keep your own list.

| Column | What goes in it |
|---|---|
| `suppressor` | Make and model, as the maker writes it, or `Bare muzzle`. Nicknames that search should also find, like YHM, go in `search.js` |
| `ammo` | Caliber, spelled the same way as existing rows. Add `SUB` for subsonic loads, e.g. `.300 BLK SUB`. New ammo shows as "Other" on the graph until it is added to `AMMO` in `app.js` |
| `load` | Exact load, e.g. `LC M193 55gr`. Leave blank if unknown. The table shows it under the ammo |
| `host` | The gun it was tested on, spelled the same way as existing rows, with barrel length in inches, e.g. `AI-AX 20" bolt action` |
| `test_date` | Date of the audio test, `YYYY-MM-DD` |
| `tester` | Name of the tester, spelled the same way as existing rows. For a new tester, say in the pull request how to credit you and how you got the AHAAH results |
| `test_url` | Public link to the test and its data |
| `ear_unwarned`, `ear_warned` | Average AHAAH results at the ear |
| `muzzle_unwarned`, `muzzle_warned` | Average AHAAH results at the muzzle |

Run the audio through AHAAH and average the shots for each position yourself; the file takes the finished numbers. If a position has no AHAAH results yet, leave both of its values blank; the test is listed without that score. If only one position has results, the graph uses that score for both and marks the test with an asterisk. Put a value in double quotes if it contains a comma or an inch mark, and write the inch mark twice: `"AI-AX 20"" bolt action"`. Spreadsheet programs do this for you. Other conditions belong in the linked test.

Don't add scores. They are always calculated. Every pull request is checked for mistakes automatically. A new tester's name shows a reminder to add it as a source, but doesn't fail the check.

## Sources

Tests can come from any source. The scores are calculated the same way for all of them, but each source gets its AHAAH results its own way. [methodology.html](https://kevinharbin.github.io/ShushIndex/methodology.html) covers what is shared and links to the method for each source.

| Source | AHAAH results from | Method |
|---|---|---|
| Silencer Summit | ShushIndex, from TBAC's recordings | [methodology-silencer-summit.html](https://kevinharbin.github.io/ShushIndex/methodology-silencer-summit.html) |
| OpenPew | OpenPew | [OpenPew's post](https://x.com/op_industries_/status/2040845190714249523) |

Adding a source is the site owner's job, before merging the first tests from a new tester:

1. Check that its terms allow the data to be used, and what credit it asks for.
2. Add its tests to `data/tests.csv`, with its name in `tester`, and add that name to `SOURCES` in `data.js`. The page shows a note when the tests in view come from more than one source.
3. Add it to the table above and the one in `methodology.html`, linked to the tester's own description of its method. If ShushIndex calculates the AHAAH results, write a `methodology-<source>.html` page instead, using the Silencer Summit one as a model.
4. Add its credit to the "Data sources" list at the bottom of `index.html`, `methodology.html` and `how-to-use.html`.

### Silencer Summit

The Silencer Summit rows come from the [2024 SILENCER SUMMIT](https://thunderbeastarms.com/sound/summit2024/), [2025 SILENCER SUMMIT](https://thunderbeastarms.com/sound/summit2025/) and [2026 SILENCER SUMMIT](https://thunderbeastarms.com/sound/summit2026/), by Thunder Beast Arms Corporation (TBAC), using its [consolidated list](https://thunderbeastarms.com/sound/consolidated/). The `tester` column names the year each test came from. Bare muzzle tests are included for comparison.

TBAC lets anyone use its raw data (the numbers, the CSV file and the waveform files) if it is footnoted to the Silencer Summit it came from. Keep that credit if you reuse this data. TBAC's pages, text and graphs are copyrighted and may not be reproduced without its written permission, so don't add them here; link to them instead. ShushIndex is not affiliated with TBAC.

TBAC doesn't publish AHAAH results. ShushIndex calculates them from TBAC's recordings, and [methodology-silencer-summit.html](https://kevinharbin.github.io/ShushIndex/methodology-silencer-summit.html) explains how.

`ammo`, `load` and `host` come from TBAC's `CART` code and the host list on its [2024](https://thunderbeastarms.com/sound/summit2024/#HOSTS), [2025](https://thunderbeastarms.com/sound/summit2025/#HOSTS) and [2026](https://thunderbeastarms.com/sound/summit2026/#HOSTS) pages. Every code used here has the same gun and load in each year that lists it:

| TBAC code | `ammo` | `host` | `load` | Tests from |
|---|---|---|---|---|
| `.22LR-PS` | .22 LR | Sig P322 pistol | CCI Standard Velocity | 2025, 2026 |
| `5.56-16AR` | 5.56 NATO | Daniel Defense 16" AR-15 | LC M193 55gr | 2024, 2025, 2026 |
| `.300BO-16AR-SUB` | .300 BLK SUB | Daniel Defense 16" .300 BLK AR | Ammo Inc Stelth 220gr subsonic | 2024 |
| `.300BO-16BA` | .300 BLK SUB | 16" .300 BLK bolt action | Ammo Inc Stelth 220gr subsonic | 2025, 2026 |
| `.300WM-BA` | .300 Win Mag | Savage 110 26" bolt action | Federal 150gr Soft Point | 2025, 2026 |
| `.308-20BA` | .308 Win | AI-AX 20" bolt action | M118LR | 2024, 2025, 2026 |
| `9mm-PS` | 9mm SUB | Canik METE SFX pistol | Ammo Inc Stelth 165gr | 2024, 2025, 2026 |

Three 2024 Allen Engineering tests (AEM5 30K, AEM5-30 and M24) have the host `Allen Engineering 20" bolt action`. TBAC lists no length or weight for them, which its host notes say means they were shot on Allen Engineering's own gun of the same type and barrel length.

Names follow the maker's own spelling where it could be confirmed, and TBAC's otherwise. Where TBAC used one name for two versions of a suppressor, its listed weight and the maker's specs show which one it was: the 2025 FPM Dirty Dachshund tests are the stainless one (`SS`), and the 2026 W.T.F. Jackalope on 5.56 NATO is the titanium .224.

## Decisions

**Data**

- Each test is its own row. Repeat tests of the same suppressor are never merged or averaged.
- Silencer Summit rows come only from TBAC's consolidated list.
- Subsonic loads count as a separate ammo (`SUB`), and different guns count as separate hosts.
- "OSS" is kept for tests listed under that name. The company is now Huxwrx.

**AHAAH results**

- The result for a position is the average of its shots, not the worst shot.
- Silencer Summit: each clip ends about 25 ms after the shot, before most of the wall echoes.
- Silencer Summit: the muzzle result is the average of the left and right muzzle microphones.

**Scores**

- Scores use the warned result and the 500 limit.
- Scores are calculated when the page loads and never stored in the data.
- There is no correction for host or ammo. A score describes the combination tested, so use caution when extrapolating to other guns, ammo or places. The 9mm tests in particular use a subsonic load, so a more common 9mm load would probably score lower.

The reasons and the checks behind these are in [methodology.html](https://kevinharbin.github.io/ShushIndex/methodology.html) and the method page for each source.

## Change the equation

The equation is defined once, in [`formula.js`](formula.js). Edit it, commit, and every score is recalculated the next time the page loads. The current one, as a spreadsheet formula with `B2` = warned:

```excel
=MAX(0, MIN(100, 10 * LN(500/B2) - 10))
```

How it works:

- **Shot count.** 500 divided by the warned result. 500 AHU in 24 hours is the AHAAH limit for occasional exposure, meaning no more than once a week.
- **Scale.** Logarithmic. Halving the AHU adds about 7 points, wherever the test sits on the scale. About 3 shots scores 0 and about 60,000 scores 100.
- **Unwarned results** are recorded and shown but don't affect the score.
- **Same equation everywhere.** Ear and muzzle, and every caliber, are scored the same way.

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
