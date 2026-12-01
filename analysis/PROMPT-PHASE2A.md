# Phase 2a: build the radix pipeline

*Sent as written. Attach: `PREREGISTRATION.md`, `CODEBOOK.md`, `data-collection/PROMPT.md` (for the `results.json` schema only). **No real data is attached:** you build and test on synthetic data. We run the finished pipeline on the real collections ourselves.*

---

Build the Phase 2a radix procedure **exactly as `PREREGISTRATION.md` specifies** ("Phase 2a — The radix procedure", "Controls", "Statistics and provenance"). That file is binding. Where this prompt settles something it leaves open, this prompt says so.

Studio rules: zero-dependency JavaScript runnable with Node (no npm packages); deterministic; every number written by a script.

## Inputs (at run time, not now)

- **First collection:** one or more `results.json` files in the schema of `data-collection/PROMPT.md`. Episodes are keyed by (season, episode), with British Invasion keyed by its title. If the same episode appears in more than one file, the copies must be identical: refuse to run otherwise, then use it once.
- **Re-collection:** the same schema, covering a subset of episodes.
- `CODEBOOK.md`'s outcome list, order and fold targets, embedded as data and checked against the attached file's table by a test.

## What to build

1. `radix.js`: the whole procedure, Steps 1–4. Its outputs are:
   - `radix-report.json`;
   - `radix-report.md`, generated from the JSON (no hand-typed numbers);
   - `results.jsonl`, with code and input sha256.
2. `synth.js`: a synthetic data generator in the same schema. Its parameters are the number of episodes, challenges per episode, Jokers, the outcome frequencies, which pairs are blurred between the two collections, and the missing rate. Seeded.
3. `test.js`: every control and test below.
4. `REPORT.md`: what was built, and the test output. Label every statement **Measured:** or **Hypothesis:**.

## Settled here (where the preregistration leaves room)

- **The row key** is sha256(salt ‖ episode key ‖ challenge index ‖ Joker name). The salt is a fixed constant written in the code, so runs are deterministic. After Step 1, nothing may read a Joker name, guest name or seat.
- **Matching:** a row is matched if both collections have the same row key. An episode whose two collections have different challenge counts is unmatched, and so are all its rows. Count and report unmatched episodes, and also rows unmatched because a Joker's name differs between the collections.
- **Shares, the bar, folds and the radix** are computed on the **first collection only**. The re-collection is used **only** for the merge test in Step 2. The derived `safe` is applied to both, as Step 1 says.
- **Outcomes with zero rows** in the first collection are not groups. They are listed as absent.
- **Which pairs are tested:** every pair of outcomes present in the first collection. An untestable pair (fewer than 10 rows of either outcome in its matched table) does not merge, **except** an outcome paired with its own fold target, which merges if untestable (as the preregistration says). Report every pair either way.
- **A group's fold target** is the fold target of its most frequent member (ties go to codebook order), and it points to the group that holds that outcome. A root (`lost`, `safe`, `sat_out`) or `other` has no target. A group under the bar with no target left is set aside.
- **CIs:** episode-cluster bootstrap, 2,000 resamples, seed 20261129, 95% percentile.
- **Stability and the no-fold run:** exactly as the preregistration says, reported only.

## Controls and tests (all delivered, all run by `test.js`)

**On the synthetic data, with known truth:**
- **S1. Recovery.** Generate data with 4 well-separated outcomes above the bar, a 5th outcome at 0.3% of challenges with a fold target, and no blurred pairs. The radix must be 4, and the fold log must show the rare outcome folding into its target.
- **S2. A blurred pair merges.** Two outcomes whose labels swap at random between the two collections, at a 40% rate, must merge.
- **S3. A sharp pair stays apart.** Two outcomes recorded identically in both collections must not merge.
- **S4. Untestable.** An outcome with 5 matched rows must merge into its fold target. With no fold target, it must stay unmerged and show as untestable in the merge log.

**The five preregistered controls,** written as functions that take any input. We run them again on the real data:
1. The bizarre episode.
2. The planted blur.
3. The planted sharp split.
4. Determinism: two runs give byte-identical reports.
5. Blindness: a static scan finds no read of Joker or seat fields after Step 1. A deliberately broken build that reads one must be caught.

**Pipeline checks:**
- The embedded codebook matches `CODEBOOK.md`'s table: names, order and fold targets.
- Duplicate episodes that aren't identical are refused.
- Specific agreement is computed exactly as defined, checked against hand-computed 2×2 tables in the test.

## Forbidden

- Any breakdown, count or statistic by Joker or seat, anywhere in code, reports or test output.
- Tuning the bar, the 0.80 threshold, the 10-row rule or any other number. They are fixed in the preregistration.
- Choosing the synthetic parameters so the real data "looks right". You have no real data, and the synthetic tests only check that the instrument works.
- Predicting or describing the real radix anywhere.

If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never weaken a test to make it pass. Do not describe anything as working unless a test exercises it.
