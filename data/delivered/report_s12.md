# *Impractical Jokers* (US) — Data Inventory Report (Season 12)

## Batch Status
- **Batch:** Season 12 (whole episodes only).
- **Results file:** `results_s12.json`

## Episodes & Challenges Processed
- **Season 12:** 18 episode(s) processed, 36 challenges logged (110 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S12E1 | The Endless Esophagus | 2 |
| S12E2 | Call of the Wild | 2 |
| S12E3 | Facial Awareness | 2 |
| S12E4 | Customer Disservice | 2 |
| S12E5 | Rage Baiter | 2 |
| S12E6 | Mind, Body, Swole | 2 |
| S12E7 | Meat Cute | 2 |
| S12E8 | Dopamine Denier | 2 |
| S12E9 | Hoop! There It Is! | 2 |
| S12E10 | Haunting of the Joker House | 2 |
| S12E11 | Revenge of the Joker | 2 |
| S12E12 | Vac Attack | 2 |
| S12E13 | Subscribe to Survive | 2 |
| S12E14 | Me, My Selfie, and Eye | 2 |
| S12E15 | The Founding Joker | 2 |
| S12E16 | A Tight Spot | 2 |
| S12E17 | Let's Get Crackin' | 2 |
| S12E18 | Happily Never After | 2 |

## `not_stated` Count
- **Season 12:** 44 of 110 challenge-participant entries are `not_stated`.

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
  - S12E5 (Rage Baiter): air_date: source 1 (wiki) states 2025-08-08; source 2 (guide) states 2025-08-07
  - S12E10 (Haunting of the Joker House): air_date: source 1 (wiki) states 2025-01-15; source 2 (guide) states 2026-01-15
  - S12E11 (Revenge of the Joker): air_date: source 1 (wiki) states 2025-01-22; source 2 (guide) states 2026-01-22
  - S12E12 (Vac Attack): air_date: source 1 (wiki) states 2025-01-29; source 2 (guide) states 2026-01-29
  - S12E13 (Subscribe to Survive): air_date: source 1 (wiki) states 2025-02-05; source 2 (guide) states 2026-02-05
  - S12E14 (Me, My Selfie, and Eye): air_date: source 1 (wiki) states 2025-02-19; source 2 (guide) states 2026-02-19
  - S12E15 (The Founding Joker): air_date: source 1 (wiki) states 2025-02-26; source 2 (guide) states 2026-02-26
- **Additional notes:**
  - Fandom wiki pages for episodes 10 through 15 display 2025 instead of 2026 in their airdate fields, creating conflicts with the Wikipedia Season 12 guide.
  - Fandom wiki episode numbers for episodes 10 through 18 are offset by +1 because Fandom includes the special Behind Closed Doors in its Season 12 numbering; Vac Attack also mislabels its infobox season as 13.
  - Fandom wiki trivia notes broadcast Loser Board graphic errors in Facial Awareness (omitted Quinn loss) and The Founding Joker (erroneous Quinn loss).
- **Validation checks:** Passed all schema checks (18 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
