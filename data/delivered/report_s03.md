# *Impractical Jokers* (US) — Data Inventory Report (Season 3)

## Batch Status
- **Batch:** Season 3 (whole episodes only).
- **Results file:** `results_s03.json`

## Episodes & Challenges Processed
- **Season 3:** 27 episode(s) processed, 72 challenges logged (290 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S3E1 | Look Out Below | 3 |
| S3E2 | The Great Escape | 2 |
| S3E3 | Field of Screams | 3 |
| S3E4 | Nationals Disaster | 3 |
| S3E6 | Toasted | 2 |
| S3E7 | Scarytales | 2 |
| S3E9 | Bigger in Texas | 3 |
| S3E10 | Snow Way Out | 3 |
| S3E11 | Takes the Cake | 2 |
| S3E13 | Jokers Playhouse | 2 |
| S3E14 | Make Womb For Daddy | 3 |
| S3E15 | Puncture Perfect | 3 |
| S3E16 | Junk in the Trunk | 3 |
| S3E18 | Baggage Shame | 3 |
| S3E19 | Quantum Mock-anics | 3 |
| S3E20 | Clash of the Jokers | 4 |
| S3E21 | Tooth and Consequences | 3 |
| S3E22 | Fe-Mail | 3 |
| S3E23 | The Lost Boy | 3 |
| S3E24 | Up Loser's Creek | 3 |
| S3E25 | In Poor Taste Buds | 2 |
| S3E26 | The Permanent Punishment | 2 |
| S3E27 | Parks and Wreck | 2 |
| S3E28 | A Legendary Fail | 3 |
| S3E29 | B-I-N-G-NO | 2 |
| S3E30 | Just Say No | 3 |
| S3E31 | Brother-in-Loss | 2 |

## `not_stated` Count
- **Season 3:** 103 of 290 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:**
  - S3E32: Second Place Prize (2014-11-06) — Season 3 ended at S3E31 Brother-in-Loss on 2014-10-30 per Wikipedia and Fandom Season Three
- **Pages unavailable / broken redirects:**
  - https://www.google.com/search?q=https://impracticaljokers.fandom.com/wiki/Second\_Place\_Prize
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 27 episode(s) (`order_known: true`).
- **Source disagreements logged in `conflicts`:**
  - S3E14 (Make Womb For Daddy): Title capitalization: source 1 uses 'Make Womb For Daddy', source 2 uses 'Make Womb for Daddy'
  - S3E18 (Baggage Shame): Episode number: source 1 lists 19, source 2 lists 18
  - S3E19 (Quantum Mock-anics): Episode number: source 1 lists 20, source 2 lists 19
  - S3E20 (Clash of the Jokers): Episode number: source 1 lists 21, source 2 lists 20
  - S3E21 (Tooth and Consequences): Title: source 1 uses 'Tooth and Consequences', source 2 uses 'Tooth & Consequences'
  - S3E22 (Fe-Mail): Episode number: source 1 lists 23, source 2 lists 22
  - S3E23 (The Lost Boy): Episode number: source 1 lists 24, source 2 lists 23
  - S3E24 (Up Loser's Creek): Episode number: source 1 lists 25, source 2 lists 24
  - S3E25 (In Poor Taste Buds): Episode number: source 1 lists 26, source 2 lists 25
  - S3E26 (The Permanent Punishment): Episode number: source 1 infobox lists 26 while prose lists 27th; source 2 lists 26
  - S3E27 (Parks and Wreck): Episode number: source 1 lists 28, source 2 lists 27
  - S3E28 (A Legendary Fail): Episode number: source 1 lists 29, source 2 lists 28
  - S3E29 (B-I-N-G-NO): Episode number: source 1 lists 30, source 2 lists 29
  - S3E30 (Just Say No): Episode number: source 1 lists 31, source 2 lists 30
  - S3E31 (Brother-in-Loss): Episode number: source 1 lists 32, source 2 lists 31
- **Additional notes:**
  - Fandom wiki episode numbering shifts by +1 from Baggage Shame onward because its navbox inserts the Father's Day special; confirmed Wikipedia season episode numbers are preserved and discrepancies are logged in conflicts.
  - Non-losing participating Jokers are marked not_stated whenever a wiki page lists only the loser(s) without explicitly stating wins or passes.
  - S3E20 Clash of the Jokers is a live-audience clip show of four unaired challenges with an unofficial triple punishment.
- **Validation checks:** Passed all schema checks (27 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
