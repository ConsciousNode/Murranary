# *Impractical Jokers* (US) — Data Inventory Report (British Invasion (Special))

## Batch Status
- **Batch:** British Invasion (Special) (whole episodes only).
- **Results file:** `results_british_invasion.json`

## Episodes & Challenges Processed
- **British Invasion (Special):** 1 episode(s) processed, 4 challenges logged (16 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| Special | British Invasion | 4 |

## `not_stated` Count
- **British Invasion (Special):** 3 of 16 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:** None.
- **Pages unavailable / broken redirects:** None.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 1 episode(s) (`order_known: true`).
- **Source disagreements:** None.
- **Additional notes:**
  - Wiki trivia notes the on-screen Loser Board after Challenge 4 showed two losses for Vulcano even though he lost only one challenge; infobox tally records 1.
- **Validation checks:** Passed all schema checks (1 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
