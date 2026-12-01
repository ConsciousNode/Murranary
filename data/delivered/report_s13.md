# *Impractical Jokers* (US) — Data Inventory Report (Season 13)

## Batch Status
- **Batch:** Season 13 (whole episodes only).
- **Results file:** `results_s13.json`

## Episodes & Challenges Processed
- **Season 13:** 7 episode(s) processed, 14 challenges logged (44 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S13E1 | Meal, Interrupted | 2 |
| S13E2 | Lean, Mean, Time Machine | 2 |
| S13E3 | Celebrity Crushed | 2 |
| S13E4 | Valet Villain | 2 |
| S13E5 | Last Action Zero | 2 |
| S13E6 | A Ruff Day At The Park | 2 |
| S13E7 | Guest of Dishonor | 2 |

## `not_stated` Count
- **Season 13:** 16 of 44 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:** None.
- **Pages unavailable / broken redirects:** None.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 7 episode(s) (`order_known: true`).
- **Source disagreements logged in `conflicts`:**
  - S13E7 (Guest of Dishonor): air_date: source 1 (wiki infobox) states 2026-08-27 (prose states 2026-08-20); source 2 (guide) states 2026-09-03. Recorded source 1 infobox per preference order.
- **Additional notes:**
  - S13E6 (A Ruff Day At The Park): Wiki lists challenge two's title as TBD.
  - S13E7 (Guest of Dishonor): Wiki infobox loss tallies are still marked TBD; wiki infobox air date (2026-08-27) and prose air date (2026-08-20) conflict with Wikipedia guide (2026-09-03).
- **Validation checks:** Passed all schema checks (7 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
