# Phase 2b: build the seat arithmetic pipeline

*Sent as written. Attach: `analysis/phase2a/radix.js` (for the lift and the oracle), `analysis/phase2a/synth.js` (generator reference), `CODEBOOK.md`, `data-collection/PROMPT.md` (for the `results.json` schema only). **No real data is attached:** build and test on synthetic data only. We run the finished pipeline on the real collection ourselves.*

---

Build a zero-dependency Node pipeline (no npm packages) that measures digit distributions by seat and runs four fixed permutation tests. Studio rules: deterministic; every number in every report written by a script; code lifted from an attached file is inlined with a provenance comment (`// LIFT: radix.js <function>, unchanged` or `…, changed: <what>`), and every lift is listed in `LIFTS.md`.

This prompt is binding. It fixes every definition; where something is not defined here, say so in REPORT.md instead of choosing.

## Inputs (at run time, not now)

- **The collection:** one or more `results.json` files (schema in `data-collection/PROMPT.md`). Duplicate episodes must be identical (refuse otherwise), then used once. Lift this check from `radix.js`.
- **`halves.json`:** `{ "exploration": [keys], "confirmation": [keys] }`. Episode keys are `S{season}E{episode}`, or `BritishInvasion` for the episode `radix.js` keys as `title:British Invasion`. Verify: each list's sha256 of `keys.join("\n")` must equal the hash passed on the command line (`--sha-exploration`, `--sha-confirmation`), the lists are disjoint, and together they cover the collection exactly. Refuse to run otherwise.
- **`seats.json`:** `{ "seats": ["G","B","C","D"], "regulars": { "G": "<name>", "B": "<name>", "C": "<name>", "D": "<name>" }, "guest_seat": "G", "focal": "<seat>" }`.
- **`flagged.json`:** a list of episode keys to be reported separately in T2.

## Digits

Each row's outcome is first coded exactly as `radix.js` `step1IngestCollection` does, including the derived `safe` rule. **Lift the derived-safe logic, labelled.** Then map:

| Digit | Outcomes | Value |
|---|---|---|
| R | refused | 0 |
| N | no_decision, passed, safe, tied, won | 1 |
| S | sat_out | 2 |
| L | lost | 3 |

`not_stated` is **missing** (written `·`). Any other outcome (`failed`, `other`) stops the run with an error naming the row. No other recoding.

## Seats

An episode is **seat-eligible** if it has exactly 4 Jokers and the regulars of the three non-guest seats are all present. Then:
- Seat G holds G's regular if present.
- Otherwise seat G holds the single Joker who isn't a regular.
- Every other case is ineligible and listed with its reason.

A **word** is one challenge's 4 digits in seat order. A **register** is an episode's words in air order.

**Air order:** season, then episode, then challenge `index`; `BritishInvasion` last.

## Definitions

- **Distribution:** shares of R/N/S/L, missing excluded.
- **TVD(p, q):** ½ Σ |p_d − q_d| over the 4 digits.
- **RNG:** `createRng` from `radix.js` (lift it).
  - Every test and control starts its own fresh stream with seed 20261129.
  - Shuffles are Fisher–Yates: i from n−1 down to 1, j = floor(rng()·(i+1)).
  - Units are visited in air order, so that two independent implementations draw identically.
- **Permutation p-value:** (1 + #{null statistic ≥ observed}) / (1 + 10,000).
- **Holm:** across T1–T4 at α = 0.05. Report raw and adjusted p.

## Modes

Each mode must read only the episodes it is allowed. Filter immediately after loading. Report how many episodes were dropped and the sha256 of the kept key list.

**`--mode explore`** (exploration-half episodes only). Descriptive output; no tests and no p-values:
- each seat's digit counts and distribution;
- the **balance point** b = the focal seat's distribution;
- every other seat's TVD from b, and its per-digit deviation (share − b);
- per season, each seat's TVD from b.

**`--mode confirm`** (confirmation-half episodes only, except T4). Runs T1–T4, Holm, and the shuffle control. The balance point b is read from the `explore` output file (its sha256 is recorded), never recomputed from confirmation data.

**`--mode tapes`** (all episodes). Writes the tapes below.

## Tests (`confirm` mode)

**T1. Focal seat vs the rest.**
- Units: every challenge of the seat-eligible confirmation episodes.
- Statistic: TVD(focal distribution, the pooled distribution of the other three seats).
- Null: in each challenge, shuffle the 4-tuple of digits (missing marks included) across the seats, then recompute. One-sided.

**T2. Punishment as a reduction.**
- Episodes: confirmation episodes with non-empty `punished` and `punishment_basis` ≠ `not_stated`, seat-eligible or not.
  - An episode whose `punished` names someone not among its Jokers is excluded and listed.
- For each episode, A = the set of the episode's Jokers attaining the maximum of (count of L + count of R). Missing rows count for nothing.
- The episode is a **hit** if every punished Joker is in A. Statistic: the share of hits.
- Null: replace `punished` with a uniformly random subset of the same size from the episode's Jokers (one shuffle of the episode's Joker names sorted by code point, take the first k). One-sided.
- CI: episode bootstrap, 2,000 resamples, seed 20261129, 95% percentile.
- Also report the share separately for the `flagged.json` episodes and the rest, and for the seat-eligible episodes only. These are descriptive.

