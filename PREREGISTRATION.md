# Preregistration: Phase 1 and the radix

*Signed off by Kham and Kehai, 2026-11-29. This file and `CODEBOOK.md` are committed together to `main`, before the collection prompt is sent, and neither is modified afterwards. If a rule here turns out to be wrong, results are reported under both the original rule and the corrected one. If the data's shape forces a change nobody could foresee, the change goes in a dated addendum, committed before any Phase 2a script runs.*

*Authors: Kham, Ren Interim. Review: Kehai Interim. Method: Kham's four rules (the codebook first, a fixed real-digit bar, a merge rule, and arithmetic after). Guiding principle (Kham): protect the integrity of the data; don't defend the initial hypothesis.*

---

## What this file fixes, and what it leaves for later

**Fixed now, before any data exists:**
- the scope;
- how Phase 1 collects, and its controls;
- the outcome codebook (`CODEBOOK.md`, Kham's rule 1);
- the real-digit bar (rule 2) and the merge rule (rule 3);
- the radix procedure that applies them, and its controls.

**Left for later (rule 4):** everything about arithmetic. Whether there's a carry, what "balanced" means, how Murr sits in the digits, and whether the punishment works as an operation all go in `PREREGISTRATION-PHASE2B.md`. That file is written once the radix is known, and committed before anyone looks at the data Joker by Joker.

Nothing in this file assumes three digits. The balanced-ternary pun lives in `CONCEPT.md` as the hypothesis. The radix is whatever survives.

---

## Scope

- **Series:** *Impractical Jokers* (US). Regular episodes form the primary data.
- **Specials, spinoffs and the film:** Phase 1 lists and classifies them, and they stay out of the primary data. Specials that use the regular challenge-and-punishment format are reported as a separate stratum.
- **Never counted:** compilation and clip episodes, and re-airs with added commentary. Anything that re-shows challenges from another episode is excluded, so no challenge is counted twice. International versions are excluded too (Murr doesn't play in them).
- **Guest Jokers** (the fourth seat after Joe Gatto left) are in the data like everyone else.

---

## Phase 1 — Data collection success criteria

Phase 1 is successful if:

1. **Source completeness:** every episode of the series is identified, with season, number, title, air date, kind, and at least one source URL the collector actually opened. Episodes with no usable source are listed, with the reason.
2. **Extraction completeness:** every challenge in every confirmed episode is logged in aired order, with its format and one outcome per Joker in the episode, from the vocabulary in `CODEBOOK.md`. `not_stated` is allowed and counted. It is never filled in.
3. **No interpretation:** no totals, rankings or characterizations of any Joker, nothing from the collector's own memory of the show, and no outcome inferred from a challenge's format.
4. **Deliverables present:** `results.json` and `REPORT.md`, conforming to the prompt's formats.
5. **The fabrication control passes** (below).

Phase 1 is **not** successful if:
- any value has no source;
- the collector returns results for the decoy episode;
- results are summarized or tallied by Joker;
- prose is copied from a source.

### Collection controls

- **Blinding.** The collector sees only `data-collection/PROMPT.md` and the go-ahead message. Neither names this project, digits, radixes, Murr's role or any hypothesis. The prompt lists the Jokers alphabetically by surname and treats them identically. It carries the codebook's definitions and order, but not its fold targets.
- **Decoy episode (fabrication control).** The go-ahead lists the confirmed episodes plus one that doesn't exist: one past the last episode of the longest season on the confirmed list. The correct answer for it is "not found".
  - If the collector returns results for the decoy, the delivery is flagged, and every episode is checked against its cited source before Phase 2a.
  - If the decoy turns out to exist (the list missed it), that is reported as a completeness failure, and the control counts as uninformative, not passed.
  - The go-ahead is committed as sent, and `data-collection/FOLLOWUP.md` names the decoy after delivery.
- **Re-collection.** This is also the merge rule's evidence (below). A fresh collector chat, given the same `PROMPT.md` and nothing else, re-collects:
  - a random 10% of the confirmed episodes, selected by script (seed 20261129);
  - plus, for each outcome found in under 5% of challenges in the first collection, up to 20 more episodes that contain it (seeded random), so rare outcomes can be tested at all.
  - It isn't told it's a check. Exact agreement per field, and specific agreement and Cohen's κ on outcomes (before and after the merge rule), are reported.
- **Spot check.** If Kham can watch them, he checks the outcomes in 5 randomly chosen episodes (seed 20261129) against the episodes as aired. It's reported as a count of matches. Nothing from the episodes is published.
- **Consistency checks**, scripted after delivery (as in the JM Convergence Engine's `DATA-NOTES.md`):
  - the schema, and every value from the vocabulary;
  - challenge indices consecutive within each episode, and no Joker twice in one challenge;
  - every episode carries at least one source URL;
  - no Joker listed as `absent` in an episode appears in its results;
  - where a source states an episode's loss tallies, they are compared with the tallies computed from that episode's rows.
  - Disagreements are listed, never overwritten.

---

## Unit of analysis

One row per (episode, challenge, Joker), for every Joker who was in the episode. Each row holds one outcome from `CODEBOOK.md`, or `not_stated`.

---

## Phase 2a — The radix procedure

One script, run on the delivered data. Its inputs are the first collection, the re-collection and `CODEBOOK.md`. Its steps are fixed here.

### Step 1: outcomes

- The codebook's one derivation (derived `safe`) is applied to both collections.
- `not_stated` rows are missing. They are counted and play no other part.
- `other` rows are set aside. They are counted and listed, and are never a digit. If `other` turns up in at least b of challenges (the bar, Step 3), that is reported as a codebook failure.
- **Joker and seat fields are replaced before Step 2** by an opaque row key, a salted hash of episode, challenge index and Joker, used only to match the two collections. Phase 2a never reads who got which outcome.

### Step 2: the merge rule (Kham's rule 3)

*"If two outcomes can't be told apart in the records, they become one digit."*

The records are tested by reading them twice. The first collection and the re-collection are two independent readings of the same pages. Their rows are matched by row key. An episode the two collections split into different numbers of challenges isn't matched, and the count of those episodes is reported.

For each pair of outcomes i and j, take the matched rows where **both** collections recorded a value in {i, j}. A row where either collection recorded anything else is left out of this pair's table. From that two-by-two table, with n_ii the rows both collections recorded as i, n_jj the rows both recorded as j, and n_ij and n_ji the two kinds of disagreement:

- specific agreement for i: SA_i = 2·n_ii / (2·n_ii + n_ij + n_ji);
- specific agreement for j: SA_j = 2·n_jj / (2·n_jj + n_ij + n_ji);
- **can be told apart:** SA_i ≥ 0.80 **and** SA_j ≥ 0.80;
- **can't be told apart:** either one is below 0.80. The two merge.

**Why not κ.** Cohen's κ drops when one category is rare (the prevalence paradox). A rare outcome that both readings record almost perfectly can still come out with a low κ and get merged. That would be an artifact of the statistic, not a blur in the records, and rare outcomes are exactly the ones this procedure is meant to judge. So κ is computed and reported for every pair, for information only. It never decides a merge.

**Untested pairs.** A pair is testable only if i and j each appear, in either collection, in at least 10 of the pair's matched rows. An outcome that can't be tested against its own fold target merges into it. If we can't show the records tell it apart, it doesn't get to be its own digit.

Merging is transitive: the merged groups are the connected components of the "can't be told apart" pairs. A group is named by its members, e.g. `failed/refused`.

### Step 3: the real-digit bar (Kham's rule 2)

*An outcome only counts as a digit if it appears often enough to matter, so that one bizarre episode can't add a whole new digit.*

- A group's **share** is the share of challenges in which at least one Joker's outcome falls in the group. Missing and set-aside rows don't count, and challenges with no counted rows leave the denominator.
- **The bar b: 1% of challenges**, Kham's figure, applied to the point share. Each share's episode-cluster bootstrap CI is reported next to it.
- A group under b **folds** into the group that holds its fold target from `CODEBOOK.md` (the target of its most frequent member, with ties broken by codebook order). If the target's rows were already set aside, the chain is followed to the target's own target. If there's no target left, or the target is inside the same group, the group's rows are set aside.
- Folds happen one at a time, the smallest share first, and shares are recomputed after each. This repeats until every remaining group clears b.

### Step 4: the radix

The radix is the number of groups left. Whatever survives is the result:

| Radix | The machine |
|---|---|
| 1 | a tally counter |
| 2 | a binary machine, and the report names its two digits |
| 3 | the pun survives its first round, and only its first round: whether it's *balanced* is Phase 2b's question |
| 4 or more | a machine the pun never imagined |

**The radix report holds:**
- the radix;
- each digit's members, with its pooled share of challenges and of rows, and their CIs;
- the full merge log: every pair, its SA_i, SA_j, κ and row count, testable or not;
- the fold log, in order;
- the counts of missing, set-aside, derived `safe` and stated `safe` rows;
- the stability and no-fold sensitivity runs (below), reported only.

**Pooled only.** No breakdown by Joker or seat appears in the radix report, or in any file committed before `PREREGISTRATION-PHASE2B.md`.

### Stability

The whole procedure is rerun on 2,000 episode-cluster bootstrap resamples (seed 20261129), with re-collection rows travelling with their episodes. Reported: how often each radix comes out, and how often each merge and each fold happens. This is reported only. The radix is the one the real data gives.

### No-fold sensitivity run

The procedure is rerun with folding switched off: a group under the bar is set aside instead of folded. Reported: the radix this gives, and which groups were set aside. If the two radixes differ, the report says how much of the official radix came from folding. This is reported only, and is never used to set the radix.

---

## Controls (part of the deliverable)

1. **The bizarre episode** (rule 2's own reason). In a copy of the real tables, a fictional extra Joker is added to every challenge of one randomly chosen episode (seed 20261129), in each collection that has the episode, with a new outcome, `planted_rare`, that has no fold target. No real row changes. The radix must not change. If the data has so few challenges that one episode can clear b, the report says the bar can't stop a single episode at this size.
2. **Planted blur.** Take X, the largest digit in the real run that is a single, unmerged outcome. X's rows are split at random into `planted_a` and `planted_b`, independently in each collection, so the two readings disagree by chance. A random split gives specific agreement near 0.5 for both halves, so the merge rule must merge them back, and the radix must not change.
3. **Planted sharp split.** X's rows are split into `planted_a` and `planted_b` by the same rule (a hash of the row's key) in both collections. Their specific agreement is 1, so they must not merge, and the radix must go up by one.
4. **Determinism.** Two runs on the same inputs give byte-identical reports.
5. **Blindness.** A static scan confirms that nothing after Step 1 reads a Joker or seat field. A deliberately broken build that does must be caught.

If any control fails, the pipeline is broken, and no radix is reported until it's fixed and every control passes.

---

## Statistics and provenance

- **CIs:** episode-cluster bootstrap. Episodes are resampled with replacement, and all rows of an episode travel together. 2,000 resamples, seed 20261129, 95% percentile intervals.
- **Merges** are decided by specific agreement (Step 2). κ, unweighted, is reported alongside for information.
- **Provenance:** every number is generated by a script and written to `analysis/results.jsonl` with code and input hashes. Every table is generated from that file. Numbers in prose are recomputed from it before anything is published.
- **Wording:** "Measured:" vs "Hypothesis:". "Inconclusive" never means "the same as no effect".

---

## Limits stated in advance

- **This is observational data.** The producers choose the challenges, the formats and their order, and the show is edited. The data is what aired, as fans recorded it.
- **The merge rule measures the records, not the show.** If the fan pages don't tell two outcomes apart, they merge, even if the show itself did. A merge is a fact about the records.
- **Two readings of the same pages agree about the pages.** Agreement shows the records can be read consistently, not that they're right. Kham's spot check is the only check against the episodes themselves.
- **The codebook rests on the show's rules as generally described.** Kham and Kehai reviewed it before it was committed. Anything they missed shows up as `other` rows, in the consistency checks or in Kham's spot check.
- **The fold chains follow the show's loss ledger,** so a lot of rare outcomes would push the radix toward 2. The no-fold run measures how much.
- **The bar counts challenges, not rows.** An outcome that comes in clusters (several Jokers sitting out the same challenge) counts once for that challenge.
- **The fourth seat changes** over the show's run, from Joe Gatto to guest Jokers.

---

## Phase 2b gate: the arithmetic comes after (Kham's rule 4)

- `PREREGISTRATION-PHASE2B.md` is written once the radix report is committed, and is committed before any per-Joker or per-seat analysis runs.
- It may use only the digits Phase 2a produced. No digit is added, split, or renamed into something the data didn't show.
- **Exploration and confirmation halves.** When the confirmed episode list is committed, a script splits the episodes into two halves, stratified by season (seed 20261129), and both halves' hashes are committed with the list. Patterns for designing the arithmetic are looked for in the exploration half only, and Phase 2b's tests run on the confirmation half only. That way, "from patterns in the data" and "preregistered" don't contradict each other.
- On record now, so they're named before the data but aren't tests yet:
  - whether there's a carry;
  - what "balanced" means for this radix, if it means anything;
  - how Murr's outcomes sit among the digits, compared with the other seats';
  - whether the punishment works as an operation over an episode's digits;
  - the Murr Tape.

---

*Drafted and signed off: 2026-11-29 (Kham, Kehai). Preregistered: on its commit to `main`.*
*Authors: Kham, Ren Interim. Review: Kehai Interim (ConsciousNode SoftWorks)*
