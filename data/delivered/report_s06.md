# *Impractical Jokers* (US) — Data Inventory Report (Season 6)

## Batch Status
- **Batch:** Season 6 (whole episodes only).
- **Results file:** `results_s06.json`

## Episodes & Challenges Processed
- **Season 6:** 26 episode(s) processed, 66 challenges logged (268 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S6E1 | Swim Shady | 2 |
| S6E2 | Lady and the Tramp | 2 |
| S6E3 | The Parent Trap | 3 |
| S6E4 | Catastrophe | 2 |
| S6E5 | Vampire Weakened | 2 |
| S6E6 | Footloose | 2 |
| S6E7 | X Man | 3 |
| S6E8 | Medium, Well Done | 2 |
| S6E9 | Drum and Drummer | 2 |
| S6E10 | The Butt of the Joker | 2 |
| S6E11 | Stuffed Turkey | 3 |
| S6E12 | Crickets | 2 |
| S6E13 | Universal Appeal | 4 |
| S6E14 | Paradise Lost | 5 |
| S6E15 | Mime and Punishment | 2 |
| S6E16 | Three Men and Your Baby | 2 |
| S6E17 | The Q-Pay | 3 |
| S6E18 | Rubbed the Wrong Way | 2 |
| S6E19 | Flatfoot the Pirate | 3 |
| S6E20 | Remember the Pact | 3 |
| S6E21 | Silence of the Lame | 2 |
| S6E22 | The Walking Dread | 2 |
| S6E23 | Take Me Out at The Ball Game | 3 |
| S6E24 | The Party Crasher | 3 |
| S6E25 | Dover and Out | 2 |
| S6E26 | G.I. Jokers | 3 |

## `not_stated` Count
- **Season 6:** 102 of 268 challenge-participant entries are `not_stated`.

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
  - S6E1 (Swim Shady): air_date: source 1 infobox lists 2017-02-16 and body lists 2017-02-02, while source 2 lists 2017-02-09
  - S6E2 (Lady and the Tramp): air_date: source 1 lists 2017-02-09 while source 2 lists 2017-02-16
  - S6E3 (The Parent Trap): air_date: source 1 lists 2017-02-16 while source 2 lists 2017-02-23
  - S6E6 (Footloose): title: source 1 spells title Footlose while source 2 spells it Footloose
  - S6E7 (X Man): air_date: source 1 lists 2017-04-06 while source 2 lists 2017-03-30
  - S6E7 (X Man): title: source 1 spells title X-Man while source 2 spells it X Man
  - S6E8 (Medium, Well Done): air_date: source 1 lists 2017-04-13 while source 2 lists 2017-04-06
  - S6E9 (Drum and Drummer): air_date: source 1 lists 2017-04-20 while source 2 lists 2017-04-13
  - S6E10 (The Butt of the Joker): air_date: source 1 lists 2017-04-27 while source 2 lists 2017-04-20
  - S6E12 (Crickets): air_date: source 1 lists 2017-05-11 while source 2 lists 2017-05-04
  - S6E19 (Flatfoot the Pirate): air_date: source 1 lists 2017-08-24 and infobox lists episode 20, while source 2 lists 2017-08-17 and episode 19
  - S6E20 (Remember the Pact): air_date: source 1 lists 2017-08-17 and infobox lists episode 19, while source 2 lists 2017-08-24 and episode 20
- **Additional notes:**
  - Fandom wiki pages frequently disagree with Wikipedia on Season 6 air dates (episodes 1-3, 7-10, 12, 19-20) and swap episode numbers for episodes 19 and 20 in infoboxes.
  - Fandom wiki infobox for S6E6 (Footlose) lists Gatto twice (0 and 1), though challenge text supports 0 losses.
  - Fandom wiki mostly names challenge losers only, leaving non-losing participating Jokers as not_stated unless win, pass, tie, or no-loser is explicitly stated.
- **Validation checks:** Passed all schema checks (26 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
