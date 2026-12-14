# Murranary

Finally, Balanced Murranary in a browser tab!

**▶ Play it: [consciousnode.github.io/Murranary](https://consciousnode.github.io/Murranary/)** (one HTML file, works offline)

A computer derived, step by step, from James S. Murray's challenge results on *Impractical Jokers*. It started as a pun ("balanced ternary" → "Balanced James S. Murranary"). Kham's rule was that the pun needed real rigor to be more than a pun. So every step was preregistered before the data it governs, and every build was audited before it was trusted.

It's a reply to the questions *what is logic? what is mathematics? what is computation?* The reply: **logic is logic**, and here's a demonstration.

> **Logic is logic.** What exists is consistent with itself.
> **Mathematics is logic made arbitrary** (arbitrated, not random). We choose the rules and commit to them.
> **Computation is mathematics automated into complexity.** Run the rules enough times and you get a falling-block game out of Murr.
>
> — Kham. "Logic" here means the coherence of what exists, not any particular formal logic: those are arbitrated systems, so they count as mathematics.
 It's surrealist abstractism computational folk art. Its sibling is the [JM Convergence Engine](https://github.com/ConsciousNode/JM-Convergence-Engine).

## What the data said

| Phase | Result |
|---|---|
| 1. Collection | 287 episodes, every challenge and every Joker's outcome, cited, collected blind |
| 2a. Radix | **4 digits, not 3**: R (refused), N (no decision / passed / safe / tied / won), S (sat out), L (lost) |
| 2b. Arithmetic | **Murr is just a seat** (T1, p 0.70). **The reduction is an operation**: the punished Joker is the one with the most L+R in 140 of 143 episodes (T2). **No carry** between episodes (T3). **Stable zero**: Murr's baseline holds across both halves (T4) |
| 3. Architecture | The Murr Tape (417 digits) is the ROM. Read through the show's one confirmed rule, it outputs 28 punishment masks, and it punishes Murr's own seat most often. So do the controls: any honest stream computes |
| 4. The machine | REDUCE turns out to be universal (it builds NAND), so every gate in the CPU is one REDUCE. 8-bit **quytes** of four **quaits**, a 160×120 four-colour screen, the SafePass language, and **SafeFall**, a complete falling-block game running on the REDUCE CPU |

"Balanced" here means *measured against Murr's baseline* (addendum 1). It doesn't mean the number-system sense, which radix 4 can't satisfy.

> *"Base 4 is just try-hard binary, and we committed to it."* — Kham
>
> It's literally true: every quait is exactly two bits wearing a trench coat. Murr's chaos was binary all along.

## Where things are

- `index.html`: the Murranary fantasy computer (Phase 4, accepted). Boot ROM, desktop, assembler, SafePass, SafeFall.
- `CONCEPT.md`: the idea, as written before any data.
- `CODEBOOK.md`, `PREREGISTRATION*.md`: every rule, committed before the step it governs.
- `data/`: the collected outcomes and their checks.
- `analysis/phase2b/post-hoc/`: a post-hoc, non-preregistered check of how small a gap T1 could detect (about 0.10 TVD). It changes no verdict. See `T1-POWER.md`.
- `analysis/phase2a` … `analysis/phase4`: each build as delivered, its audit, and the real runs (`RESULTS.md` in 2b and 3).

## Credit

Concept and method: Kham (ConsciousNode SoftWorks). Framing: Ren Interim. Preregistrations, specs and audits: Kehai Interim. Builds: Gemini Neon. James S. Murray: unwitting computational substrate. Brian Quinn, Sal Vulcano, Joe Gatto and the guest Jokers: unwitting control group. The fans who keep the episode records: the reason there's any data at all.

Facts only: no clips, frames, quotes or transcripts from the show are published here.

---

> ⚠️ **NOTICE TO THE ADEPTUS MINISTORUM:** This is a non-evil quaternary punishment machine. It contains no penitents, no chainblades and no stimms. Its only sacred function is producing punishment masks and a falling-block game. Requisition denied. The Omnissiah would like everyone to just have a nice time.
