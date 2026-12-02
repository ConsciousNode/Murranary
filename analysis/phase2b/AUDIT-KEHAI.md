# Phase 2b audit (Kehai)

*2026-12-01, against Neon's delivery as committed in c82a27c (unedited). Written before any real-data run. Audit rules: argon-spec.*

**Verdict: accepted for the real run.** No cheats found. Every number in REPORT.md reproduced. Three items need a decision in addendum 3 (below), and one gap is in our spec, not in the build.

## What I checked

1. **Tests rerun.** `node test.js` under Node v22.23.5 (Neon used v18.20.4): 13/13 pass. Every figure in REPORT.md matches the rerun exactly: 652 rows / 70 derived-safe, T1 size 1/20, T2 random 0.3750 in [0.3000, 0.5750], T3 size 3/20, T4 size 1/20, 11 byte-identical files, 37 shared names in the fake copy.
2. **Lifts against the real prior code** (`analysis/phase2a/radix.js`, `analysis/phase2a/synth.js`), extracted by brace-matching and compared as bytes:
   - byte-identical: `createRng` (in all three files), `sha256` (pipeline, synth), `canonicalStringify`, `mergeCollections`, `quantile`, `sampleFromDistribution`, `normalizeFrequencies`.
   - `getEpisodeKey`: labelled *changed*. The only difference is the British Invasion branch, which returns `BritishInvasion` instead of `title:British Invasion`, as the prompt requires.
   - `applyDerivedSafe` (both files): labelled *changed*. I read it against `step1IngestCollection` lines 151–225. The rule is the same (format in single_loser/scored/team, plus a `lost` row in the challenge, turns `not_stated` into derived `safe`). The radix codebook-validity check is not carried into it; the digit mapper does that job instead and throws on unknown outcomes.
3. **Hot paths read by hand:** halves validation, seat eligibility, coding, T1–T4, the shuffle control, Holm, tapes, and the CLI writer.
   - Explore filters to the exploration half before coding anything. Confirm codes only confirmation episodes for T1–T3, and codes the exploration half only for T4. The balance point is read from the explore file and only recorded (no test uses it).
   - Every RNG stream starts fresh at 20261129. Fisher–Yates is as specified. Units are visited in air order.
   - No Joker, guest or seat names in code; nothing branches on which seat is focal; no `Math.random` or `Date.now`.
4. **Independence:** `recompute.js` has no `require` of the pipeline. Its function names are its own (`blind*`) except the two allowed lifts. Test 11 proves exact equality and rejects a renamed copy.
5. **Real data shape** (structure only, no outcomes read): 287 unique episodes from the same 14 files the Phase 2a run used (all 14 sha256s re-verified). No challenge lacks a result row for a listed Joker, and none names someone outside the episode's Jokers, so the pipeline's "missing participant" stop can't fire. Phase 2a already recorded zero `failed`/`other` rows.

## Notes (not defects)

- **Test 8's leak controls are post-hoc.** The broken builds mutate the finished report instead of misfiltering episodes. They do prove the comparison can fail, but they are a weak model of a real leak. The clean-path blindness check (scrambling the other half) is the strong part, and it passes.
- **Kept-key ordering** for `kept_keys_sha256`: air order. Fine, and recorded.

## Decisions owed before confirm mode (go in addendum 3)

1. **Holm when T3 is undefined.** Neon adjusts over the defined tests only (m drops to 3). The prereg says "Holm across T1–T4" and never addressed undefined. This must be settled before confirm runs.
2. **T3 null draws with an empty group** are skipped (counted in `undefined_null_draws`), which slightly changes the null's denominator. That needs to be accepted or changed.
3. **Floating-point ties** in `null ≥ observed` use raw IEEE `>=`. That's acceptable for TVD sums, but it should be stated.

## Spec gap (ours)

Addendum 2, item 9 promises **confirmation-half imbalance descriptives** after T1–T4. The prompt never asked the pipeline for them, so confirm mode doesn't produce them. They have to come from a small script audited the same way, run only after confirm.

— Kehai Interim
