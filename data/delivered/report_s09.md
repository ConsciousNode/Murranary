# *Impractical Jokers* (US) — Data Inventory Report (Season 9)

## Batch Status
- **Batch:** Season 9 (whole episodes only).
- **Results file:** `results_s09.json`

## Episodes & Challenges Processed
- **Season 9:** 26 episode(s) processed, 52 challenges logged (192 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S9E1 | You Dirty Dog | 2 |
| S9E2 | The Bachelor Party | 2 |
| S9E3 | Drive, Drive, Drive | 2 |
| S9E4 | Poetry Slammed | 2 |
| S9E5 | Bleach for America | 2 |
| S9E6 | Smashing Success | 2 |
| S9E7 | Pity in Pink | 2 |
| S9E8 | Space Oddity | 2 |
| S9E9 | OK Zoomer | 2 |
| S9E10 | The Prince and Me | 2 |
| S9E11 | Breaking Wind Beneath My Wings | 2 |
| S9E12 | Prince + Charming | 2 |
| S9E13 | I'm Having The Best Time | 2 |
| S9E14 | Documentary No! | 2 |
| S9E15 | Food, Air, Toilet | 2 |
| S9E16 | A Tasteful Episode | 2 |
| S9E17 | Moist Richard | 2 |
| S9E18 | Eric André | 2 |
| S9E19 | Jillian Bell | 2 |
| S9E20 | Colin Jost | 2 |
| S9E21 | Rob Riggle | 2 |
| S9E22 | Chris Jericho | 2 |
| S9E23 | Adam Pally & Jon Gabrus | 2 |
| S9E24 | David Cross | 2 |
| S9E25 | Method Man | 2 |
| S9E26 | Brooke Shields | 2 |

## `not_stated` Count
- **Season 9:** 72 of 192 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:** None.
- **Pages unavailable / broken redirects:** None.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 26 episode(s) (`order_known: true`).
- **Source disagreements logged in `conflicts`:**
  - S9E5 (Bleach for America): air_date: source 1 infobox lists 2021-03-05 while source 1 text and source 2 list 2021-03-04
  - S9E6 (Smashing Success): air_date: source 1 infobox lists 2021-03-12 while source 1 text and source 2 list 2021-03-11
- **Additional notes:**
  - Fandom wiki episode pages typically list only challenge losers; non-losing participating Jokers are recorded as not_stated unless no-loser outcomes are explicitly stated.
  - Fandom infoboxes for S9E5 and S9E6 list air dates one day later than their own body text and Wikipedia.
  - Fandom page for S9E24 (David Cross) contains copy-paste errors in its lead sentence and summary paragraph from S9E25 (Method Man), but its infobox, challenge sections, and punishment match Wikipedia.
  - Fandom Season 9 page also lists two clip specials (Twists and Turns, High-Lights from the High Seas) not included among the 26 regular episodes.
- **Validation checks:** Passed all schema checks (26 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
