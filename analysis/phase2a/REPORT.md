# Phase 2a Radix Pipeline — Build and Test Report

**Measured:** Generated programmatically from `test-results.json` on Node `v18.20.4` with zero external npm dependencies. No real collection data was attached or inspected; all tests ran on synthetic data.

## Deliverables Built

| File | Purpose | SHA-256 |
|---|---|---|
| `radix.js` | Steps 1–4 radix procedure, JSON/Markdown/JSONL outputs, and 5 preregistered control functions | `ac00ffb61e1bb41db149e2d7f380b4e4cc71e6d5d22bbdf1adbcc953483c297d` |
| `synth.js` | Seeded synthetic data generator matching the `data-collection/PROMPT.md` schema | `1414569a91f01ac7179e33d5b63e4f888df85ed2a37bea85fe39e0047a81cc2e` |
| `test.js` | Automated test runner for synthetic tests S1–S4, controls C1–C5, and pipeline checks P1–P5 | `ca777b49e775ada41cc5eb859e62276d7521ce7cae0995b7d99cf869425366e2` |

## Preregistered Constants and Implementation Details

- **Measured:** Fixed constants in `radix.js`: merge threshold SA = `0.80`, minimum matched rows per outcome = `10`, real-digit bar b = `1.00%`, episode-cluster bootstrap resamples = `2000`, bootstrap seed = `20261129`, percentile CI = `95%`.
- **Measured:** Row key is `sha256(salt || episodeKey || challengeIndex || participantName)` with fixed salt `phase2a-radix-v1-salt-20261129`; Step 1 strips all participant/seat fields before entering the blind zone (Steps 2–4 and report rendering).
- **Measured:** Derived `safe` is applied in Step 1 to both first collection and re-collection on `single_loser`, `scored`, and `team` challenges when a named loser (`lost`) is present and another participant is recorded as `not_stated`; stated and derived `safe` counts are tracked separately.
- **Measured:** Episode keying uses `S<season>E<episode>` with `British Invasion` keyed by title (`title:British Invasion`). Duplicate episodes across input files are deduplicated when canonically identical and refused with an error when non-identical.
- **Measured:** Shares, the 1% bar, fold chains, and the radix are computed on the first collection only; re-collection is used only in Step 2 for pairwise specific agreement and unweighted Cohen's kappa.
- **Measured:** Zero breakdowns, counts, or statistics by Joker or seat exist anywhere in `radix.js`, `synth.js`, `test.js`, or generated reports.
- **Hypothesis:** When run on the real collections, the pipeline and its five exported control functions will execute without modification, provided the input files conform to the `data-collection/PROMPT.md` schema.

## Test Output Summary

**Measured:** `14/14` tests passed, `0` failed.

| ID | Test | Status | Duration (ms) | Key Measured Output |
|---|---|---|---:|---|
| S1 | Recovery (4 well-separated outcomes + 5th at 0.3% of challenges with fold target) | PASS | 604 | `radix=4; denominatorChallenges=4000; refusedShare=0.003; foldStep=refused -> failed => failed/refused` |
| S2 | A blurred pair merges (40% random label swap between collections) | PASS | 122 | `saI=0.5323; saJ=0.6152; kappa=0.1518; merged=true; radix=3` |
| S3 | A sharp pair stays apart (identical recording in both collections) | PASS | 103 | `saI=1; saJ=1; kappa=1; merged=false; radix=3` |
| S4 | Untestable (5 matched rows: merges with fold target; stays unmerged without fold target) | PASS | 22 | `refusedFailed={"countIEither":5,"testable":false,"merged":true,"reason":"untestable_fold_target_merge"}; satOutPairsCount=4; satOutAllUntestableUnmerged=true; radix=4` |
| C1 | Control 1: The bizarre episode (radix unchanged; small-N detection verified) | PASS | 129 | `chosenEpisodeKey=S4E2; chosenEpisodeShare=0.0067; baselineRadix=4; modifiedRadix=4; smallNFlagged=true` |
| C2 | Control 2: The planted blur (split merges back, radix unchanged) | PASS | 106 | `targetX=passed; saA=0.5114; saB=0.4961; baselineRadix=4; modifiedRadix=4` |
| C3 | Control 3: The planted sharp split (SA=1, stays apart, radix + 1) | PASS | 105 | `targetX=passed; saA=1; saB=1; baselineRadix=4; modifiedRadix=5` |
| C4 | Control 4: Determinism (two full 2,000-resample runs give byte-identical reports) | PASS | 576 | `reportJsonSha256=1084e8f20f93d3d633c870a7f915de2383ca436ef48cfcdec6df8f95cc9c3028; reportMarkdownSha256=982e7213c66ff3254202c69a1c47c4f891333026718a61900af2bc7ddae2a134; resultsJsonlSha256=2c47f7b33c9e221c1637492301395764745b085c0b4a32473c019047822d5f85` |
| C5 | Control 5: Blindness (static scan passes clean radix.js and catches deliberately broken build) | PASS | 4 | `cleanViolationsCount=0; brokenViolationsCaught=2` |
| P1 | Embedded codebook matches CODEBOOK.md table (names, order, fold targets) | PASS | 1 | `entriesChecked=10; outcomesOrder=["refused","tied","no_decision","sat_out","won","lost","passed","failed","safe","other"]` |
| P2 | Duplicate episodes: identical copies deduplicated; non-identical copies refused | PASS | 1 | `identicalDeduplicatedCount=5; conflictingDuplicateRefused=true` |
| P3 | Specific agreement & unweighted kappa checked against hand-computed 2x2 tables | PASS | 1 | `tableA={"saI":0.8,"saJ":0.8,"kappa":0.6}; tableB={"saI":0.909091,"saJ":0.998989,"kappa":0.90808}; tableC={"saI":0.857143,"saJ":0.5}; tableD={"saI":1,"saJ":1,"kappa":1}` |
| P4 | Derived safe, British Invasion keying, unmatched episodes & unmatched rows | PASS | 39 | `britishInvasionKey=title:British Invasion; derivedSafeFirst=1; derivedSafeRecol=1; unmatchedEpisodes=2; unmatchedRowsKeyMismatchTotal=6` |
| P5 | CLI end-to-end produces radix-report.json, radix-report.md, and results.jsonl with hashes | PASS | 307 | `radix=3; codeSha256Prefix=ac00ffb61e1b; filesVerified=["radix-report.json","radix-report.md","results.jsonl"]` |

