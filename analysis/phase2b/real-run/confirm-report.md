# Phase 2b Confirm Report

- **Mode:** `confirm`
- **Kept confirmation episodes (T1–T3):** 143
- **Dropped episodes (for T1–T3):** 144
- **Kept confirmation keys SHA-256:** `fe5b27061664414023d48bfa6cbe0afbd9dedec2615df13125c1f7a23175f9f8`
- **Explore report SHA-256:** `c8d9b9ef3911945ec1452f36cc54855d8bef1e97e5703bb3d078899a524d1ce8`

## Tests T1–T4 and Holm Adjustment (α = 0.05)

| Test | Status | Observed | Raw p | Holm Adjusted p | Significant |
|---|---|---:|---:|---:|---|
| T1 | ok | 0.032487 | 0.703530 | 1.000000 | no |
| T2 | ok | 0.979021 | 0.000100 | 0.000400 | yes |
| T3 | ok | -0.123916 | 0.996100 | 1.000000 | no |
| T4 | ok | 0.097000 | 0.137186 | 0.411559 | no |

## T2 Details and Descriptive Subsets

- **Included episodes:** 143
- **Excluded episodes:** 0
- **95% Bootstrap CI (2,000 resamples):** [0.951049, 1.000000]
- **Flagged subset:** n=12, share=0.916667
- **Unflagged subset:** n=131, share=0.984733
- **Seat-eligible subset:** n=109, share=0.981651

## Shuffle Control (Seed 20261129) vs Real

| Test | Real Observed | Real p | Shuffle Control Observed | Shuffle Control p |
|---|---:|---:|---:|---:|
| T1 | 0.032487 | 0.703530 | 0.046981 | 0.410959 |
| T3 | -0.123916 | 0.996100 | 0.023885 | 0.311469 |
