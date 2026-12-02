# Murranary Phase 4 Build & Verification Report (`REPORT.md`)

Every claim below is labeled **Measured:** (directly observed from executing `test.js` or benchmark commands on `murranary.html`) or **Hypothesis:** (engineering inference not directly exercised by a live browser test).

## 1. What Was Built

- **Measured:** `murranary.html` (128,396 bytes) is a single offline HTML file containing all HTML, CSS, and JavaScript inline with zero external dependencies and zero network requests, verified by Test 8's static scan.
- **Measured:** The logic engine implements `REDUCE` identically to `recompute.js` `tallyMask`, plus 7 single-REDUCE logic gates (`NOT`, `NAND`, `AND`, `OR`, `NOR`, `NIMPLY`, `MAJ`), 8-bit ALU netlists (`ADD8`: 68 gates, `SUB8`: 78 gates, `AND8`: 15, `OR8`: 15, `XOR8`: 31, `NOT8`: 15, `SHL8`: 7, `SHR8`: 7 — 236 ALU gates total), and 16-bit address/PC/SP netlists (`ADD16`: 112 gates, `SUB16`: 130 gates).
- **Measured:** The 8-bit CPU (`MurranaryCPU`) executes 46 instructions whose mnemonics are built solely from the 11 outcome labels in `CODEBOOK.md`, with 64 KiB memory, 160×120 4-color quait screen buffer (`0xB000`–`0xFAFF`), keyboard state/event MMIO, 16-bit frame counter, 32-bit entropy MMIO (`crypto.getRandomValues` in browser / injectable in tests), persistent high score MMIO (`localStorage` in `try/catch`), and console MMIO.
- **Measured:** The Boot ROM embeds `tapes.B.digit_string` (417 digits) and `run-report.json` `shapes` (222 entries) verbatim, checks their SHA-256 digests with an offline pure-JS FIPS 180-4 SHA-256 implementation, runs all 28 registers through `REDUCE`, renders the 28 output masks to screen memory, and verifies the output SHA-256 (`424d6960ebc4c76782ac1700d72ce46040b940d4e2a97761b034ddf9b493fc57`).
- **Measured:** The in-page toolchain includes a two-pass assembler (`assemble`) with labels, constants, `.byte`/`.word`/`.space` directives, and `0qXXXX` quait literals, plus the **SafePass** structured language compiler (`compileSafePass`) with codebook-derived keywords, variables, arrays, functions, `safe`/`other`, `no_decision`/`refused`/`failed`, and bitwise/shift/comparison expressions.
- **Measured:** Four programs are bundled and loadable from the desktop alongside Boot ROM Replay: **SafeFall** (complete falling-block puzzle in SafePass, assembling to 12,526 quytes) and 3 examples (Quait Pattern & Math in SafePass, Fibonacci Bars in Assembly, Interactive Quait Painter in SafePass).
- **Hypothesis:** Opening `murranary.html` from `file://` in a modern desktop browser with networking disabled will render the crisp 480×360 pixelated screen, front panel, editor, program list, and memory viewer and allow interactive play of SafeFall at comparable V8/SpiderMonkey speeds to Node v18.

## 2. Test Suite Coverage (`test.js`)

**Measured:** Running `node test.js` (Node v18.20.4) extracts `<script>` directly from `murranary.html` and passes **9 / 9** test suites (0 failures):

