# *Impractical Jokers* (US) — Data Inventory Report (Season 11)

## Batch Status
- **Batch:** Season 11 (whole episodes only).
- **Results file:** `results_s11.json`

## Episodes & Challenges Processed
- **Season 11:** 18 episode(s) processed, 35 challenges logged (113 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S11E1 | Tournament of Losers | 2 |
| S11E2 | Cell Block | 2 |
| S11E3 | Bowling for Dollars | 2 |
| S11E4 | The Planetarium Prowler | 2 |
| S11E5 | Check Yourself | 2 |
| S11E6 | The F Bomber | 2 |
| S11E7 | Personal Be-Wrongings | 2 |
| S11E8 | Shake What Daddy Gave Ya | 2 |
| S11E9 | One for the Books | 2 |
| S11E10 | Bad News Bares | 2 |
| S11E11 | When You Gotta Go | 2 |
| S11E12 | Cross the Line | 2 |
| S11E13 | Bullion Beggar | 2 |
| S11E14 | Hung In There | 2 |
| S11E15 | Thanks for Nothing | 2 |
| S11E16 | Lactose Intolerables | 2 |
| S11E18 | Off The Wheels | 2 |
| S11E19 | Trolling For Friends | 1 |

## `not_stated` Count
- **Season 11:** 48 of 113 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:** None.
- **Pages unavailable / broken redirects:** None.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 18 episode(s) (`order_known: true`).
- **Source disagreements logged in `conflicts`:**
  - S11E19 (Trolling For Friends): air_date: source 1 lists 2025-03-20; source 2 episode table lists 2025-03-29 (infobox lists 2025-03-20).
- **Additional notes:**
  - Episode 17 (Recut Gems, clip show) is excluded per instructions.
  - Fandom wiki episode numbers diverge from Wikipedia/broadcast numbering starting at Personal Be-Wrongings because Fandom counts specials (Let It Roll, Couple's Therapy) and duplicates episode 15 on Hung in There.
  - Where Fandom lists only challenge loser(s), non-losing participating Jokers are recorded as not_stated per extraction rules; safe is used only where Fandom explicitly states no one lost (E9 challenge 1, E16 challenge 1).
- **Validation checks:** Passed all schema checks (18 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
