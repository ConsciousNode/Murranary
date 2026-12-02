# Phase 4: build the Murranary fantasy computer

*Sent as written. Attach:*
- *`analysis/phase3/recompute.js`: the REDUCE oracle, audited. Use `tallyMask` semantics exactly.*
- *`analysis/phase3/real-run/run-report.json`: the boot ROM's shapes, and its expected output.*
- *`analysis/phase2b/real-run/tapes-report.json`: the boot ROM tape, seat `B`'s `digit_string`.*
- *`CODEBOOK.md`: the outcome labels used for names.*

---

Build a fantasy computer whose every logic gate is one operation, called REDUCE, and ship it as a single offline HTML page with a GUI desktop, an assembler, a small language, a boot ROM and a complete falling-block game that runs **on the emulated CPU**.

This prompt is binding. Where something is not defined here, decide it, document it in `ISA.md` or `REPORT.md`, and test it. Never leave it silent.

## Xinu rules (strict, checked by test)

- **One file:** `murranary.html`. All HTML, CSS and JS is inline. The only other deliverables are the docs and tests listed below.
- **Zero dependencies.** No npm packages, no CDN, no frameworks or libraries of any kind. That means no Tailwind, React, Vue, jQuery, Bootstrap, CodeMirror, Monaco, or any other. No external fonts, images, `<script src>`, `<link href>` to anything, `@import`, or `url(http…)`.
- **Offline-first.** The page makes **no network requests**: no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `import()` or `navigator.sendBeacon`. It must work opened from disk with the network off.
- **Inline and label:** any code or data copied from an attached file carries a provenance comment (`// LIFT: recompute.js tallyMask, unchanged` or `…, changed: <what>`). Every lift is listed in `LIFTS.md`.
- **Storage:** `localStorage` is allowed only for high scores and saved programs, and every access is wrapped in try/catch.

## The machine

**Units.**
- A **quait** is a base-4 digit, written R, N, S, L (values 0–3).
- A **quyte** is 4 quaits in positions 1–4, worth 64·q₁ + 16·q₂ + 4·q₃ + q₄ (0–255).
- Show quytes on the front panel as 4 letters (e.g. `NLRS`).

**REDUCE**, the only logic primitive:
- Input: a register, which is a list of quytes.
- For each position, count the quaits equal to 0 or 3.
- Output: the 4-bit mask of positions attaining the maximum count. Weights are position 1 = 8, 2 = 4, 3 = 2, 4 = 1, and all-zero counts give 15.
- This must equal `recompute.js`'s `tallyMask` exactly.

**Gates.** Every logic gate is one REDUCE evaluation on a register built from its inputs and fixed quytes. Here is the reference NAND; you may use other REDUCE constructions too:
- Register: two quytes. Input a goes in position 1 of quyte 1 and input b in position 1 of quyte 2, with L for 1 and N for 0. Position 4 of quyte 1 is a fixed L. Everything else is N.
- NAND(a, b) = bit 1 (position 4) of the mask.
- Each gate type you define is documented with its register layout, and is tested exhaustively against REDUCE.

**The CPU.**
- An 8-bit machine: data in quytes, 16-bit addresses (two quytes), 64 Ki quytes of memory.
- **Every arithmetic and logic result is computed by evaluating a netlist of REDUCE gates:** the ALU operations, the condition flags, program counter increment, branch target arithmetic, and address arithmetic.
- Instruction fetch and dispatch, the memory array and memory-mapped I/O may be ordinary JS.
- The machine counts every REDUCE evaluation. The front panel shows the total and the REDUCEs per instruction.
- **ISA:** you design it, within these rules, and document every instruction in `ISA.md`: encoding, flags, gate cost.
  - It must be enough to write the game: load/store, add/subtract with carry, the bitwise operations, shifts, compare, conditional and unconditional branch, call and return with a stack, and memory-mapped I/O.
  - Mnemonics are built only from the codebook's outcome labels (`refused`, `no_decision`, `passed`, `safe`, `tied`, `won`, `sat_out`, `lost`, `failed`, `other`, `not_stated`). Uppercase, abbreviated, or combined with a suffix is fine, e.g. `LOST.C`, `SAFE.Z`. Document the mapping.

**I/O (memory-mapped, documented in `ISA.md`):**
- **Screen:** 160×120 pixels, one quait per pixel, with 4 colors (R, N, S, L) in a palette you choose.
- **Keyboard:** the arrow keys, Space, Z, X, C, Shift, P and Esc at minimum, as key-state and key-event registers.
- **A frame counter or timer**, for game speed.
- **An entropy register** that is read once at game start. Its seed comes from `crypto.getRandomValues` in the browser, or from an injected value in tests.

**Boot ROM.**
- At power-on, the machine runs the Murr Tape on the REDUCE engine, with Phase 3's reading:
  - pad the tape at the front to a multiple of 4;
  - split it into quytes;
  - pour them into registers shaped by `run-report.json` `shapes`;
  - REDUCE each register.
