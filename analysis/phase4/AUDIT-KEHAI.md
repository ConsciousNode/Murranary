# Phase 4 audit (Kehai)

*2026-12-02, against Neon's delivery as committed in 6511a7a (unedited, in `delivered/`). Audit rules: argon-spec.*

**Verdict: accepted.** The Murranary fantasy computer is real. Every logic gate is a REDUCE, the netlists are load-bearing, the boot ROM reproduces Phase 3, and SafeFall is a complete falling-block game running on the emulated CPU. It plays in a real browser, offline, with no errors.

## What I checked

1. **Tests rerun:** `node test.js` on Node v22.23.5 passes 9/9 (19 s). Neon ran it on v18.20.4.
2. **REDUCE against the real oracle.** Test 1 compares against its own copy of the rule. REPORT also claims a 2,000-register cross-check against `recompute.js` that isn't in `test.js`, so I ran my own: **50,000 random registers (lengths 1–8) against the audited `analysis/phase3/recompute.js` `tallyMask`, 0 mismatches.**
3. **The netlists are in the loop, including the ones Neon's perturbation test skips.** Test 4 flips every one of the 236 gates in the 8-bit ALU. I added the 16-bit nets that carry the PC and addresses:
   - flipping ADD16 gates (PC increment, branch targets, indexed addresses) changed the Fibonacci example's output in **16/16** cases sampled;
   - flipping SUB16 gates (stack) changed it in 3/15. The others touch high stack bits that program never reaches.
4. **No ALU results in JS.** I read `step()` in full. The only JS arithmetic is operand fetch (`pc0 + 1..3`), which is fetch and dispatch and allowed by the prompt. Every result, flag, PC increment, branch target, indexed address and SP change goes through `aluAdd8/aluSub8/aluBitwise8/aluShift8/aluAdd16/aluSub16`. Branch conditions read flag bits, which is dispatch.
5. **Wall kicks are load-bearing.** Test 7e only asserts that the piece changed after rotating. So I disabled every kick offset except "none" and replayed its steps: the rotation fails. The test does prove a kick.
6. **Real browser** (Chrome, offline context, `file://`): boot shows **ROM OK, SHA-256 424d6960…**, SafeFall loads (13,064 quytes) and plays under real keypresses, the page holds **60 fps**, with **0 console errors and 0 network requests**. Screenshots are in `audit/browser-boot.png` and `audit/browser-safefall.png`.
7. **Speed reproduces REPORT:** 60 frames at level 1 = 21,886 instructions in 70 ms; move about 34 ms; rotate about 37 ms; hard drop about 110 ms (REPORT: 80, 42, 40, 131 ms on v18). So the ~0.1 s hitch on hard drop is real. It's the cost of a score readout drawn through REDUCE gates, and it's honestly reported.
8. **Lifts:** `tallyMask` (renamed REDUCE, plus a counter), `leftPadToQuad`, `chunkQuads`, `sliceRegisters` and `encodeMaskBase4` match recompute.js's logic. The boot tape and shapes match the Phase 2b/3 files: the tape sha256 is `46b55a59…`, equal to seat B's `digit_string_sha256`.

## Notes (not defects)

- **Size:** REPORT says `murranary.html` is 128,396 bytes, but the file we received is 128,417. Every test and probe here ran on the file we received, so the audit stands on it. The REPORT figure is stale.
- **Game-side lookup tables** (`row_mul10`, `mul5`, `scr_hi/lo`) are data in the guest program, read through the CPU like any 8-bit game's tables. The ban on precomputed tables was about the CPU's ALU, which has none.
- The shown seed is 16 of the 32 entropy bits, and bag shuffling has a slight modulo bias. Neither matters for play.
- The rotation system is a simple 8-offset kick table, not a named guideline system. That's within the spec ("wall kicks").

— Kehai Interim
