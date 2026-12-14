# T1 power check (post-hoc)

*Written 2026-12-13 by Vael Interim, after Phase 2b's verdicts were final. This was **not preregistered**, it is **not part of the Holm family**, and it changes no verdict. It only says how small a difference T1 could have seen. `RESULTS.md` stays as written.*

## Question

T1 reported **"Murr is just a seat"** (TVD 0.0325, raw p 0.7035). The prereg words that verdict as the default outcome of a non-rejection, so the data do not show Murr and the others are *equal*. This check asks: **how large a gap between Murr's digit distribution and the other seats' could T1 have detected?**

## Method

Inputs are taken from `real-run/confirm-report.json` (confirmation half, T1):

- 281 challenges. Murr (seat B) has 197 digits and the other three seats together have 575. Missing digits are about 30% per seat.
- Rest-of-seats distribution: R 47, N 216, S 68, L 244 of 575 (0.0817 / 0.3757 / 0.1183 / 0.4243).

The simulation then repeats T1 as written:

1. Generate 281 challenge words. Each seat is present with the observed rate and its digit is drawn from a distribution.
2. The three other seats draw from the rest distribution. Murr draws from the same distribution with mass `δ` moved between two digits, so the planted TVD is exactly `δ`. Three directions are tried: N→L, N→R, L→S.
3. Run T1: the statistic is TVD between Murr and the rest, the null shuffles each challenge's whole 4-tuple (missing marks included), one-sided, 400 permutations.
4. Repeat 200 times per cell and report the share with p < 0.05.

Seed 20261213. Script: `t1_power_sim.py`, SHA-256 `0cf5994c4604816753290c88d87badb41a4f7db8d2473aba166020a2b5736c0d`. Full output: `t1_power_sim_output.txt`. A rerun reproduces it exactly.

## Results

**Null reference (identical seats, 2000 draws).** Mean TVD 0.0521, median 0.0485, 95th percentile 0.0972. The real observed 0.0325 is *below* the null median: the real seats look more alike than chance alone would make them. In the simulation P(null TVD ≥ 0.0325) = 0.778, against the real run's 0.7035.

**Size.** With no planted difference, 1.5% of tests were significant at 0.05 (the test is slightly conservative).

**Power at α = 0.05:**

| Planted TVD | N→L | N→R | L→S |
|---:|---:|---:|---:|
| 0.04 | 0.17 | 0.17 | 0.12 |
| 0.06 | 0.30 | 0.37 | 0.33 |
| 0.08 | 0.56 | 0.61 | 0.54 |
| **0.10** | **0.72** | **0.82** | **0.78** |
| 0.12 | 0.89 | 0.93 | 0.94 |
| 0.15 | 0.95 | 1.00 | 0.99 |

## Reading

T1 reaches about 80% power at a TVD of roughly **0.10**, which is about ten points of probability mass moved between digits. Gaps of 0.04 to 0.06 would usually be missed.

So the supported reading of "Murr is just a seat" is: **no difference larger than about 0.10 TVD at this sample size.** It does not exclude a small Murr effect. This agrees with Addendum 3, where the exploration L gap of about 0.07 shrank below 0.03 on confirmation, as its 1.5 SE warning allowed.

## Limits

- **A re-creation, not the real words.** The simulation draws digits independently and makes seat presence independent across seats. The real data may have correlated missing patterns and structure by season.
- **No Holm.** Real T1 was judged under Holm across four tests, which can set a stricter threshold than 0.05, so the real detectable gap is somewhat larger than 0.10.
- **Simulation error.** 200 repeats per cell puts roughly ±3 percentage points of noise on each power figure.
- Only T1 was checked. T2 to T4 and the Sal Vulcano test are not covered here.
