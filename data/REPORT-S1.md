# *Impractical Jokers* (US) — Data Inventory Report (Season 1)

## Batch Status
- **Delivered:** Season 1 (Episodes 1–16, whole episodes only).
- **Stopped after:** S1E16 (*Supercuts*). Ready for Season 2 next.

## Episodes & Challenges Processed
- **Season 1:** 16 episodes processed, 66 challenges logged (264 total challenge-participant entries).

| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S1E1 | Pay It Forward | 4 |
| S1E2 | Butterfly Crime Scene | 4 |
| S1E3 | Unmotivational Speaker | 4 |
| S1E4 | Boardwalk of Shame | 4 |
| S1E5 | Drawing a Blank | 4 |
| S1E6 | Panty Raid | 4 |
| S1E7 | Out of TP | 4 |
| S1E8 | Who Arted | 4 |
| S1E9 | A Loser Presents | 4 |
| S1E10 | What Did I Eat? | 4 |
| S1E11 | Starfart Macchiato | 4 |
| S1E12 | Bellydancer | 4 |
| S1E13 | Charity Case | 5 |
| S1E14 | Theater del Absurdo | 4 |
| S1E15 | Pick a Loser | 5 |
| S1E16 | Supercuts | 4 |

## `not_stated` Counts per Season
- **Season 1:** 143 of 264 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed Season 1 episodes not found:** None (all 16 Season 1 episodes located and opened).
- **Pages that could not be opened:** None.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage (stops at Season 10/11), missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records for Season 1.

## Data Quality Notes
- **Loser-only wiki logging:** Most Season 1 pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) list only the loser(s) for each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Air date disagreements (wiki vs. guide):**
  - S1E9 (*A Loser Presents*): Wiki lists `2012-02-02`; Wikipedia guide lists `2012-02-16`. Recorded wiki date per source preference order and logged in `conflicts`.
  - S1E16 (*Supercuts*): Wiki lists `2012-04-12` (same date as S1E13); Wikipedia guide lists `2012-05-03`. Recorded wiki date per source preference order and logged in `conflicts`.
- **Prose episode numbering discrepancy on wiki:** Starting at S1E9, the wiki's intro prose counts the clip special *Joker's Choice* in the Season 1 sequence (shifting prose episode numbers by +1), while the wiki infoboxes match the 1–16 regular episode numbering used in Wikipedia and the confirmed list.
- **Challenge order:** Clear across all 16 Season 1 episodes (`order_known: true` for all 16); wiki numbered sections align with Wikipedia episode synopses.
- **Validation checks:** Passed all schema checks (vocabulary values, source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
