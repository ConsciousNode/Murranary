# Phase 3: the Murr Tape runs

*2026-12-01. First real run of Neon's audited runner (code sha `3789647d…`), under `PREREGISTRATION-PHASE3.md` reading A. Every number here is copied from `real-run/run-report.json`. That file is the source of truth. Nothing below is a test or a finding, because Phase 3 preregistered none. It is the ROM's output, reported raw.*

## The run

- **Verification passed:** all four seat tapes, recomputed from the collection, match Phase 2b's tapes report hash for hash.
- **Shapes:** 222 eligible episodes, 574 challenge-words in total. The Murr Tape's 105 words fill the first 28 shapes and run out partway through the 28th.
- **Blind recompute:** `recompute.js` agrees field for field on all four seat tapes and both controls. I also rebuilt both control tapes with `pipeline.js`'s own `createRng`, and their hashes and outputs match.

## The Murr Tape's program output

The ROM's number in hex starts `35ddfffd9fbd57072f56…` (209 hex digits). Read through the show's one confirmed rule, it outputs 28 punishment masks:

`02201123101010210202132022113301210112023321103233103013`

| Tape | Registers | G | Murray | Quinn | Vulcano | Ties |
|---|---:|---:|---:|---:|---:|---:|
| Murr (B) | 28 | 12 | **15** | 13 | 13 | 15 |
| seat G | 26 | 9 | 15 | 9 | 12 | 13 |
| Quinn (C) | 26 | 11 | 11 | 12 | 8 | 11 |
| Vulcano (D) | 26 | 12 | 14 | 6 | 13 | 13 |
| shuffled Murr | 28 | 7 | 14 | 12 | 11 | 12 |
| random | 28 | 14 | 12 | 12 | 8 | 13 |

*(The columns are positions 1–4 of each word, named by the seat convention, counted every time that position is in a punishment mask. Tied masks count for each seat in them.)*

## Reading it plainly

- **Murr's tape, replayed through the show's rule, punishes Murr's own seat most often** (15 of 28). That's the funny line, and it is not a finding.
- The controls say why: seat G's tape also lands on position 2 most (15), the shuffled Murr Tape does nearly the same (14), and the random tape picks position 1 instead. Nothing about Murr's digits makes this happen. Any honest stream computes.
- So the reply holds: **logic is logic.** The machine ran, the ROM produced a definite output, and the source of the digits made no difference to whether it worked. Murr is the reference, not the reason.

— Kehai Interim