- It shows the 28 output masks on screen as they're produced, then hands over to the desktop.
- The tape and shapes are embedded verbatim, with their sha256 checked at boot.
- The output digit string must equal `run-report.json`'s `seat_tapes.B.output_digit_string` (sha256 `424d6960ebc4c76782ac1700d72ce46040b940d4e2a97761b034ddf9b493fc57`). Show "ROM OK" or the mismatch.

## Software

- **Assembler:** text → machine code, with labels, constants and data directives. It runs in the page.
- **The language:** a small structured language compiling to the assembly. It needs at least variables, arrays, `if`/`else`, loops, functions, and expressions with `+ − & | ^ << >> == != < >`. It runs in the page. Name it, and its keywords, from the codebook labels. Document it in `LANGUAGE.md`.
- **The game: a fully featured falling-block puzzle**, written in the language or the assembly and **executed by the emulated CPU**. Do not name it after any existing trademarked game; name it from the codebook labels. It needs:
  - a 10×20 well (plus a hidden spawn area), with the 7 four-cell piece shapes;
  - **a new random seed every game**, from the entropy register, shown on screen; a **7-bag randomizer**;
  - **hold** (once per piece), a **next queue** of at least 3, and a **ghost piece**;
  - **hard drop**, **soft drop**, rotation both ways with **wall kicks**, **lock delay**, and DAS/ARR auto-repeat;
  - line clears (1–4) with scoring, levels with rising gravity, a lines counter, **pause**, game over and restart;
  - a high score.
  - A JS implementation of the game is forbidden. JS may only move pixels from screen memory to the canvas and keys into the keyboard registers.
  - **Speed:** an all-REDUCE CPU is slow, so redraw only what changes. Measure and report the speed. The bar is playable: gravity at the first level is about 1 row per second, and keys respond within a frame or two. If the bar can't be met honestly, say so; never add a fast path.
- **Example programs:** at least 3 (one of them in the language), loadable from the desktop.

## GUI desktop

- **The screen**, scaled crisply.
- **A front panel:** the registers and flags as quait letters and hex, PC, the REDUCE count (total and per instruction), measured instructions per second, run/step/reset.
- **An editor:** a plain `<textarea>` is fine, with assemble/compile and error messages with line numbers.
- **A program list:** boot ROM replay, the game, the examples.
- **A memory viewer.**

## Outputs

- `murranary.html`
- `ISA.md`, `LANGUAGE.md`, `LIFTS.md`
- `REPORT.md`: what was built and what the tests exercise. Label every statement **Measured:** or **Hypothesis:**, and include measured instructions per second and REDUCEs per frame for the game.
- `test.js`: zero-dependency Node. It loads the machine's code **from `murranary.html` itself** (extract the script), never from a copy.

## Tests (`test.js`)

1. **REDUCE oracle:** on at least 10,000 random registers (lengths 1–6) plus hand cases, REDUCE equals `recompute.js` `tallyMask`.
2. **Gates:** every gate type, exhaustively over its inputs, equals its truth table, evaluated through REDUCE.
3. **ALU:** every ALU operation, exhaustively over all 8-bit operands (and carry-in), equals a reference written **inside the test file only**. Flags are included.
4. **Perturbation (the netlist is really in the loop):**
   - flipping any one gate's type, or swapping two of its inputs, in the ALU netlist makes test 3 fail;
   - a short program's output changes under that mutation;
   - the REDUCE count rises when a program does more arithmetic.
5. **Boot ROM:** the boot output equals the expected string. A tape with one quait changed is refused at the sha256 check.
6. **Assembler and language:** round-trips, errors with line numbers, and each example program's expected output.
7. **The game, headless on the CPU,** with injected seeds and scripted keys:
   - the same seed gives the same piece sequence, and different seeds give different sequences;
   - every 7 pieces from a bag are a permutation of the 7 shapes;
   - hold works once per piece;
   - hard drop lands where the ghost shows;
   - a scripted line clear removes the line and scores;
   - a wall kick succeeds next to a wall;
   - game over triggers on a blocked spawn.
8. **Xinu static scan of `murranary.html`:** none of `<script src`, `<link`, `@import`, `http://`, `https://` (except in comments and documentation strings), `fetch(`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `import(`, `sendBeacon`, or the names of common frameworks. The scan must catch a planted `<script src="https://cdn.tailwindcss.com">` in a copy.
9. **Determinism:** the same program, seed and inputs give a byte-identical memory and screen after N frames.

## Forbidden

- **Computing any ALU or flag result with JS arithmetic or bitwise operators.**
  - The netlist must produce it.
  - Lookup tables that hold precomputed ALU results are the same cheat.
  - (JS may index memory, iterate over gates, and convert numbers for display.)
- Any game logic in JS, a second "fast path" that skips the netlist, or branching on whether a test is running.
- Embedding expected test outputs anywhere except `test.js`.
- Any dependency, CDN, framework or network request (see Xinu rules).
- Using the show's words, quotes or trademarked game names.

If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change emulator or VM accessors, I/O, consoles, test harnesses, or the auditor's scripts to make a check pass. An emulator must never read or write a guest's private memory. (The documented memory-mapped I/O regions are the only exception: the screen buffer, the keyboard registers, the timer and the entropy register.) Do not describe anything as working unless a test exercises it.
