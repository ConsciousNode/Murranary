# Phase 2a Radix Report

Generated programmatically from `radix-report.json`. All figures are pooled across anonymized row keys.

## Summary

- **Radix:** 4
- **Machine:** a machine the pun never imagined
- **Denominator challenges (first collection):** 704
- **Counted rows (first collection):** 1883
- **Codebook failure (`other` >= 1.00%):** NO (0/704 challenges, 0.00%)

## Surviving Digits

| Digit | Members | Challenges | Challenge Share | 95% CI (Challenges) | Rows | Row Share | 95% CI (Rows) |
|---|---|---:|---:|---|---:|---:|---|
| `lost` | `lost` | 519 | 73.72% | [70.30%, 76.82%] | 848 | 45.03% | [42.26%, 47.86%] |
| `no_decision/passed/safe/tied/won` | `tied`, `no_decision`, `won`, `passed`, `safe` | 290 | 41.19% | [37.41%, 44.98%] | 693 | 36.80% | [33.91%, 39.80%] |
| `sat_out` | `sat_out` | 113 | 16.05% | [12.97%, 19.16%] | 203 | 10.78% | [8.86%, 12.69%] |
| `refused` | `refused` | 110 | 15.63% | [12.94%, 18.57%] | 139 | 7.38% | [5.95%, 9.01%] |

## Step 1: Row Counts and Derivation

| Metric | First Collection | Re-collection |
|---|---:|---:|
| Episodes | 287 | 39 |
| Challenges | 706 | 100 |
| Raw rows | 2712 | 384 |
| Missing (`not_stated`) rows | 829 | 105 |
| Set-aside (`other`) rows | 0 | 0 |
| Stated `safe` rows | 311 | 29 |
| Derived `safe` rows | 263 | 30 |
| Set-aside rows in Step 3 | 0 | — |

## Step 2: Matching and Merge Log

- **Matched episodes:** 38
- **Unmatched episodes (challenge-count mismatch):** 1
- **Matched rows:** 378
- **Unmatched rows in matched episodes (key mismatch):** 2 (first: 0, re-collection: 2)
- **Overall outcome agreement (before merge):** exact=94.24%, kappa=0.9181 (n=243)
- **Overall outcome agreement (after merge/fold):** exact=97.94%, kappa=0.9680 (n=243)

| Pair | n_ii | n_jj | n_ij | n_ji | N | SA_i | SA_j | Kappa | Testable | Merged | Reason |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| `refused` / `tied` | 11 | 8 | 0 | 0 | 19 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `refused` / `no_decision` | 11 | 1 | 0 | 0 | 12 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `refused` / `sat_out` | 11 | 34 | 0 | 0 | 45 | 1.0000 | 1.0000 | 1.0000 | yes | no | distinct_above_threshold |
| `refused` / `won` | 11 | 6 | 0 | 0 | 17 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `refused` / `lost` | 11 | 114 | 2 | 0 | 127 | 0.9167 | 0.9913 | 0.9080 | yes | no | distinct_above_threshold |
| `refused` / `passed` | 11 | 7 | 0 | 0 | 18 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `refused` / `safe` | 11 | 48 | 0 | 0 | 59 | 1.0000 | 1.0000 | 1.0000 | yes | no | distinct_above_threshold |
| `tied` / `no_decision` | 8 | 1 | 0 | 0 | 9 | 1.0000 | 1.0000 | 1.0000 | no | yes | untestable_fold_target_merge |
| `tied` / `sat_out` | 8 | 34 | 0 | 0 | 42 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `tied` / `won` | 8 | 6 | 0 | 0 | 14 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `tied` / `lost` | 8 | 114 | 0 | 0 | 122 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `tied` / `passed` | 8 | 7 | 0 | 0 | 15 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `tied` / `safe` | 8 | 48 | 0 | 0 | 56 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `no_decision` / `sat_out` | 1 | 34 | 3 | 0 | 38 | 0.4000 | 0.9577 | 0.3736 | no | no | untestable_no_merge |
| `no_decision` / `won` | 1 | 6 | 0 | 0 | 7 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `no_decision` / `lost` | 1 | 114 | 0 | 0 | 115 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `no_decision` / `passed` | 1 | 7 | 0 | 0 | 8 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `no_decision` / `safe` | 1 | 48 | 0 | 0 | 49 | 1.0000 | 1.0000 | 1.0000 | no | yes | untestable_fold_target_merge |
| `sat_out` / `won` | 34 | 6 | 0 | 0 | 40 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `sat_out` / `lost` | 34 | 114 | 0 | 0 | 148 | 1.0000 | 1.0000 | 1.0000 | yes | no | distinct_above_threshold |
| `sat_out` / `passed` | 34 | 7 | 0 | 0 | 41 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `sat_out` / `safe` | 34 | 48 | 0 | 0 | 82 | 1.0000 | 1.0000 | 1.0000 | yes | no | distinct_above_threshold |
| `won` / `lost` | 6 | 114 | 0 | 0 | 120 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `won` / `passed` | 6 | 7 | 0 | 1 | 14 | 0.9231 | 0.9333 | 0.8571 | no | yes | untestable_fold_target_merge |
| `won` / `safe` | 6 | 48 | 0 | 7 | 61 | 0.6316 | 0.9320 | 0.5743 | yes | yes | blurred_below_threshold |
| `lost` / `passed` | 114 | 7 | 0 | 0 | 121 | 1.0000 | 1.0000 | 1.0000 | no | no | untestable_no_merge |
| `lost` / `safe` | 114 | 48 | 0 | 0 | 162 | 1.0000 | 1.0000 | 1.0000 | yes | no | distinct_above_threshold |
| `passed` / `safe` | 7 | 48 | 0 | 1 | 56 | 0.9333 | 0.9897 | 0.9231 | no | yes | untestable_fold_target_merge |

