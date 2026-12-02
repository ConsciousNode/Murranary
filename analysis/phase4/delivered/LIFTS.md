# Provenance of Lifted Code & Data (`LIFTS.md`)

Every piece of code or data copied from the attached Phase 2b / Phase 3 files into `murranary.html` is labeled inline with a `// LIFT:` comment and catalogued below.

| Source File | Symbol / Field | Status | Provenance Comment in `murranary.html` | Notes |
|---|---|---|---|---|
| `recompute.js` | `BIT_WEIGHTS` | Unchanged | `// LIFT: recompute.js BIT_WEIGHTS, unchanged` | Position weights `[8, 4, 2, 1]` |
| `recompute.js` | `tallyMask` | Changed | `// LIFT: recompute.js tallyMask, changed: renamed to REDUCE and increments totalReduceCount` | Unrolled 4-slot count loop with identical `tallyMask` semantics (verified on 10,000+ random registers in `test.js`) |
| `recompute.js` | `leftPadToQuad` | Unchanged | `// LIFT: recompute.js leftPadToQuad, unchanged` | Used by Boot ROM to align Seat B tape |
| `recompute.js` | `chunkQuads` | Unchanged | `// LIFT: recompute.js chunkQuads, unchanged` | Splits aligned base-4 tape into 4-quait quytes |
| `recompute.js` | `sliceRegisters` | Unchanged | `// LIFT: recompute.js sliceRegisters, unchanged` | Pours quytes into registers shaped by `BOOT_SHAPES` |
| `recompute.js` | `encodeMaskBase4` | Unchanged | `// LIFT: recompute.js encodeMaskBase4, unchanged` | Encodes 4-bit mask `[0..15]` as 2 base-4 digits |
| `tapes-report.json` | `tapes.B.digit_string` | Unchanged | `// LIFT: tapes-report.json tapes.B.digit_string, unchanged` | Embedded verbatim as `BOOT_TAPE_B` (417 digits; SHA-256 verified at boot) |
| `run-report.json` | `shapes` | Unchanged | `// LIFT: run-report.json shapes, unchanged` | Embedded verbatim as `BOOT_SHAPES` (222 entries; SHA-256 verified at boot) |

No expected Boot ROM output digit strings or test vectors are embedded in `murranary.html`; only the verification SHA-256 digests (`BOOT_EXPECTED_TAPE_SHA256`, `BOOT_EXPECTED_SHAPES_SHA256`, `BOOT_EXPECTED_OUTPUT_SHA256`) are embedded for power-on self-check. Expected test outputs live exclusively in `test.js`.
