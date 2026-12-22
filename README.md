# HushIndex

Suppressor scores calculated from AHAAH (Auditory Hazard Assessment Algorithm for Humans) results at the shooter's ear and at the muzzle. The page has a sortable table and a graph that share the same filters.

Each test gets two scores from 0 to 100, one for the ear and one for the muzzle. Higher means less modeled hearing hazard. Scores compare tests; they do not mean a setup is safe without hearing protection.

## Add a test

Add one line per test to [`data/tests.csv`](data/tests.csv) and open a pull request, or fork the repo and keep your own list.

| Column | What goes in it |
|---|---|
| `suppressor` | Make and model |
| `caliber` | Ammo caliber, spelled the same way as existing rows |
| `test_date` | Date of the audio test, `YYYY-MM-DD` |
| `tester` | Name of the tester |
| `test_url` | Link to the test |
| `ear_unwarned`, `ear_warned` | Average AHAAH results at the ear |
| `muzzle_unwarned`, `muzzle_warned` | Average AHAAH results at the muzzle |

Run the audio through AHAAH and average the shots for each position yourself; the file takes the finished numbers. If a position wasn't tested, leave both of its values blank. Put a value in double quotes if it contains a comma. Host, ammo load and other conditions belong in the linked test.

Don't add scores. They are always calculated. Every pull request is checked for mistakes automatically.

Rows starting with `EXAMPLE` are made up. Delete them once there is real data.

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
