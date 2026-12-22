# HushIndex

Suppressor scores calculated from AHAAH (Auditory Hazard Assessment Algorithm for Humans) results at the shooter's ear and at the muzzle. The page has a sortable table and a graph that share the same filters.

Each test gets two scores from 0 to 100, one for the ear and one for the muzzle. Higher means less modeled hearing hazard. Scores compare tests; they do not mean a setup is safe without hearing protection.

## Add a test

Add one line per test to [`data/tests.csv`](data/tests.csv) and open a pull request, or fork the repo and keep your own list.

| Column | What goes in it |
|---|---|
| `suppressor` | Make and model |
| `ammo` | Caliber, spelled the same way as existing rows. Add `SUB` for subsonic loads, e.g. `.300 BLK SUB` |
| `load` | Exact load, e.g. `LC M193 55gr`. Leave blank if unknown |
| `host` | The gun it was tested on, spelled the same way as existing rows |
| `test_date` | Date of the audio test, `YYYY-MM-DD` |
| `tester` | Name of the tester |
| `test_url` | Link to the test |
| `ear_unwarned`, `ear_warned` | Average AHAAH results at the ear |
| `muzzle_unwarned`, `muzzle_warned` | Average AHAAH results at the muzzle |

Run the audio through AHAAH and average the shots for each position yourself; the file takes the finished numbers. If a position has no AHAAH results yet, leave both of its values blank; the test is listed without that score. If only one position has results, the graph uses that score for both and marks the test with an asterisk. Put a value in double quotes if it contains a comma. Other conditions belong in the linked test.

Don't add scores. They are always calculated. Every pull request is checked for mistakes automatically.

## Silencer Summit data

