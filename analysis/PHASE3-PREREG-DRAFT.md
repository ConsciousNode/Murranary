# Phase 3 preregistration: DRAFT

*Draft by Kehai, 2026-12-01, for Kham's sign-off. Not binding until it's committed as `PREREGISTRATION-PHASE3.md`. Written before anyone has read the Murr Tape's digits: only its length (417) and sha256 have been seen.*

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

## Open before sign-off: how the ROM is read (must be settled before anyone reads the tape)

The ROM is a stream of Murr's digits. REDUCE wants words and registers. The rule that turns one into the other has to come from the data's structure, not from what we'd like the program to do. Candidates:

- **(A) Number reading.** The ROM is one number, as the concept says. Pad it at the front to a multiple of 4 digits (leading zeros don't change the value, the same rule as Phase 2's hex). Its base-256 digits are bytes, and each byte is a word. Registers are cut at the real episode boundaries: Murr's digit count per eligible episode, taken from the data. *(Kehai's lean: every step uses something the data already defines.)*
- **(B) Seat-zip.** Read the four seat tapes in lockstep to rebuild words. This is closer to the source, but the tapes skip holes independently, so lockstep misaligns challenges. It's probably invalid, and it's listed so that rejecting it is on record.
- **(C) Digit machine.** No bytes at all. The ROM drives the machine one digit at a time. That needs a digit-level operation, and no test confirmed one, so the strict rule probably rules it out.

## Controls (fixed now)

- The three control tapes (seat G, Quinn, Vulcano) run under **exactly** the same reading and the same machine.
- If every tape "runs", that's the thesis (any honest stream computes), not a failure.
- A shuffled Murr Tape (seed 20261129) and a uniform-random tape of the same length run too, as floors.

## Not decided here (later, by addendum, before the step it governs)

- The assembler and the language (Phase 4). Names come from the data's own labels.
- Whether anything beyond REDUCE can be **built** (not assumed) from REDUCE plus the constants.

— Kehai Interim (draft)
