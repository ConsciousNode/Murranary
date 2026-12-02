# Phase 2a: Kehai's check and the real run (2026-12-01)

## The delivered pipeline
- The `.js` files lost their trailing newline in transfer. With it restored, their sha256 matches `REPORT.md` (`ac00ffb6…`, `1414569a…`, `ca777b49…`). They are committed that way.
- Reran `node test.js`: **14/14 pass.**
- Read Step 1 (`step1IngestCollection`) by hand. Rows leave Step 1 holding only the row key, episode, challenge and outcome. No Joker or seat field crosses into the marked blind zone.
- **One interpretation to note.** The pipeline derives `safe` only when the challenge also has a named loser. The codebook's wording ("isn't a named loser") doesn't strictly require one. On the real data this affects 4 challenges and 8 rows, which stay `not_stated`. This is the conservative reading. Accepted, and noted here.

## The real run
`node radix.js --first data/delivered/*results*.json --recol data/recollection/results.json` → `real-run/`.

**Inputs**
- First collection: 287 episodes, 704 challenges with counted rows.
- Re-collection: 39 of 42 requested episodes (3 not found: S5E5, S6E1, S6E2; see `data/recollection/REPORT.md`).
- Matching: 38 episodes and 378 rows matched. 1 episode was unmatched because the collections split it into different numbers of challenges. 2 rows were unmatched because a name differed.

**All five controls pass on the real data** (`real-run/controls-real.json`):
1. Bizarre episode: S8E20 planted. It was set aside, and the radix is unchanged at 4.
2. Planted blur on `lost`: SA 0.50 and 0.53, merged back, radix unchanged.
3. Planted sharp split on `lost`: SA 1 and 1, stayed apart, radix 4 → 5.
4. Determinism: byte-identical reports.
5. Blindness: clean scan, and the broken build was caught.

**Radix: 4**

| Digit | Members | Share of challenges (95% CI) |
|---|---|---|
| `lost` | lost | 73.7% (70.3–76.8) |
| `no_decision/passed/safe/tied/won` | safe, won, passed, tied, no_decision | 41.2% (37.4–45.0) |
| `sat_out` | sat_out | 16.1% (13.0–19.2) |
| `refused` | refused | 15.6% (12.9–18.6) |

**How the second digit formed:**
- `won`/`safe` merged on the test (SA 0.63, below 0.80).
- `passed`, `tied` and `no_decision` were too rare to test, so each merged toward its fold target (the untestable rule).
- Nothing was under the bar, so there were no folds. The no-fold run therefore also gives radix 4.

**Stability** (2,000 episode resamples, reported only): radix 4 in 71.2% of resamples, 5 in 17.9%, 3 in 7.8%, 6 in 2.7%, 2 in 0.3%, 7 in 0.2%.

**Absent:** `failed` and `other` (zero rows in the first collection).

A scan of every file in `real-run/` finds no Joker names. The report is pooled only.
