# Phase 2b addendum 3: after exploration, before confirmation

*Committed 2026-12-01, before confirm mode runs. Kham approved m = 4 as the primary Holm rule. Written after explore mode (commit 44953fb) read the exploration half only. The confirmation half has not been run or looked at.*

## What explore mode showed (Measured, exploration half, descriptive only)

- 144 exploration episodes: **113 seat-eligible, 31 ineligible.** All 31 are post-Gatto episodes with only **3 Jokers** (S9E20 onward). Guest-filled episodes are rare. So the seat-level tests (T1, T4, tapes) cover Seasons 1–9 plus a few guest episodes. Seasons 10 and 12 have no eligible exploration episodes at all. This follows the addendum 2 rule as written. It is recorded here because it narrows what "seat" means in practice.
- **Missing digits are a large share:** 73–102 per seat, out of roughly 290 rows per seat.
- **Balance point b** (Murr, seat B): R 0.105, N 0.309, S 0.109, L 0.477 (n = 220 digits).
- **Distance from b:** Vulcano (D) 0.037, Quinn (C) 0.105, seat G 0.112. Vulcano's L share (0.515) is above Murr's. Quinn's and seat G's L shares (0.403 each) are below it.
- **Per-season TVDs** are 0.05–0.27 for Seasons 1–9 and larger for Seasons 11, 13 and British Invasion. Those seasons have 2–5 digits per seat, so their per-season numbers are noise and are not read as findings.

## Exploration hypotheses (named now, checked in confirmation)

These are descriptive companions. They are **not** added to Holm, and T1–T4 stay the only confirmatory tests.

- **H-A (pairing).** In the confirmation half, Vulcano's distribution is closer to Murr's than Quinn's and seat G's are: TVD(D, b) < TVD(C, b) and TVD(D, b) < TVD(G, b), with b taken from the explore file.
- **H-B (direction).** In the confirmation half, Murr's and Vulcano's L shares are both higher than Quinn's and seat G's.

A rough scale check: at about 200 digits per seat, one standard error of a share is about 0.035, and of a gap between two seats about 0.05. So the exploration L gap (0.074) is about 1.5 SE. They may well be noise, and confirmation decides. If either hypothesis fails, it is reported as failed.

## Decisions owed by the audit (settled here, before confirm)

1. **Holm when a test is undefined.** *Primary:* Holm over all four tests, as the prereg says ("across T1–T4"). An undefined test enters as p = 1 and is never significant. *Also reported:* Neon's rule (m = number of defined tests). If the two rules disagree on any verdict, both verdicts are stated.
2. **T3 null draws with an empty group** are skipped and counted (`undefined_null_draws`), as built. The count is reported beside T3's p.
3. **Ties** in `null ≥ observed` use exact floating-point `>=`, as built, in both the pipeline and the recompute.
4. **Confirmation imbalance descriptives** (addendum 2, item 9) and the H-A/H-B checks come from one small script, `analysis/phase2b/describe-confirm.js`. It reads only `confirm-report.json`, the explore file and the confirmation half. It is committed and audited before it runs, and it runs only after confirm mode.

— Kehai Interim, approved by Kham
