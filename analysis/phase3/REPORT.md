# Phase 3 Tape Runner Report

## What Was Built

- **Measured:** Built zero-dependency Node tool `runner.js` (sha256 `3789647d4eeeb2dda746335ea78db5f8d98d96d65f7cdc060a6d980d9fada940`) implementing Step 1 (tape verification against merged collections), Step 2 (seat-eligible episode challenge-count shapes in air order), Step 3 (front zero-padding to a multiple of 4, 4-digit word splitting, and register partitioning with partial last register and unused-word reporting), Step 4 (mark counting for digits 0 and 3, 4-bit argmax mask with bit weights 8/4/2/1 and all-zero tie mask 15, two-digit base-4 mask encoding, per-position appearance counts, multi-bit mask counts, and output SHA-256), and both Shuffled and Random controls from fresh seed 20261129 streams.
- **Measured:** Built independent second implementation `recompute.js` (sha256 `c6e41bd42da7340b2c69b1c95e5f7d7e34ad822e47618fbb32d124ec3a5a0097`) implementing Steps 3 and 4 from a tape string and shapes list with 0 local `require` calls and 0 shared function names with `runner.js` (29 functions in `runner.js`, 8 functions in `recompute.js`).
- **Measured:** Built synthetic test suite `test.js` (sha256 `55fd423f08b8381077494e7880013fff588b09ffc05acc7a2fcbc8c6adabfcf8`) and documentation/synthetic-run generator `build_docs.js`, verified against attached `pipeline.js` (sha256 `99ec7039d55521b614a1f8cfa1498300f3446a425323e667a973aef9c8f79aff`) and `synth.js` (sha256 `52c3485da86bc3237f5b2b0498188486875d4224b9d491d2cae675257dc600d9`).
- **Measured:** Inlined 14 unchanged functions from `pipeline.js` into `runner.js` and documented all 14 lifts in `LIFTS.md` (sha256 `b4922d0545b3865ff9353c963508ca0337c387e9aa8ca382dd36d324ff911037`).
- **Measured:** Generated synthetic-only run artifacts `run-report.json` (sha256 `5b6e844f33695cb7f54d575d08ee8c933a9f50ed0be7d3e89237261f69bea99b`), `run-report.md` (sha256 `0c2995f798c9ae5cb1a7db6459cf344530aab9e1bd9f3932169218e39fc0475d`), and `results.jsonl` (sha256 `11bc58ff2e21a11026d0f53e04b38775450cff279139c1dc25de5811dadabe6e`) from a synthetic collection with 77 seat-eligible episodes and 308 total shape words across 4 seats plus 2 controls.
- **Measured:** No real data was attached, accessed, predicted, ranked, or interpreted.

## What the Tests Exercise

- **Measured:** `node test.js` executed 10 tests and passed 10/10.
- **Measured:** Test 1 (Lifts) verified attached `pipeline.js` sha256 `99ec7039d55521b614a1f8cfa1498300f3446a425323e667a973aef9c8f79aff` and confirmed all 14 functions marked `unchanged` in `runner.js` are byte-identical to their source definitions in `pipeline.js` (0 changed lifts).
- **Measured:** Test 2 (Tape verification) confirmed Step 1 passes on a synthetic collection processed by `pipeline.js --mode tapes` (22 eligible episodes, 4 seats) and verified 5 refusal cases (changed digit with/without updated hash, removed digit with/without updated hash, and tampered hash only), each naming the offending seat.
- **Measured:** Test 3 (Shapes) compared `runner.js` shapes against a `pipeline.js` `codeEpisode` / `evaluateSeatEligibility` oracle on synthetic data containing 22 eligible episodes, 3 ineligible episodes, and 29 challenges with missing marks (68 total shape words).
- **Measured:** Test 4 (Padding and words) checked 3 cases: `"123"` -> `"0123"` (1 word), `"01230123"` (2 words, 0 padding), and length-5 tape (3 leading zeros).
- **Measured:** Test 5 (REDUCE by hand) verified 10 hand-built register assertions covering single winner, two-way tie, all-four zero-mark tie (15), 0 and 3 both counting, 1 and 2 ignored, partial last register execution, and unused-word reporting when shapes run out first.
- **Measured:** Test 6 (Masks) verified base-4 encodings 8->20, 15->33, 5->11 on both `runner.js` and `recompute.js`.
- **Measured:** Test 7 (Controls) verified on a synthetic focal tape of length 56 that the Shuffled control preserves exact digit counts, both Shuffled and Random controls reproduce identically from fresh seed 20261129 streams, and a shuffle using seed 20261130 is caught.
- **Measured:** Test 8 (Positive controls) verified that 3/3 mutants (counting only 3 as a mark, padding at the end, and dropping the partial last register) fail the exact assertions from Tests 4–6.
- **Measured:** Test 9 (Blind recompute) verified exact field-by-field agreement between `recompute.js` and `runner.js` across 6 synthetic tapes (all seats plus both controls), confirmed the mechanical independence check passes on `recompute.js` (0 disallowed shared function names), and confirmed a copy of `runner.js` renamed to `recompute.js` fails the check (28 disallowed shared function names).
- **Measured:** Test 10 (Determinism) ran `runner.js` twice via CLI on a two-file split collection (exercising `mergeCollections`) and confirmed byte-identical `run-report.json`, `run-report.md`, and `results.jsonl` across both runs (3 files verified).

## Items Not Defined in the Prompt

- **Measured:** The prompt does not specify behavior for an eligible episode with 0 challenges (`n_k = 0`); in both `runner.js` and `recompute.js`, a 0-word register encountered while words remain evaluates with 0 marks per position and outputs mask 15, though no test exercises `n_k = 0`.
- **Measured:** The prompt does not specify behavior for an empty tape string (`""`); both implementations pad 0 zeros, emit 0 masks, and hash `""`, though no test exercises `""`.
- **Measured:** The prompt does not fix CLI flag names or JSON schema keys for `run-report.json`; `runner.js` uses `--collection` (repeatable), `--seats`, `--tapes-report`, and `--out`, stores seat outputs under `seat_tapes` and controls under `controls`, and appends one line per invocation to `results.jsonl`.
- **Hypothesis:** When run by the studio on real `results.json`, `seats.json`, and `tapes-report.json` files conforming to the `data-collection/PROMPT.md` and `pipeline.js --mode tapes` schemas, `runner.js` will verify all seat tapes and produce deterministic reports matching `recompute.js`.
