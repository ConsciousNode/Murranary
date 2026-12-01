# *Impractical Jokers* (US) — Data Inventory Report (Season 5)

## Batch Status
- **Batch:** Season 5 (whole episodes only).
- **Results file:** `results_s05.json`

## Episodes & Challenges Processed
- **Season 5:** 26 episode(s) processed, 66 challenges logged (268 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S5E1 | HellCopter | 2 |
| S5E2 | You're Cut Off | 3 |
| S5E3 | Ruffled Feathers | 2 |
| S5E4 | Stare Master | 2 |
| S5E5 | Bidder Loser | 3 |
| S5E6 | The Good, The Bad, and the Punished | 2 |
| S5E7 | Putting the P in Pool | 3 |
| S5E8 | Statue of Limitations | 2 |
| S5E9 | Brother of the Sisterhood | 2 |
| S5E10 | Dark Side of the Moon | 2 |
| S5E11 | Whose Phone Is Ringing? | 2 |
| S5E12 | Centaur of Attention | 3 |
| S5E13 | Browbeaten | 2 |
| S5E14 | The Coward | 2 |
| S5E15 | Virtual Insanity | 3 |
| S5E16 | Laundry Day | 2 |
| S5E17 | Water Torture | 3 |
| S5E18 | Hitting the Wrong Note | 3 |
| S5E19 | Heckle and Hide | 2 |
| S5E20 | The Chairman | 2 |
| S5E21 | Wrapper's Delight | 3 |
| S5E22 | Ash Clown | 3 |
| S5E23 | Spider Man | 3 |
| S5E24 | Stage Fright | 3 |
| S5E25 | Training Day | 3 |
| S5E26 | Nitro Circus Spectacular | 4 |

## `not_stated` Count
- **Season 5:** 97 of 268 challenge-participant entries are `not_stated`.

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
  - Wikipedia (source 2) provides air dates, episode summaries, and punished Jokers, while all challenge-level outcomes come from Impractical Jokers Wiki (source 1).
  - Where the wiki names only losing Joker(s) in a challenge, non-losing participating Jokers are recorded as not_stated rather than safe.
  - Episode 14 (The Coward): Wiki trivia notes a broadcast loser-board graphic error showing Murray with a loss in Challenge 1 even though he won his turn; the wiki infobox tallies 0 losses for Murray.
  - Episode 17 (Water Torture): Challenge 3 (From Hero to Zero) was converted into an impromptu punishment during Vulcano's turn, so all Jokers are marked no_decision.
  - Episodes 22, 24, and 25: Wiki trivia notes that the third challenge is sometimes omitted in edited airings.
  - Episode 26 (Nitro Circus Spectacular): Wiki infobox lists 3 regular challenges for the loser board; the live charity obstacle course (where Joey Fatone replaced injured Quinn) is included as Challenge 4.
- **Validation checks:** Passed all schema checks (26 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