**T3. Carry into the next episode.**
- A pair is (P, X): X's immediately preceding episode, in air order within the same season, among all collection episodes.
  - Used only if both P and X are confirmation episodes and P has a usable punishment record (as in T2).
- Rows: X's non-missing rows of Jokers who appear in both P and X.
- Statistic: P(L | punished in P) − P(L | not punished in P), pooled over pairs.
- Null: in each pair, redraw P's punished set as in T2's null. One-sided, testing for higher.
- If either group is empty, the result is **undefined** and reported as such.

**T4. Is the balance point stable?**
- Units: the seat-eligible episodes of **both** halves, focal-seat digits only.
- Statistic: TVD(focal distribution in exploration, focal distribution in confirmation).
- Null: within each season, shuffle the half labels across that season's eligible episodes, keeping each half's count. `BritishInvasion` is its own season. One-sided.

**Shuffle control.** Re-run T1 and T3 after shuffling digits within each challenge across its Jokers. Use one fresh stream, seed 20261129. Report the results beside the real ones.

## Tapes (`tapes` mode)

For every seat, over the seat-eligible episodes of both halves, in air order:
- The digit string, using the values 0–3. Missing digits are skipped and counted.
- The digit string's length, and its sha256 (characters `0`–`3`, no separators).
- The hexadecimal number: if the length is odd, prepend one `0` digit, then map each pair of base-4 digits to one hex digit (lowercase).
- The **balanced tape:** for k = 1…n, the vector c_k[d] = (count of digit d in the first k) − k·b[d]. Write it as JSONL, using b from the `explore` output.

## Outputs

- One JSON report per mode, and a Markdown report generated from each.
- `results.jsonl`: one line per run, with the mode, code sha256, input sha256s, and the kept-key sha256.
- `REPORT.md`: what was built and what the tests exercise. Label every statement **Measured:** or **Hypothesis:**.

## Second implementation (blind recompute)

`recompute.js` computes T1 and T2 (statistics, p-values and the T2 CI) from the raw `results.json` files and this prompt's definitions.
- It may not `require` the main pipeline or share helper code with it. The RNG and the derived-safe rule are the only lifts allowed, and each is lifted separately.
- On the same inputs, its numbers must equal the pipeline's exactly.
- A test checks independence mechanically: no `require` between them, and no shared function names other than the two allowed lifts.

## Tests (`test.js`, synthetic data only)

Write a seeded generator (extend or lift `synth.js`) with invented Joker names. It should take per-seat digit probabilities, a guest seat, ineligible episodes, a punishment rule (argmax, random, or a fixed seat), a carry effect, and a drift between halves.

1. **Lift oracle.** On generated data, the pipeline's coded outcome for every row equals `radix.js`'s `step1IngestCollection` outcome for the same row (match by row key).
2. **T1 power and size.**
   - A planted focal seat with a clearly different distribution gives p < 0.01.
   - With all seats identical, over 20 generator seeds, at most 4 of the 20 p-values fall below 0.05.
3. **T2.**
   - Punishment = argmax gives share 1.
   - Punishment = random gives a share near the null mean (within its null 95% range).
   - A hand-built 3-episode case has its share computed by hand.
4. **T3.**
   - A planted carry is detected (p < 0.01).
   - No carry: over 20 seeds, at most 4 of the 20 p-values fall below 0.05.
   - An empty group gives **undefined**.
5. **T4.** A planted drift is detected (p < 0.01). No drift: over 20 seeds, at most 4 of the 20 p-values fall below 0.05.
6. **TVD and Holm** checked against hand-computed values.
7. **Tapes.**
   - The hex of known strings: `"0123"` → `"1b"`, and `"123"` → `"1b"` (odd length, padded).
   - The sha256 of a known string.
   - The balanced tape's final row equals counts − n·b.
8. **Half blindness.**
   - `explore` output is byte-identical when every confirmation episode's results are scrambled.
   - `confirm` mode's T1–T3 raw statistics, raw p-values and the T2 CI are identical when every exploration episode's results are scrambled. (The Holm-adjusted values may change, because T4 reads both halves.)
   - A deliberately broken build that leaks must be caught by this test.
9. **Halves checks.** A wrong hash, overlapping lists, or a list missing an episode are each refused.
10. **Seat eligibility.** Hand-built episodes cover: the regular in seat G; one guest; two guests; an absent regular; and 3 Jokers. Each gets the right seat map or the right ineligible reason.
11. **Blind recompute.** It agrees exactly with the pipeline, and the independence check passes. A copy of the pipeline renamed to `recompute.js` must fail the independence check.
12. **Determinism.** Two runs of each mode give byte-identical outputs.
13. **Codebook.** The digit table matches `CODEBOOK.md`'s outcome names, and `failed` or `other` stops the run.

## Forbidden

- Hard-coding any Joker, guest or seat name. Every name comes from `seats.json`.
- Any branch on which seat is focal, beyond reading `focal` from the config.
- Changing, tuning or choosing any number fixed here: the seeds, 10,000, 2,000, 0.05, the digit table.
- Predicting, summarising or ranking real results anywhere. You have no real data. The synthetic parameters test the instrument only.
- Reading confirmation episodes in `explore` mode, or exploration episodes in `confirm` mode, except for T4.

If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change accessors, harnesses or tests to make a check pass. Do not describe anything as working unless a test exercises it.
