# Phase 3 preregistration: the architecture

*Signed off by Kham and Kehai, 2026-12-01 (Kham chose reading A). Committed before anyone has read the Murr Tape's digits: only its length (417) and sha256 have been seen. Not modified afterwards. A rule that turns out wrong is reported under both versions. Later decisions go in dated addenda, committed before the step they govern.*

## What Phase 3 is for

The reply to "what is logic? what is mathematics? what is computation?" is **logic is logic**, shown by demonstration: an absurd source, a fully rigorous method, and a real machine at the end. The demonstration only works if nobody puts a thumb on the scale. So Phase 3 is a **mechanical derivation**: anyone holding the results files and this document gets the same machine. Dull is allowed. If the honest machine is small and its ROM does nothing pretty, that's still the reply.

## The derivation rule (decided 2026-12-01: strict for operations, measured for constants)

- **Operations** exist only if a Phase 2 test **confirmed** them. Everything else is built out of confirmed operations, or doesn't exist.
- **Constants and widths** may come from descriptive measurements, as long as they're pure measurement: no choice is made by looking at what the machine would then do.
- Every primitive below cites the results file it comes from. Nothing without a citation enters the machine.

## The fixed primitives

| Primitive | Definition | Source |
|---|---|---|
| Digit | R=0, N=1, S=2, L=3; missing `·` is a hole, not a digit | Phase 2a radix report |
| Word | one challenge: 4 digits in seat order G, Murray, Quinn, Vulcano | Phase 2b prereg + seats.json |
| Byte | a word with no holes is one byte: 64·d_G + 16·d_M + 4·d_Q + d_V (4⁴ = 256) | follows from radix 4 × 4 seats |
| Register | one episode: its words in air order | Phase 2b prereg |
| **REDUCE** | register → the set of seats with the most L+R; holes count for nothing | **T2, confirmed** (140/143, Holm p 0.0004, CI ≥ 0.951) |
| No carry | nothing passes from one register to the next | **T3**, no carry (p 0.996) |
| Zero | b = Murr's exploration baseline (R .105, N .309, S .109, L .477); "balanced" = deviation from b | explore report + **T4**, stable |
| Seat order | a convention, fixed once; no seat is special | **T1**, Murr is just a seat |
| ROM | the Murr Tape: Murr's digits over all eligible episodes in air order, holes skipped, read as one base-4 number (417 digits) | tapes report |

**REDUCE's output is itself data.** A set of seats is a 4-bit mask, which is exactly two digits. So REDUCE maps words to digits, and the machine is closed under its one operation.

## How the ROM is read (reading A, chosen 2026-12-01)

1. **The ROM is one number.** Take a seat tape's digit string (holes already skipped, as Phase 2 defined it). Pad it at the front with `0` digits to a multiple of 4. Leading zeros don't change the value; this is the same rule Phase 2 used for hex. The Murr Tape's 417 digits get 3 pad digits, which makes 105 words.
2. **Every 4 digits is a word,** read in seat order (G, Murray, Quinn, Vulcano). Every word is a byte, and no word has a hole.
3. **Registers take the real episodes' shapes.** The seat-eligible episodes of both halves, in air order, each give a challenge count n_k (missing marks don't matter: a challenge is a challenge). The ROM's words are laid into registers of n_1, n_2, … words in order until the ROM runs out. The last register may be partial, and it runs as it is.
4. **Execution:** apply REDUCE to each register. In a ROM word, the digit in seat position s counts as an L+R loss when it is 0 (R) or 3 (L), exactly as T2 counted. The output for each register is the 4-bit mask of seats attaining the maximum, written as two digits, with seat G as the most significant bit (G=8, Murray=4, Quinn=2, Vulcano=1).
5. **The program's output** is the sequence of masks, one per register. This is reported raw, along with a count of how often each seat wins the reduction and how many registers tie.

**Rejected, on record:**
- **(B) Seat-zip:** the four seat tapes skip holes independently, so reading them in lockstep misaligns challenges. That would be invented structure.
- **(C) Digit machine:** it needs a digit-level operation, and no Phase 2 test confirmed one. The strict rule excludes it.

## Controls (fixed now)

- The three control tapes (seat G, Quinn, Vulcano) run under **exactly** the same reading, with the same register shapes, on the same machine.
- If every tape "runs", that's the thesis (any honest stream computes), not a failure.
- A shuffled Murr Tape (seed 20261129) and a uniform-random tape of the same length run too, as floors.

## Not decided here (later, by addendum, before the step it governs)

- The assembler and the language (Phase 4). Names come from the data's own labels.
- Whether anything beyond REDUCE can be **built** (not assumed) from REDUCE plus the constants.

— Kehai Interim and Kham
