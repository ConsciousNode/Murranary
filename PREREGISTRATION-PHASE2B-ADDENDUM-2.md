# Phase 2b addendum 2: operational definitions for the build

*Committed 2026-12-01, together with `analysis/PROMPT-PHASE2B.md` and before it is sent. No exploration-half or confirmation-half analysis has been run. Nothing here was chosen by looking at data. Kham decided that Gemini Neon builds the instrument and Kehai audits it.*

The definitions in `analysis/PROMPT-PHASE2B.md` ("Digits", "Seats", "Definitions", "Tests") are adopted as the operational reading of T1–T4, the tapes and the shuffle control. Where `PREREGISTRATION-PHASE2B.md` or addendum 1 left room, it is settled as follows.

## Settled here

1. **Seat eligibility.** An episode is eligible when it has exactly 4 Jokers and Murray, Quinn and Vulcano are all present.
   - Seat G is Gatto if present, otherwise the single non-regular.
   - All other episodes are ineligible and listed with the reason.
   - This needs no departure date: from S9E18 on, Gatto is simply absent.
2. **T1** shuffles each challenge's whole 4-tuple, missing marks included. Missing digits are dropped after the shuffle.
3. **T2** runs over the Jokers named in each episode, seat-eligible or not, because it is about Jokers, not seats.
   - "Falls inside the argmax set" means **every** punished Joker is in it.
   - The seat-eligible-only share is reported as a descriptive companion.
   - The episodes whose stated tallies disagreed (`data/CHECK-ALL.md`) are included and also reported separately.
4. **T3** uses a pair only when **both** consecutive episodes are in the confirmation half. The "previous" episode is the one immediately before in air order, among all delivered episodes.
   - This literal reading keeps the confirmation-only rule, at the cost of fewer pairs.
   - If either group is empty, T3 is reported as undefined. It is not reported as "no carry".
5. **T4** shuffles half labels within each season, over eligible episodes, keeping each season's counts. British Invasion is its own stratum.
6. **T4 and Holm.** T4's verdict is "stable" when its Holm-adjusted p ≥ 0.05, as addendum 1 says. This is noted honestly: adjusting makes "stable" easier to reach. So T4's raw p is reported beside the adjusted p, and both verdicts are stated.
7. **p-values:** (1 + #{null ≥ observed}) / 10,001. Each test uses a fresh mulberry32 stream with seed 20261129.
8. **Tapes** cover seat-eligible episodes in both halves.
   - If a tape has an odd number of digits, one leading `0` is added before hex conversion. This leaves the value unchanged.
   - The balanced tape is the running vector (count of digit d so far) − k·b[d].
9. **Imbalance descriptives** (addendum 1): per seat and per season, as the explore mode defines them. Confirmation-half descriptives come only after T1–T4 have run.
10. **Exploration hypotheses** found by Kehai in explore mode go into addendum 3. Addendum 3 is committed before confirm mode runs. Tests named in it are run with the same pipeline primitives, or by a script audited the same way.

## Workflow

1. Neon builds the instrument on synthetic data.
2. The delivery is committed as delivered.
3. Kehai audits it under the argon-spec rules.
4. Kehai runs explore mode, writes addendum 3, commits it, and only then runs confirm mode and tapes mode.
