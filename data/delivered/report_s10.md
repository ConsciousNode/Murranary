# *Impractical Jokers* (US) — Data Inventory Report (Season 10)

## Batch Status
- **Batch:** Season 10 (whole episodes only).
- **Results file:** `results_s10.json`

## Episodes & Challenges Processed
- **Season 10:** 18 episode(s) processed, 35 challenges logged (107 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S10E1 | Bret Michaels | 2 |
| S10E2 | Post Malone | 2 |
| S10E3 | Anthony Davis | 2 |
| S10E4 | John Mayer | 1 |
| S10E5 | Kesha | 2 |
| S10E7 | Paul Scheer | 2 |
| S10E8 | Kal Penn | 2 |
| S10E9 | Bruce Campbell | 2 |
| S10E10 | Blake Anderson | 2 |
| S10E11 | Bobby Moynihan | 2 |
| S10E12 | Kim Fields | 2 |
| S10E13 | Paula Abdul | 2 |
| S10E14 | Eric André Returns | 2 |
| S10E15 | ALF | 2 |
| S10E16 | Michael Ian Black | 2 |
| S10E17 | Harvey Guillen | 2 |
| S10E18 | Joey Fatone | 2 |
| S10E19 | Roy Wood Jr. | 2 |

## `not_stated` Count
- **Season 10:** 39 of 107 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed episodes not found:** None.
- **Pages unavailable / broken redirects:**
  - https://impracticaljokers.fandom.com/wiki/Joey_Fatone%27s_Dance_Party
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records.

## Data Quality Notes
- **Loser-only wiki logging:** Most pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) name only the loser(s) of each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Challenge order:** Clear across all 18 episode(s) (`order_known: true`).
- **Source disagreements logged in `conflicts`:**
  - S10E19 (Roy Wood Jr.): Source 1 infobox lists Season 11 Episode 2, while Source 1 body text and Source 2 list Season 10 Episode 19.
- **Additional notes:**
  - Clip shows S10E6 (Sideline Smack Talk), S10E20 (Outtakes and Chill), and S10E21 (Servin' Up Laughs) excluded per scope.
  - S10E18 (Joey Fatone) had no Fandom episode page (Joey_Fatone's_Dance_Party unavailable; Joey_Fatone is a cast bio page), so challenge results were extracted from the Forever Dreaming transcript alongside Wikipedia and Episode Hive.
  - Fandom episode pages typically list only challenge losers, so non-losing participating Jokers are recorded as not_stated unless no-loser or pass outcomes are explicitly stated.
  - Fandom's Roy_Wood_Jr. infobox lists Season 11 Episode 2 due to TBS promotion, while its article text, Fandom's Season_Ten page, and Wikipedia list it as Season 10 Episode 19.
- **Validation checks:** Passed all schema checks (18 episode(s), valid vocabulary values, valid source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
