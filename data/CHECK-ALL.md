# All batches: consistency checks (Kehai, 2026-12-01)

The files in `data/delivered/` are exactly as delivered: 14 results files and 14 reports. `s2 results.json` also contains Season 1, identical to `s1 results.json` and `data/results-S1.json`, so Season 1 is counted once.

Scripted checks from PREREGISTRATION.md. The script prints only pooled counts and per-episode match/mismatch, never per-Joker values.
- **Coverage:** 287 episodes delivered, exactly the go-ahead list minus the decoy. No extras and no duplicates (apart from the Season 1 copy noted above).
- **Vocabulary:** every `result` and `format` value is valid.
- **Structure:**
  - challenge indices are consecutive in every episode;
  - every challenge has exactly one entry per Joker in its episode;
  - no absent Joker appears in results;
  - every episode cites at least one source, and every `source` index exists.
  - There are 0 issues.
- **Stated loss tallies:** 300 episode records. 279 match the tally computed from their rows, **21 don't**, and 3 state no tally. Per the preregistration, the disagreements are listed and never overwritten. Each entry is (season, episode, Jokers whose tallies differ, `not_stated` rows in the episode):
  - (2,9,1,4) (2,18,1,6) (2,20,1,6) (2,21,3,3) (3,1,1,6) (3,2,1,3) (3,9,1,8)
  - (4,23,1,3) (4,25,1,6) (5,9,1,6) (5,26,2,3) (6,3,1,0) (7,7,2,5) (7,11,1,0)
  - (7,17,3,2) (7,19,1,2) (8,4,1,4) (9,22,1,3) (10,10,1,1) (11,3,1,3) (12,17,1,0)

  Most of these episodes have `not_stated` rows, where a stated loss may be hiding. Three (6-3, 7-11, 12-17) have none, so there the page's tally and its challenge list disagree with each other.
- **Pooled result counts** (all Jokers, all challenges; Season 1 counted once): not_stated 1235, lost 919, safe 320, sat_out 222, refused 154, won 96, passed 16, tied 10, no_decision 4.

## Sampling (preregistered, run now)

`analysis/phase1_samples.py` (seed 20261129) writes `analysis/phase1_samples.json`:
- **Re-collection:** a 10% base sample (29 episodes), plus up to 20 episodes for each outcome found in under 5% of challenges (`no_decision`: 1 episode exists, `passed`: 9, `tied`: 3). 42 episodes in all, listed in `data-collection/RECOLLECT-GOAHEAD.md`.
- **Exploration/confirmation halves:** stratified by season, 144/143 episodes, with their hashes recorded.

**Timing deviation, disclosed.** The preregistration says the halves are split "when the confirmed episode list is committed", which was before collection. They were actually split today, after delivery. The split is fully determined by the seed and the episode list, with no choices left to make, so running it later can't change which episodes land in which half. No per-Joker analysis has been run on either half.