1. **REDUCE oracle (20 ms):** **Measured:** 10,000 random registers (lengths 1–6) plus 9 hand edge cases match `tallyMask` identically; a separate cross-check against the attached `recompute.js` matched 2,000 / 2,000 registers.
2. **Gates (0 ms):** **Measured:** All 7 gate types (`NOT`, `NAND`, `AND`, `OR`, `NOR`, `NIMPLY`, `MAJ`) match their exhaustive truth tables and increment `totalReduceCount` by exactly 1 per gate evaluation.
3. **ALU exhaustive (629 ms):** **Measured:** All 8-bit ALU operations (`ADD`, `ADC`, `SUB`, `SBC`, `AND`, `OR`, `XOR`, `NOT`, `SHL`, `ROL`, `SHR`, `ROR`) and all 4 flags (`Z`, `C`, `N`, `V`) match the independent reference inside `test.js` over all 256×256×2 operand/carry combinations (~23.1M REDUCE evaluations), plus 16-bit `ADD16`/`SUB16` boundary checks.
4. **Perturbation (11 ms):** **Measured:** Flipping the gate type of every single one of the 236 gates across all 8-bit ALU netlists (one at a time) causes ALU verification to fail (zero dead gates); swapping inputs on an asymmetric `NIMPLY` gate and cross-swapping inputs between two `ADD8` gates both fail ALU verification; mutating gate 0 of `ADD8` changes a short program's `17 + 24` output from `41`; adding extra `WON.I` instructions strictly increases `totalReduceCount`.
5. **Boot ROM (4 ms):** **Measured:** Power-on Boot ROM produces the exact 56-digit output string `02201123101010210202132022113301210112023321103233103013` (SHA-256 `424d6960...`, 28 registers, `ok: true`). Changing one quait in `BOOT_TAPE_B` is refused (`tape_sha256_mismatch`), and changing one entry in `BOOT_SHAPES` is refused (`shapes_sha256_mismatch`).
6. **Assembler, SafePass & Examples (175 ms):** **Measured:** Assembler round-trip (including `0qNNSN` quait literal, `SAFE.CALL`/`SAFE.RET`), line-numbered assembler errors (`Line 3:`), SafePass round-trip (variables, arrays, `safe`/`other`, `no_decision`/`refused`/`failed`, functions, all operators), line-numbered SafePass errors (`Line 3:`), and expected outputs for all 3 example programs (`Fibonacci`: `[0,1,1,2,3,5,8,13,21,34,55,89]`, `QuaitCheck`: `[3,4,13,14,23,28,25,30]` + screen pixels, `Painter`: cursor move + Space paint).
7. **SafeFall Headless on CPU (19,359 ms):** **Measured:** Executed 100% on `MurranaryCPU` with verification reading only the MMIO screen buffer (`0xB000`–`0xFAFF`):
   - Same seed (`0x13572468`) produces identical 14-piece sequences; different seed (`0x9ABCDEF0`) produces a different sequence.
   - Both Bag 1 (pieces 0–6) and Bag 2 (pieces 7–13) are exact permutations of `{0,1,2,3,4,5,6}`.
   - Hold (`KeyC`) swaps once per piece, ignores a second press before locking, and re-enables after locking.
   - Hard drop (`Space`) locks all 4 cells at the exact coordinates of the rendered ghost piece.
   - Wall kick (`KeyX`) succeeds when a vertical piece is flush against column 0.
   - Scripted play clears a full row, removes it from the well, and updates both the lines and score HUD digits.
   - Repeated center hard drops trigger `GAME OVER` on blocked spawn.
8. **Xinu Static Scan (4 ms):** **Measured:** Zero violations in `murranary.html`; a planted `<script src="https://cdn.tailwindcss.com">` in an in-memory copy is caught by the scanner. Zero forbidden show words or trademarked game names appear in `murranary.html`.
9. **Determinism (2,845 ms):** **Measured:** Two independent SafeFall runs with seed `0xDEADBEEF` and identical scripted keys produce byte-identical 64 KiB memory, screen buffer, `PC`, `SP`, and registers `R0`–`R7`.

## 3. Performance Measurements (SafeFall on All-REDUCE CPU)

**Measured** on Node v18.20.4 executing the script extracted directly from `murranary.html` (no fast path, every arithmetic/logic/PC/branch/address op through `REDUCE`):

| Workload | Instructions | REDUCE Evaluations | Wall Time | Measured Speed |
|---|---|---|---|---|
| Game initialization (border, HUD, 2×7-bag, first piece) | 166,581 | 28,284,398 | 694 ms | 240,030 IPS |
| Idle frame (average over 59 frames) | 190 / frame | 29,653 / frame | 0.76 ms / frame | 249,111 IPS |
| Level-1 gravity drop frame (1 row / 60 frames) | 10,676 | 1,782,304 | 40 ms | ~267,000 IPS |
| **Full 60 frames (1 second at Level 1)** | **21,749 (362 / frame)** | **3,509,813 (58,497 / frame)** | **80 ms total (1.33 ms / frame)** | **271,863 IPS** |
| Move Left frame (`ArrowLeft`, dirty cell + ghost redraw) | 10,487 | 1,752,037 | 42 ms | ~250,000 IPS |
| Rotate CW frame (`KeyX`, kick check + dirty redraw) | 10,424 | 1,741,539 | 40 ms | ~261,000 IPS |
| Hard Drop frame (`Space`, lock + score HUD + next queue) | 34,093 | 5,708,679 | 131 ms | ~260,000 IPS |

### Playability Assessment

- **Measured:** Average Level-1 frame cost is **1.33 ms/frame** (80 ms per 60 frames), easily sustaining 1-row/second gravity at 60 Hz with >90% headroom on idle frames.
- **Measured:** Single move and rotate frames take **40–42 ms** (~2.5 frames at 60 Hz, or ~1.3 frames at 30 Hz), and a hard-drop + score-HUD-redraw frame takes **131 ms** (~8 frames at 60 Hz).
- **Hypothesis:** In an interactive browser session, movement and rotation feel responsive (~40 ms latency, within ~2 frames), while rapid consecutive hard-drops will exhibit a brief ~130 ms frame hitch because every 5-digit decimal score redraw and next-queue redraw executes purely through REDUCE gates without any host shortcut.