## Step 3: Fold Log and Absent Outcomes

- **Absent outcomes (zero rows in first collection):** `failed`

No folds or set-asides occurred in Step 3.

## Stability Run (Episode-Cluster Bootstrap)

- **Resamples:** 2000 (seed 20261129)

| Radix | Count | Proportion |
|---:|---:|---:|
| 2 | 6 | 0.30% |
| 3 | 156 | 7.80% |
| 4 | 1424 | 71.20% |
| 5 | 357 | 17.85% |
| 6 | 53 | 2.65% |
| 7 | 4 | 0.20% |

## No-Fold Sensitivity Run

- **No-fold radix:** 4
- **Set-aside groups:** none
- **Comparison:** Official and no-fold radixes are identical.

## Provenance

- **Code SHA-256:** `ac00ffb61e1bb41db149e2d7f380b4e4cc71e6d5d22bbdf1adbcc953483c297d`
- **First collection input (`results_british_invasion.json`) SHA-256:** `0d8bf84a37b18dab9766d3a3a844d7f3f006e9631f6e39225114ccc09d70aa9f`
- **First collection input (`results_s03.json`) SHA-256:** `7636a6e306acfb42bbb51fc390411274ea935428bfb492c03baa6a8c0566e2d2`
- **First collection input (`results_s04.json`) SHA-256:** `99965a7640a14509b613967af9343f48986ef7fdb20f41f0742b7bb5440472c4`
- **First collection input (`results_s05.json`) SHA-256:** `3b530553f713bd310fb62ed5b5273b52ff143190114afb4c475510669b031b80`
- **First collection input (`results_s06.json`) SHA-256:** `5ed0d1d280e05d4925559b9e61f82a3119c2e8333046b1417d926cc4c114d007`
- **First collection input (`results_s07.json`) SHA-256:** `3d0c008c3fbd006af6998c978c16e6a6d8ed91b5b52b7e356640533ef52561a3`
- **First collection input (`results_s08.json`) SHA-256:** `e68114d9c9c8446f4f18642f2ff2adb3b1eba15ea8747d38b86a41f93903a2b3`
- **First collection input (`results_s09.json`) SHA-256:** `94995d8252a989d6b8d22f2194178cf6a2ccbd9351882e64be02e2200f52c4a2`
- **First collection input (`results_s10.json`) SHA-256:** `e2d9b4655114ea314279109ac3f0870341ff6576a8ac834681c9d5e9d484d98d`
- **First collection input (`results_s11.json`) SHA-256:** `8a137de85572adc2f68ce1dd09f5e2c6b373edb467cd330a86b3301687a09842`
- **First collection input (`results_s12.json`) SHA-256:** `f0a04d7c53ff34beacf6dcbc643b8777c22a6047aa0b01d41e35dce769c0a210`
- **First collection input (`results_s13.json`) SHA-256:** `210c927955b58c6f8494b13664bae36da3062aec317080d64834e25c96fd4974`
- **First collection input (`s1 results.json`) SHA-256:** `c91264848ce77fcc3428b684eede6a8d1136c156fbd879c5410bf602ca33dce8`
- **First collection input (`s2 results.json`) SHA-256:** `42f480aa6c58cbf3d7d92e9cde2890ce05977920db5422b1657677e241179209`
- **Re-collection input (`results.json`) SHA-256:** `6a936a630300f3dcdc2cfb501e02992c65c818589ee1a830660be9db0ee5e610`
