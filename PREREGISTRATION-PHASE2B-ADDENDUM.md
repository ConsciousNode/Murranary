# Phase 2b addendum 1: what "balanced" means in Balanced Murranary

*Committed 2026-12-01, before any exploration-half or confirmation-half analysis. Kham's definition, recorded as he gave it.*

> "Balanced in the case of Balanced James S Murranary is actually redefined to be whatever Murr's baseline is is balance, because Balanced Murranary isn't based on any existing system it is defined entirely by the data we gather about Murr" — Kham, 2026-12-01

## Both meanings stand, side by side

- **The number-system sense** (`PREREGISTRATION-PHASE2B.md`): unchanged. Radix 4 can't have a digit set symmetric around zero, so Murranary is not balanced in that sense.
- **The Murranary sense (this addendum): balance *is* Murr's baseline.**
  - The baseline is Murray's digit distribution over R/N/S/L, missing excluded.
  - A digit stream is balanced to the degree that it matches that baseline.
  - The balance point is defined by the data, not borrowed from an existing system.

The line "Calling anything 'balanced'" in `PREREGISTRATION-PHASE2B.md` is superseded for this sense only. "Balanced" may be used, provided it always means "measured against Murr's baseline".

## How the definition is used

- **The balance point:** Murr's baseline, estimated on the **exploration half**.
- **The balanced representation:** every reading is reported as its deviation from the balance point, digit by digit (observed share minus baseline share). Murr's own record sits at zero by construction. Other seats, seasons and the punishment rows are measured as **imbalance**: the total variation distance from Murr's baseline.
- This is a reference frame, not a finding. It is always true by definition that Murr is balanced.

## The test this makes possible

The definition can still fail in one way: **Murr's baseline may not be stable.** If it isn't, there is no single balance point to define.

**T4. Is the balance point stable?**
- Statistic: the total variation distance between Murray's digit distribution in the exploration half and in the confirmation half.
- Null: the half labels are exchangeable across Murray's episodes. Permute them, keeping the season stratification, with 10,000 permutations and seed 20261129. One-sided.
- **Stable balance point** if p ≥ 0.05. Otherwise **the balance point drifts**: Balanced Murranary has a moving zero, reported as such together with the per-season baselines.
- Holm correction now runs across T1–T4.

T4 uses Murray's rows from both halves. This is the only test allowed to read the exploration half, because the comparison between the halves is the test itself.

## Carried forward

The Murr Tape is unchanged: raw digits. A balanced tape (the deviations from the balance point, run along in air order) is also published as a descriptive companion. It is not a test.
