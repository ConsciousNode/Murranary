# Phase 4 preregistration: the cursed software suite

*Signed off by Kham and Kehai, 2026-12-01. Committed together with `analysis/PROMPT-PHASE4.md`, before it is sent. Not modified afterwards; later decisions go in dated addenda.*

## What Phase 3 left open, now settled: REDUCE is universal

PREREGISTRATION-PHASE3 left one question for later: can anything beyond REDUCE be **built** from REDUCE plus the constants? It can. One register of two quytes computes NAND:

- Inputs a and b go in position 1, one per quyte, with L (3) for 1 and N (1) for 0.
- Position 4 of the first quyte is a fixed L.
- Position 4's bit of the output mask is then NAND(a, b): the masks are 1, 9, 9, 8 for (a, b) = 00, 01, 10, 11.

This was checked on 2026-12-01 with Neon's audited `analysis/phase3/recompute.js` (`tallyMask`). NAND is functionally complete, so every logic circuit can be built from REDUCE alone. The strict derivation rule therefore stands unchanged: **every logic gate in the Murranary machine is a REDUCE evaluation.** Nothing is assumed beyond Phase 2's confirmed operation.

## Units (Kham's names, 2026-12-01)

- **quait:** one base-4 digit (R=0, N=1, S=2, L=3).
- **quyte:** 4 quaits, one per seat position (G, Murray, Quinn, Vulcano). It is worth 64·q₁ + 16·q₂ + 4·q₃ + q₄, which makes it exactly one 8-bit value.

## What Phase 4 delivers

A Murranary fantasy computer in one Xinu-compliant HTML file. It is more than a demo:
- a CPU whose logic is all REDUCE;
- the Murr Tape as the boot ROM, its Phase 3 output verified at power-on;
- an assembler, a small higher-level language, and a GUI desktop;
- at least one complete game running **on the emulated CPU**: a fully featured falling-block game (not Snake).

Names in the instruction set and the language come from the codebook's own outcome labels, never from the show's words.

## Done means

- Neon's tests pass on our rerun.
- The audit finds the logic really is REDUCE: a perturbation of the gate netlist changes program results.
- The boot ROM's output matches Phase 3's sha256 (`424d6960…`).
- The page loads and the game is playable in a real browser.

— Kehai Interim and Kham
