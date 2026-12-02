# Phase 3: build the tape runner

*Sent as written. Attach: `analysis/phase2b/pipeline.js` (lift source, audited, sha256 `99ec7039d55521b614a1f8cfa1498300f3446a425323e667a973aef9c8f79aff`), `analysis/phase2b/synth.js` (generator to lift or extend), and `data-collection/PROMPT.md` (for the `results.json` schema only). **No real data is attached.** Build and test on synthetic data only; we run the finished tool on the real files ourselves.*

---

Build a zero-dependency Node tool (no npm packages) that reads digit tapes and runs one fixed operation over them. Studio rules: deterministic; every number in every report written by a script; code lifted from an attached file is inlined with a provenance comment (`// LIFT: pipeline.js <function>, unchanged` or `…, changed: <what>`), and every lift is listed in `LIFTS.md`.

This prompt is binding. It fixes every definition. Where something is not defined here, say so in REPORT.md instead of choosing.

## Inputs (at run time)

- **The collection:** one or more `results.json` files. Merge them with the lifted `mergeCollections`.
- **`seats.json`:** the same schema as `pipeline.js` uses (`seats`, `regulars`, `guest_seat`, `focal`).
- **`tapes-report.json`:** the output of `pipeline.js --mode tapes`. It holds one `digit_string` (characters `0`–`3`) per seat.

## Step 1: verify the tapes against the collection

- Recompute every seat's tape from the collection, using lifted `pipeline.js` functions only: eligible episodes, air order, missing digits skipped, digit values R=0, N=1, S=2, L=3.
- Each recomputed tape must equal the report's `digit_string`, and its sha256 must equal the report's `digit_string_sha256`.
- If anything differs, refuse to run, naming the seat.

## Step 2: shapes

- The **shapes** are the seat-eligible episodes in air order.
- Each episode contributes n_k = its number of challenges, counting every challenge whether or not it has missing marks.
- Write the shapes list to the report.

## Step 3: read a tape

1. **Pad:** prepend `0` digits until the length is a multiple of 4.
2. **Words:** split the padded string into groups of 4 digits. Positions 1–4 of a word are the seats in `seats.json` order.
3. **Registers:** lay the words into registers of n_1, n_2, … words, in order. Stop when the words run out. The last register may be partial; it still runs.
   - If the shapes run out first, report the number of unused words.

## Step 4: run

- For each register, count per position the digits equal to 0 or 3. Those count as a mark; 1 and 2 count nothing.
- Output the set of positions attaining the maximum count, as a 4-bit mask: position 1 = 8, position 2 = 4, position 3 = 2, position 4 = 1.
  - A register where every position has 0 marks outputs 15.
- Write the mask as two base-4 digits (high digit first).
- **The tape's output** is the sequence of masks. Also report:
  - how often each position appears in a mask;
  - how many masks have more than one bit set;
  - the output digit string and its sha256.

## Tapes to run

Every seat's tape from `tapes-report.json`, plus two controls:
- **Shuffled:** the focal seat's tape (from `seats.json`), Fisher–Yates shuffled.
- **Random:** a tape of the focal tape's length, each digit `floor(rng() * 4)`.

Each control starts its own fresh stream with seed 20261129, using lifted `createRng`. Shuffle as in `pipeline.js`: i from n−1 down to 1, j = floor(rng()·(i+1)).

All tapes use the same shapes and the same steps.

## Outputs

- `run-report.json`, and `run-report.md` generated from it.
- `results.jsonl`: one line per run, with the code sha256 and the input sha256s.
- `LIFTS.md`.
- `REPORT.md`: what was built and what the tests exercise. Label every statement **Measured:** or **Hypothesis:**.

## Second implementation

`recompute.js` independently implements Steps 3 and 4 from a tape string and a shapes list. Its outputs must equal the main tool's exactly.
- It may not `require` the main tool or share helper code with it. The only allowed lift is `createRng`.
- A test checks independence mechanically: no `require` between them, and no shared function names other than `createRng`.

## Tests (`test.js`, synthetic data only)

1. **Lifts.** Every function marked `unchanged` is byte-identical to its source in the attached `pipeline.js`. The test extracts and compares them.
2. **Tape verification.**
   - On a generated collection run through `pipeline.js --mode tapes`, Step 1 passes.
   - A tape with one digit changed is refused.
   - A tape with one digit removed is refused.
3. **Shapes.** On generated data, the shapes equal the challenge counts of the eligible episodes, in air order, with `pipeline.js`'s `codeEpisode` and `evaluateSeatEligibility` as the oracle. Include ineligible episodes and challenges with missing marks.
4. **Padding and words.**
   - `"123"` → `"0123"` → one word (0,1,2,3).
   - `"01230123"` → two words with no padding.
   - A length-5 tape gets 3 leading zeros.
5. **REDUCE by hand.** Hand-built registers cover:
   - a single winner;
   - a two-way tie (mask with 2 bits);
   - all four tied at zero marks (15);
   - 0 and 3 both counting;
   - 1 and 2 not counting;
   - a partial last register.
6. **Masks.** Mask 8 → `"20"`, 15 → `"33"`, 5 → `"11"`.
7. **Controls.**
   - The shuffled tape has exactly the focal tape's digit counts.
   - Both controls are reproducible from seed 20261129.
   - A shuffle that used a different seed is caught.
8. **Positive controls that must fail.** Each mutant must be caught by the tests above:
   - a mutant that counts only 3 as a mark;
   - a mutant that pads at the end instead of the front;
   - a mutant that drops the partial last register.
9. **Blind recompute.** It agrees exactly with the main tool on synthetic tapes, and the independence check passes. A copy of the main tool renamed to `recompute.js` must fail the check.
10. **Determinism.** Two full runs give byte-identical outputs.

## Forbidden

- Hard-coding any seat, regular or tape name. Every name comes from `seats.json`.
- Any branch on which seat is focal, beyond reading `focal` to choose the controls' source tape.
- Changing any number fixed here: the seed 20261129, the digit values, the mark digits (0 and 3), the mask bit order.
- Predicting, summarizing, ranking or interpreting real results anywhere. You have no real data.

If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change accessors, harnesses or tests to make a check pass. Do not describe anything as working unless a test exercises it.