## Verification Notes by Suite

- **Measured (S1 Recovery):** On `4000` challenges with 4 well-separated outcomes and `refused` planted at `0.30%` of challenges, the recovered radix was `4` and the fold log recorded `refused -> failed => failed/refused`.
- **Measured (S2 Blurred Pair):** At a 40% random swap rate between `failed` and `refused`, pairwise specific agreements were `SA_i=0.5323`, `SA_j=0.6152` (kappa=`0.1518`), merged=`true`, resulting radix=`3`.
- **Measured (S3 Sharp Pair):** Identically recorded `passed` and `lost` yielded `SA_i=1`, `SA_j=1` (kappa=`1`), merged=`false`, resulting radix=`3`.
- **Measured (S4 Untestable):** With `5` matched rows, `refused` (fold target `failed`) was untestable and merged (`untestable_fold_target_merge`); `sat_out` (no fold target) stayed unmerged across all `4` pairs (`allUntestableUnmerged=true`).
- **Measured (C1 Bizarre Episode):** Planting `planted_rare` in episode `S4E2` (share `0.67%`) left radix unchanged (`4 -> 4`); on a small 10-episode synthetic set, `singleEpisodeCanClearBar=true` was flagged as required.
- **Measured (C2 Planted Blur):** Splitting largest single digit `passed` independently at random gave `SA_a=0.5114`, `SA_b=0.4961`, merged back, and left radix unchanged (`4 -> 4`).
- **Measured (C3 Planted Sharp Split):** Splitting `passed` by row-key hash gave `SA_a=1`, `SA_b=1`, stayed apart, and increased radix by 1 (`4 -> 5`).
- **Measured (C4 Determinism):** Two full 2,000-resample runs produced byte-identical `radix-report.json` (`1084e8f20f93d3d633c870a7f915de2383ca436ef48cfcdec6df8f95cc9c3028`), `radix-report.md` (`982e7213c66ff3254202c69a1c47c4f891333026718a61900af2bc7ddae2a134`), and `results.jsonl` (`2c47f7b33c9e221c1637492301395764745b085c0b4a32473c019047822d5f85`).
- **Measured (C5 Blindness):** Static scan found `0` violations in `radix.js` after Step 1 and caught `2` violation(s) on a deliberately broken build.
- **Measured (P1–P5 Pipeline Checks):** Embedded codebook matched all `10` rows of `CODEBOOK.md`; duplicate episode refusal=`true`; 4 hand-computed 2x2 SA/kappa tables matched exactly; British Invasion key=`title:British Invasion`, derived `safe` rows=`1` (first) / `1` (re-collection), unmatched episodes=`2`, unmatched key-mismatch rows=`6`; CLI output files verified (`radix-report.json, radix-report.md, results.jsonl`).

## Usage on Real Collections

**Measured:** Exercised via CLI test P5:

```bash
node radix.js --first path/to/first1.json --first path/to/first2.json --recol path/to/recollection.json --out path/to/out_dir
```

**Measured:** All five preregistered controls are exported from `radix.js` (`runControlBizarreEpisode`, `runControlPlantedBlur`, `runControlPlantedSharpSplit`, `runControlDeterminism`, `runControlBlindness`) and accept arbitrary collection inputs.
