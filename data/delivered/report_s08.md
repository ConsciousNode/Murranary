# *Impractical Jokers* (US) — Data Inventory Report (Season 8)

## Batch Status
- **Batch:** Season 8 (whole episodes only).
- **Results file:** `results_s08.json`

## Episodes & Challenges Processed
- **Season 8:** 26 episode(s) processed, 56 challenges logged (224 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S8E1 | Crash Test Dummies | 2 |
| S8E2 | The Closer | 2 |
| S8E3 | Tipping Point | 2 |
| S8E4 | Full Mental Jacket | 2 |
| S8E5 | Blue Man Dupe | 2 |
| S8E6 | The Dumbbell | 2 |
| S8E7 | The Eggman | 2 |
| S8E8 | Cake Loss | 3 |
| S8E9 | The Antisocial Network | 2 |
| S8E10 | Off the Reservation | 2 |
| S8E11 | Fraudway | 2 |
| S8E12 | The Show Stopper | 2 |
| S8E13 | Sucks for You | 2 |
| S8E14 | Well... | 2 |
| S8E15 | The Prize Fighter | 2 |
| S8E16 | Sun-Fan Lotion | 2 |
| S8E17 | Urine Trouble | 2 |
| S8E18 | Irritable Vowel Syndrome | 2 |
| S8E19 | Bad Carma | 2 |
| S8E20 | Fast Feud | 2 |
| S8E21 | Toll Booth Corrector | 3 |
| S8E22 | The Paternity Test | 2 |
| S8E23 | Hollywood | 4 |
| S8E24 | The Shame of Water | 2 |
| S8E25 | Rock Bottom | 2 |
| S8E26 | It's Electric | 2 |

## `not_stated` Count
- **Season 8:** 86 of 224 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:** None.
- **Pages unavailable / broken redirects:** None.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 26 episode(s) (`order_known: true`).
- **Source disagreements:** None.
- **Additional notes:**
  - Fandom wiki episode numbers after S8E7 are offset relative to Wikipedia because the wiki counts clip-show specials in its Season 8 sequence; confirmed regular episode numbers 1-26 are used.
  - Where Fandom wiki lists only losing Jokers for a challenge, non-losing participating Jokers are marked not_stated per schema rules; safe is used only when the wiki explicitly states nobody lost.
  - S8E4 Challenge 2 (Sham Marriage) was a double-down challenge, giving Gatto 2 losses in the infobox tally from 1 refusal.
- **Validation checks:** Passed all schema checks (26 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
