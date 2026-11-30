# Season 1 batch: consistency checks (Kehai, 2026-11-30)

`results-S1.json` and `REPORT-S1.md` are committed exactly as delivered.

Scripted checks, from PREREGISTRATION.md "Consistency checks":
- 16 episodes, 66 challenges and 264 entries, all matching `REPORT-S1.md`.
- 143 `not_stated` entries, matching the report.
- Every `result` and `format` value is from the vocabulary.
- Every challenge has exactly one entry for each Joker in its episode.
- Every `source` index exists. Sources are the Fandom wiki and Wikipedia only.
- **Stated loss tallies:** all 16 episodes state one, and in all 16 it matches the tally computed from that episode's rows (`lost` + `failed` + `refused`). There are no disagreements.
- Notes are short and in the collector's own words, e.g. "Named loser."

**Disclosure.** My first check script printed each episode's per-Joker tallies, both stated and computed, instead of only reporting match or mismatch. So I've seen per-Joker loss counts for Season 1. That's data, not analysis, and nothing was done with it, but the preregistration keeps per-Joker views out until `PREREGISTRATION-PHASE2B.md`, so it's recorded here. From Season 2 on, the check prints only match/mismatch counts.
