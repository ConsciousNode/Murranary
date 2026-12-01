# *Impractical Jokers* (US) — Data Inventory Report (Seasons 1–2)

## Batch Status
- **Delivered:** Season 1 (16 episodes: E1–E16) and Season 2 (26 confirmed episodes: E1, E3, E5–E28; excluding clip shows S2E2 and S2E4).
- **Stopped after:** S2E28 (*Trouble Shoot*). Ready for Season 3 next.

## Episodes & Challenges Processed
- **Season 1:** 16 episodes processed, 66 challenges logged (264 total challenge-participant entries).
- **Season 2:** 26 episodes processed, 85 challenges logged (340 total challenge-participant entries).
- **Cumulative (Seasons 1–2):** 42 episodes processed, 151 challenges logged (604 total challenge-participant entries).

### Season 1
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

### Season 2
| Episode | Title | Challenges |
| :--- | :--- | :--- |
| S2E1 | Elephant in the Room | 4 |
| S2E3 | Art Attack | 4 |
| S2E5 | Strip High Five | 3 |
| S2E6 | Birds and the Bees | 3 |
| S2E7 | Sound EffeXXX | 3 |
| S2E8 | Do Something To My Face | 3 |
| S2E9 | Psychotic Not-Line | 3 |
| S2E10 | The Truth Hurts | 4 |
| S2E11 | Get Out of Dodge | 3 |
| S2E12 | The Love Expert | 4 |
| S2E13 | Out of Fashion | 4 |
| S2E14 | Scaredy Cat | 4 |
| S2E15 | Joker vs. Joker | 6 |
| S2E16 | Down in the Dump | 3 |
| S2E17 | Human Piñata | 3 |
| S2E18 | Sweat the Small Things | 2 |
| S2E19 | Film Fail | 3 |
| S2E20 | Not Safe For Work | 3 |
| S2E21 | The Alliance | 3 |
| S2E22 | Everything's Just Rosie | 3 |
| S2E23 | Enter the Dragons | 3 |
| S2E24 | Dog Days of Bummer | 3 |
| S2E25 | Sorry for Your Loss | 3 |
| S2E26 | All the Wrong Moves | 3 |
| S2E27 | Cyber Buddies | 2 |
| S2E28 | Trouble Shoot | 3 |

## `not_stated` Counts per Season
- **Season 1:** 143 of 264 challenge-participant entries are `not_stated`.
- **Season 2:** 147 of 340 challenge-participant entries are `not_stated`.

## Confirmed Episodes Not Found / Pages Unavailable / Sites Skipped
- **Confirmed Season 1–2 episodes not found:** None (all 42 confirmed episodes located).
- **Pages that could not be opened / broken redirects:**
  - `https://impracticaljokers.fandom.com/wiki/Do_Something_To_My_Face` and `https://impracticaljokers.fandom.com/wiki/Do_Something_to_My_Face` (S2E8): both redirect erroneously to Season 4's *Elevating the Game*. For S2E8, Challenge 2 (*City Lickers*) was logged from its standalone Fandom challenge page (`https://impracticaljokers.fandom.com/wiki/City_Lickers`), and Challenges 1 and 3 (results `not_stated`) plus punishment details were logged from the Wikipedia Season 2 episode guide.
- **Sites skipped:**
  - `impractical-jokers.fandom.com` (secondary mirror wiki): skipped due to incomplete coverage, missing challenge logs, and page vandalism.
  - Official network pages (`trutv.com`, `tbs.com`): checked in Step A; provide episode synopses only and no challenge-by-challenge records for Seasons 1–2.

## Data Quality Notes
- **Loser-only wiki logging:** Most Season 1 and Season 2 pages on the Impractical Jokers Wiki (`impracticaljokers.fandom.com`) list only the loser(s) for each challenge without stating explicit outcomes for non-losing participants. Under the strict vocabulary rules, non-losing participants on those challenges are logged as `not_stated`.
- **Air date disagreements (wiki vs. Wikipedia guide):**
  - S1E9 (*A Loser Presents*): Wiki lists `2012-02-02`; guide lists `2012-02-16`. Recorded wiki date per preference order and logged in `conflicts`.
  - S1E16 (*Supercuts*): Wiki lists `2012-04-12`; guide lists `2012-05-03`. Recorded wiki date per preference order and logged in `conflicts`.
  - S2E5 (*Strip High Five*): Wiki lists `2012-12-06`; guide lists `2012-12-13`. Recorded wiki date per preference order and logged in `conflicts`.
  - S2E9 (*Psychotic Not-Line*): Wiki lists `2013-01-10`; guide lists `2013-01-03`. Recorded wiki date per preference order and logged in `conflicts`.
  - S2E10 (*The Truth Hurts*): Wiki lists `2013-01-03`; guide lists `2013-01-10`. Recorded wiki date per preference order and logged in `conflicts`.
- **Prose episode numbering discrepancy on wiki (Season 1):** Starting at S1E9, the wiki's intro prose counts the clip special *Joker's Choice* in the Season 1 sequence, while wiki infoboxes match the 1–16 regular episode numbering used in Wikipedia and the confirmed list.
- **Challenge order:** Clear across all 42 Seasons 1–2 episodes (`order_known: true`).
- **Validation checks:** Passed all schema checks across all 42 episodes (vocabulary values, source indices, contiguous challenge indices 1..N, no duplicate participants, and no `absent` entries in `results`).
