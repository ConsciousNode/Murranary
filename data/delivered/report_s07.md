# *Impractical Jokers* (US) — Data Inventory Report (Season 7)

## Batch Status
- **Batch:** Season 7 (whole episodes only).
- **Results file:** `results_s07.json`

## Episodes & Challenges Processed
- **Season 7:** 26 episode(s) processed, 59 challenges logged (236 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S7E1 | The Marathon Man | 2 |
| S7E2 | Guilty as Charged | 2 |
| S7E3 | No Good Deed | 2 |
| S7E4 | Stripteased | 2 |
| S7E5 | Indecent Proposal | 2 |
| S7E6 | Turning the Tables | 3 |
| S7E7 | Lords of the Ring | 2 |
| S7E8 | No Child Left Behind | 3 |
| S7E9 | Pulling the Rug | 3 |
| S7E10 | Speech Impediment | 2 |
| S7E11 | Card Against Humanity | 2 |
| S7E12 | Bull Shiatsu | 2 |
| S7E13 | The Running Of The Bullies | 2 |
| S7E14 | The Needy and the Greedy | 2 |
| S7E15 | Washed Up | 2 |
| S7E16 | To Hatch A Predator | 2 |
| S7E17 | Like A Boss | 2 |
| S7E18 | Chick Magnet | 3 |
| S7E19 | Dropping Knowledge | 2 |
| S7E20 | Hump Day | 2 |
| S7E21 | Out of Left Field | 2 |
| S7E22 | Autograph Corrector | 2 |
| S7E23 | The Bogey Man | 3 |
| S7E24 | Hell On Wheels | 2 |
| S7E25 | Pantsing With the Stars | 3 |
| S7E26 | Staten Island Holiday Spectacular | 3 |

## `not_stated` Count
- **Season 7:** 92 of 236 challenge-participant entries are `not_stated`.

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
  - S7E9 (Pulling the Rug): air_date: source 1 states 2018-05-03 while source 2 states 2018-05-10
  - S7E11 (Card Against Humanity): air_date: source 1 states 2018-08-10 while source 2 states 2018-08-09
- **Additional notes:**
  - Fandom wiki and Wikipedia disagree on air dates for S7E9 (2018-05-03 vs 2018-05-10) and S7E11 (2018-08-10 vs 2018-08-09); wiki values are recorded per source preference.
  - S7E5 uses the disambiguated Fandom URL Indecent_Proposal_(episode) because Indecent_Proposal is a disambiguation page.
  - S7E9 wiki infobox states 2 challenges even though the page lists 3 challenges.
  - S7E18 wiki body text mislabels it as the seventeenth episode while its infobox lists episode 18.
  - S7E11 challenge 1, S7E17 challenge 1, and S7E19 challenge 1 awarded multiple losses to individual Jokers within a single challenge.
- **Validation checks:** Passed all schema checks (26 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
