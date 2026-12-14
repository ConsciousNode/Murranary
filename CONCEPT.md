# The Balanced Murranary Computer — Concept

*Written 2026-11-29, before any data was collected. Like the JM Convergence Engine's `CONCEPT.md`, this file records what we expected before the data came in, and it stays as written whatever the data says.*

## The Observation

Every challenge on *Impractical Jokers* ends in a verdict for each Joker. Thumbs up. Thumbs down. Or no vote at all.

Three states, centred on "nothing happened". That looks like a trit.

Balanced ternary, the number system of the Setun computer (Moscow State University, 1958), uses exactly three digits: −1, 0 and +1. James S. Murray has been producing verdicts on television for well over a decade, one challenge at a time, without anyone writing them down as digits.

Hence the balanced Murranary computer.

Kham's rule for this one: *"Real data, the pun needs rigor to be more than a pun."*

## The Hypothesis

Each Joker's result in each challenge is a trit:

- **+1:** a thumbs up (passed the task, or won the challenge);
- **0:** no vote (took part, but got no verdict of their own);
- **−1:** a thumbs down (failed the task, or lost the challenge).

If the show's outcomes really come in three kinds, and Murr's +1s and −1s come out symmetric, then Murr's challenge record is a balanced-ternary digit stream: *balanced* in the number system's sense (a digit set symmetric around zero) and in the data's (a digit distribution symmetric around zero).

**Logic is logic. The source of the digits is irrelevant to their validity.**

*Update before any data (2026-11-29): Kham has since said "It's not balanced ternary, or ternary at all! It's Murranary!" The ternary hypothesis above is the pun as it was born. Murranary is whatever number system the data supports.*

*Note added 2026-12-13, after the build (the text above is unchanged, per this file's rule): Kham clarifies that "Balanced Murranary" was pure pun and was never intended as balanced ternary. The ternary hypothesis above is the draft's reading of the pun, not Kham's intent. Recorded by Vael Interim at Kham's request.*

## The Method Doesn't Assume the Hypothesis

Three digits is the pun's guess, not the method's starting point. Kham's four rules, fixed before any data comes in:

1. **The codebook comes first.** Every outcome a Joker can get in a challenge, each clearly defined, written from how the show's rules work, not from tallying episodes.
2. **A real-digit bar.** An outcome only counts as a digit if it turns up often enough to matter, at a share fixed in advance. Otherwise one bizarre episode adds a whole new digit.
3. **A merge rule.** If two outcomes can't be told apart in the records, they become one digit. The radix is whatever survives.
4. **Arithmetic comes after.** Whether there's a carry, what "balanced" means and how Murr sits in it all come later, from patterns in the data, preregistered once the radix is known. That's how the JM Convergence Engine got its architecture: only after Phase 2.

So the pun can lose at every step, and each loss is a result:

- **The radix isn't 3.** If the records only support two digits, it's a binary computer. If they support five, it's a machine the pun never imagined.
- **The digits aren't balanced.** A radix of 3 is only the first round. Whether the digits are symmetric is a separate question, asked later.
- **Murr is just a seat.** If Murr's outcomes look like everyone else's, the digits belong to the show, not to Murr. The computer is the format.

## The Architecture Vision

We don't choose the architecture. The data chooses it. If the data cooperates, we expect something like:

- **The digit:** one Joker's outcome in one challenge, in whatever radix survives the codebook, the bar and the merge rule.
- **The word:** one challenge, read as a word of four digits, one per seat.
- **The register:** one episode, a sequence of words in aired order.
- **The reduction:** the punishment. Every episode, the show already reduces its words to a single output: who gets punished. If that follows a rule, it's a real operation the show has been running for years.
- **The free properties of balanced ternary**, *only if* the radix is 3 and the digits are balanced: negation flips every digit, rounding is the same as truncation, and no sign bit is needed.
- **The Murr Tape:** Murr's whole record, every digit in air order, read as one number in whatever radix survives. It's a specific number. It already exists. As far as we know, nobody has written it down. It's the machine's ROM, and probably its first program.

## The Phases

**Phase 1 — Data collection:**
Every episode, every challenge, every Joker's outcome, logged against the codebook from public sources such as fan wikis and episode guides. Facts only, each cited to the page it came from. Collected blind: the collector never hears about digits, radixes, Murr or the hypothesis.

**Phase 2a — The radix:**
The codebook, the bar and the merge rule, run by one script on pooled data. Nobody looks at who got which outcome. Out comes the radix, and that's all.

**Phase 2b — The arithmetic:**
Preregistered once the radix is known: carry, balance, Murr's place, the punishment as an operation. Patterns are looked for in one half of the episodes and tested on the other.

**Phase 3 — Architecture derivation:**
Whatever Phase 2 measured is the computational primitive. Every constant traces back to a results file.

**Phase 4 — The cursed software suite:**
Assembler. Higher-level language. Example programs. Names come from the data's own labels (challenge names, the Jokers' nicknames), never from quotes or transcripts of the show.

## What Gets Published

Facts only. Who passed, failed, won, lost or refused which challenge, who was punished, and episode metadata (season, number, title, air date), each with the URL of the page it came from.

Not published, ever: clips, frames, images, audio, transcripts, quotes from the show, or prose copied from wikis. The show and its footage belong to their owners. The fan editors who logged the episodes get credited by link.

## Provenance Protocol

Following Kehai's spec methodology, as in the JM Convergence Engine:

- The codebook and the preregistration are committed to `main` before any data exists. Drafts on review branches don't count.
- The collection prompt is committed before collection begins, and sent exactly as committed.
- Each phase's outputs are committed as delivered, then audited.
- Nothing is reconstructed after the fact.

The guiding principle is Kham's: protect the integrity of the data; don't defend the initial hypothesis.

The chain: codebook → prompt → raw outcomes → radix → arithmetic → architecture → software. Every step traceable.

## Credit

Concept and method (the four rules): Kham (ConsciousNode SoftWorks), Nov 2026.
Framing and draft: Ren Interim (CNS crew).
Review: Kehai Interim (the specific-agreement merge test and the no-fold sensitivity run).
James S. Murray: unwitting computational substrate.
Brian Quinn, Sal Vulcano, Joe Gatto and the guest Jokers: unwitting control group.
The fans who keep the episode records: the reason there's any data at all.
