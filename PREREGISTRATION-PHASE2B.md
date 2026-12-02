# Preregistration: Phase 2b (the arithmetic)

*Committed 2026-12-01, after the radix report (`analysis/phase2a/real-run/`, commit 0c54b3f) and **before** any analysis by Joker or seat. It is not modified afterwards. If a rule turns out to be wrong, results are reported under both the original rule and the corrected one. Anything decided after exploration goes in a dated addendum, committed before the confirmation half is touched.*

*Authors: Kham, Kehai Interim. Guiding principle (Kham): protect the integrity of the data; don't defend the initial hypothesis.*

*Disclosure carried forward from `data/CHECK-S1.md`: Kehai has seen per-Joker loss tallies for Season 1, and only Season 1, as consistency-check output. Nothing has been analysed by Joker.*

---

## What Phase 2a fixed

The radix is **4**. Every row is coded as one of these digits, or as missing:

| Digit | Members | Value |
|---|---|---|
| **R** | refused | 0 |
| **N** | no_decision, passed, safe, tied, won | 1 |
| **S** | sat_out | 2 |
| **L** | lost | 3 |

- **Values** follow the codebook order of each digit's first member: refused (#1), tied (#2), sat_out (#4), lost (#6). The rule is fixed now so that it is neutral. The values carry no meaning beyond labelling.
- `not_stated` rows remain missing. There are no `other` rows.
- The derived `safe` rule is as Phase 2a applied it: only in a challenge with a named loser.

**"Balanced" is already settled, by mathematics.** A balanced number system needs a digit set symmetric around zero (…, −1, 0, +1, …), and that requires an odd radix. Radix 4 is even, so Murranary **cannot be balanced** in the number-system sense. That is recorded as the answer to the question `CONCEPT.md` asked. It is not a test.

## Seats and words

- **Seats:** Gatto, Murray, Quinn, Vulcano. After Joe Gatto left (S9E18 onward), the guest Joker fills the Gatto seat, called **seat G**. In an episode with more than one guest, or with a regular absent, the extra or missing positions are reported and those episodes are left out of seat-level tests.
- **A word** is one challenge: 4 digits in seat order G, Murray, Quinn, Vulcano. A missing digit is written `·`.
- **A register** is one episode: its words in aired order.

## The halves

The exploration and confirmation halves were split by script (`analysis/phase1_samples.json`, seed 20261129), stratified by season:
- exploration sha256 `584692f7…`
- confirmation sha256 `fe5b2706…`

The split was made before any per-Joker view of the data. The disclosure above covers Season 1 tallies only.

- **Exploration half:** any descriptive per-Joker or per-seat view is allowed, to look for arithmetic. Every hypothesis it suggests is written into `PREREGISTRATION-PHASE2B-ADDENDUM.md` and committed **before** the confirmation half is used to test it.
- **Confirmation half:** used only for the three tests below and for tests named in the addendum. Never for exploring.

## Tests fixed now (run on the confirmation half only)

All three use 10,000 permutations, seed 20261129, one-sided where stated. Holm correction is applied across them at α = 0.05.

**T1. Is Murr just a seat?**
- Statistic: the total variation distance between Murray's digit distribution (R/N/S/L, missing excluded) and the pooled distribution of the other three seats.
- Null: within each challenge, the seat labels are exchangeable. Permute which seat is Murray's, challenge by challenge.
- **Murr is distinct** if p < 0.05 after Holm. Otherwise **Murr is just a seat**: the digits belong to the show, and the computer is the format.
- Each seat's digit distribution is reported descriptively whatever the result.

**T2. The punishment as an operation.**
- Operation: in each episode, the reduction *argmax over Jokers of (count of L + count of R)*. Ties produce the set of tied Jokers.
- Measured: the share of episodes whose recorded `punished` Joker(s) fall inside that argmax set. Only episodes with a recorded punishment and `punishment_basis` not `not_stated` are used.
- Null: the punished Joker is drawn uniformly from the episode's Jokers (permutation of the punished label within episodes). One-sided.
- **The reduction is an operation** if the share exceeds the null at p < 0.05 after Holm **and** the share's bootstrap 95% CI lower bound is at least 0.80.
- Disclosed: the show's own rule is "most losses", so this mainly measures whether the records carry that rule consistently. Episodes whose tally disagreed in `data/CHECK-ALL.md` are reported separately and included.

**T3. A carry between episodes.**
- Does a punishment carry into the next episode? Within each season, compare P(L | the Joker was punished in the previous episode) with P(L | not punished), over the next episode's rows. Missing rows are excluded.
- Null: permute the punished label among the Jokers of the previous episode. One-sided, testing for a higher L rate after punishment.
- **A carry exists** if p < 0.05 after Holm. Otherwise there is no carry, and Murranary adds without one.

## The Murr Tape (descriptive, not a test)

- Murray's digits over the **whole** collection, in air order (season, episode, challenge index), read as one base-4 number. British Invasion goes last. Missing digits are skipped, and their count is reported.
- Published as:
  - the digit string;
  - its length;
  - the number in hexadecimal (base 4 converts exactly to hex, two digits to one);
  - a sha256.
- The same tape is also computed for every other seat, as **controls**. If the Murr Tape looks special, the control tapes show whether every seat's tape looks that way.
- Nothing about the tape is interpreted as a finding unless a test in the addendum says so.

## Controls

- **Shuffle control:** each test is also run on the confirmation half with digits shuffled within each challenge. T1 and T3 must not be significant there.
- **Blind recompute:** a second script, written separately, recomputes T1 and T2 from the raw `results` files. The two must agree exactly.
- **Determinism:** two runs give byte-identical outputs.

## Not allowed

- Re-coding digits, merging, splitting or renaming digits after this commit.
- Running a confirmation-half test that isn't named here or in the addendum.
- Calling anything "balanced". Calling Murr special unless T1 says so.