The Silencer Summit rows come from the 2024, 2025 and 2026 SILENCER SUMMIT, published by Thunder Beast Arms (TBAC) on its [consolidated results page](https://thunderbeastarms.com/sound/consolidated/) and yearly pages. TBAC allows anyone to use the numbers and recordings if they are credited this way. Bare muzzle tests are included for comparison.

TBAC doesn't publish AHAAH results, so these rows have no scores yet. It does publish recordings of every shot, linked from each year's page, which could be run through AHAAH.

`ammo`, `load` and `host` come from TBAC's `CART` code and the host list on its [2024](https://thunderbeastarms.com/sound/summit2024/#HOSTS), [2025](https://thunderbeastarms.com/sound/summit2025/#HOSTS) and [2026](https://thunderbeastarms.com/sound/summit2026/#HOSTS) pages. Every code used here has the same gun and load in each year that lists it:

| TBAC code | `ammo` | `host` | `load` | Tests from |
|---|---|---|---|---|
| `.22LR-PS` | .22 LR | Sig P322 pistol | CCI Standard Velocity | 2024, 2025, 2026 |
| `5.56-16AR` | 5.56 NATO | Daniel Defense 16 in AR-15 | LC M193 55gr | 2024, 2025, 2026 |
| `.300BO-16AR-SUB` | .300 BLK SUB | Daniel Defense 16 in .300 BLK AR | Ammo Inc Stelth 220gr subsonic | 2024 |
| `.300BO-16BA` | .300 BLK SUB | 16 in .300 BLK bolt action | Ammo Inc Stelth 220gr subsonic | 2025, 2026 |
| `.300WM-BA` | .300 Win Mag | Savage 110 26 in bolt action | Federal 150gr Soft Point | 2025, 2026 |
| `.308-20BA` | .308 Win | AI-AX 20 in bolt action | M118LR | 2024, 2025, 2026 |
| `9mm-PS` | 9mm | Canik METE SFX pistol | Ammo Inc Stelth 165gr | 2024, 2025, 2026 |

These hosts were used for only a few tests, which appear on the yearly pages but not on the consolidated page. Details come from the host lists and the notes on each test's graph page. Loads that neither one gives are left blank:

| TBAC code | `ammo` | `host` | `load` | Tests from |
|---|---|---|---|---|
| `.22LR-BA` | .22 LR | Volquartsen Summit 16.5 in bolt action | CCI Standard Velocity | 2024 |
| `.22LR-Integral-SA` | .22 LR | Innovative Arms integrally suppressed .22 rifle | CCI Standard Velocity | 2024 |
| `5.56-11.5AR` | 5.56 NATO | Allen Engineering 11.5 in AR | LC M193 55gr | 2024 |
| `5.56-12.5AR` | 5.56 NATO | Allen Engineering 12.5 in AR | LC M193 55gr | 2024 |
| `5.56-AE12.5AR` | 5.56 NATO | Allen Engineering 12.5 in AR | LC M193 55gr | 2025 |
| `5.56-14.5AR` | 5.56 NATO | Allen Engineering 14.5 in AR | LC M193 55gr | 2024 |
| `5.56-AE18AR` | 5.56 NATO | Allen Engineering 18 in AR | not listed | 2025 |
| `5.56-MK12AR` | 5.56 NATO | B&T MK12 | LC M193 55gr | 2024 |
| `13.7-5.56-Infidel` | 5.56 NATO | Infidel 13.7 in | not listed | 2025 |
| `.300BO-RAT-110` | .300 BLK | Sig Rattler | Barnes 110gr | 2024 |
| `.300BO-RAT-220` | .300 BLK SUB | Sig Rattler | 220gr subsonic | 2024 |
| `.300BO-SUBS-Integral` | .300 BLK SUB | B&T APC300 SD integrally suppressed rifle | Ammo Inc Stelth 220gr subsonic | 2024 |
| `.308-24BA` | .308 Win | B&T 24 in bolt action | M118LR | 2024 |
| `.338LM-26BA` | .338 Lapua Mag | MRAD 26 in bolt action | Hornady 285gr ELD | 2024 |
| `.338LM-SAKO` | .338 Lapua Mag | Sako M10 27 in | Sako 250gr | 2025 |
| `.375RUM-BA` | .375 RUM | W.T.F. 26 in .375 RUM bolt action | not listed | 2024 |
| `.500SW-SUB` | .500 S&W SUB | W.T.F. .500 S&W lever action | not listed | 2024 |
| `.50Beowolf-SA` | .50 Beowulf | 18 in .50 Beowulf | not listed | 2024 |
| `.50BW-SUB-10.5AR` | .50 Beowulf SUB | 10.5 in .50 Beowulf AR | not listed | 2025 |
| `5.7-PS` | 5.7x28mm | PSA 5.7 pistol | not listed | 2024 |
| `6.5GREN-20AR` | 6.5 Grendel | W.T.F. 20 in 6.5 Grendel AR | not listed | 2024 |
| `6ARC-16AR` | 6mm ARC | Allen Engineering 16 in 6 ARC AR | not listed | 2024 |
| `6CM-BA` | 6mm Creedmoor | 6mm Creedmoor bolt action | not listed | 2025 |
| `7-08` | 7mm-08 Rem | Ecco Machine integrally suppressed 7-08 rifle | not listed | 2024 |
| `7BC-18BA` | 7mm Backcountry | W.T.F. 18 in 7mm Backcountry bolt action | Federal Peak 155gr, or 175gr for the SS version | 2026 |
| `9mm-19X` | 9mm | Glock 19X | Ammo Inc Stelth 165gr | 2025 |
| `9mm-5AR` | 9mm | 5 in 9mm AR | not listed | 2025 |
| `9mm-EI-PCC` | 9mm | Elite Iron 8.5 in AR9 | Ammo Inc Stelth 165gr | 2025 |
| `10mm-SUB-Stribog` | 10mm SUB | Stribog 10mm | not listed | 2025 |
| `Berretta-32Auto` | .32 Auto | Beretta .32 Auto pistol | not listed | 2025 |
| `APC9-SUB` | 9mm SUB | B&T APC9 | 165gr subsonic | 2024 |
| `MP9-SUB` | 9mm SUB | B&T MP9 | 165gr subsonic | 2024 |

Three 2024 Allen Engineering .308 tests (AEM5-30K, AEM5-30 and M24) have the host "Allen Engineering 20 in bolt action". TBAC lists no length or weight for them, which its host notes say means they were shot on Allen Engineering's own gun of the same type and barrel length.

Names follow TBAC's spelling, except where the same maker or model was spelled more than one way and has been corrected here.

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
