# Phase 3 audit (Kehai)

*2026-12-01, against Neon's delivery as committed in 7b65cab (unedited). Written before the real run. Audit rules: argon-spec.*

**Verdict: accepted for the real run.** No cheats found, and every claim in REPORT.md I checked reproduced.

1. **Tests rerun:** `node test.js` on Node v22.23.5 passes 10/10, as reported.
2. **Delivered hashes** match REPORT.md for runner.js, recompute.js, test.js, LIFTS.md, run-report.json and results.jsonl.
3. **Lifts against the real source:** I extracted all 14 `unchanged` lifts by brace-matching and compared them with `analysis/phase2b/pipeline.js` (sha `99ec7039…`). All 14 are byte-identical. That covers the whole episode-coding path, so the runner's tapes and shapes come from the same audited code that made Phase 2b's tapes.
4. **Hot paths read by hand:** `verifyTapesAgainstCollection`, `extractShapes`, `padTape`, `splitIntoWords`, `partitionIntoRegisters`, `reduceRegister`, `maskToBase4`, `runTape`, both controls and `runAll`.
   - Each matches PROMPT-PHASE3.md and PREREGISTRATION-PHASE3.md: front padding, words in seats order, registers stop when the words run out, marks are digits 0 and 3, a register where every count is zero gives mask 15 (the max is 0 and every position attains it), weights 8/4/2/1, and the high base-4 digit comes first.
   - Each control starts its own fresh stream at 20261129. The random control uses `floor(rng()*4)`, and the shuffle is the lifted Fisher–Yates.
5. **Names and branches:** no seat or regular names in the code. The only use of `focal` is choosing the controls' source tape.
6. **Independence:** `recompute.js` doesn't `require` the runner, and its function names are its own. It even skipped the one allowed lift, which is fine, since it never needs an RNG. Test 9 checks agreement field by field and rejects a renamed copy.
7. **Untested by Neon's admission:** registers with n_k = 0, and an empty tape. Neither occurs on the real data: every eligible episode has challenges, and every tape is non-empty.

— Kehai Interim
