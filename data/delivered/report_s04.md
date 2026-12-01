# *Impractical Jokers* (US) — Data Inventory Report (Season 4)

## Batch Status
- **Batch:** Season 4 (whole episodes only).
- **Results file:** `results_s04.json`

## Episodes & Challenges Processed
- **Season 4:** 26 episode(s) processed, 60 challenges logged (240 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S4E1 | Welcome to Miami | 3 |
| S4E2 | Below the Belt | 2 |
| S4E3 | Uncool and the Gang | 2 |
| S4E4 | Wrong Playwright | 2 |
| S4E5 | Elevating The Game | 3 |
| S4E6 | The Blunder Years | 2 |
| S4E7 | Deal With The Devils | 2 |
| S4E8 | Damned If You Do | 2 |
| S4E9 | The Dream Crusher | 2 |
| S4E10 | Joke & Dagger | 2 |
| S4E11 | Pseudo-Sumo | 3 |
| S4E12 | Car Sick | 2 |
| S4E13 | Cruisin' For A Bruisin' | 2 |
| S4E14 | Bathroom Break | 2 |
| S4E15 | Kill the Centaur | 2 |
| S4E16 | Captain Fatbelly | 2 |
| S4E17 | Sneaking Number Twos, Going Number One | 2 |
| S4E18 | Blind Justice | 2 |
| S4E19 | Tied and Feathered | 3 |
| S4E20 | Smushed | 3 |
| S4E21 | Live Punishment Special | 3 |
| S4E22 | The Big Uneasy | 3 |
| S4E23 | Hopeless and Changeless | 3 |
| S4E24 | Stripped of Dignity | 2 |
| S4E25 | The Taunted House | 2 |
| S4E26 | Doomed | 2 |

## `not_stated` Count
- **Season 4:** 100 of 240 challenge-participant entries are `not_stated`.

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
  - S4E21 (Live Punishment Special): Source 1 lists Gatto as punished loser; source 2 prose calls live tightrope a four-way punishment while table lists Gatto.
  - S4E25 (The Taunted House): Source 1 infobox mislabels episode number as 28; source 2 lists episode 25.
- **Additional notes:**
  - Fandom page for S4E13 spells the title 'Cruisin' For A Brusin''.
  - Fandom infobox for S4E25 lists episode number 28 instead of 25.
  - Fandom pages mostly list only challenge losers; non-losing participating Jokers without explicit outcomes are marked not_stated.
  - S4E23 challenge 3 and S4E25 challenge 2 were Double-Down challenges counting as two losses each in stated tallies.
- **Validation checks:** Passed all schema checks (26 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
