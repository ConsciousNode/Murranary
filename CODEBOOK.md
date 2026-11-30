# Outcome Codebook

*Approved by Kham and Kehai, 2026-11-29. Kham's rule 1: the codebook comes first, written from how the show's rules work, not from tallying episodes. No episode has been looked at to write it. It is committed to `main` together with `PREREGISTRATION.md`, before the collection prompt is sent, and is not modified afterwards. An outcome nobody foresaw is handled by the `other` entry below, never by editing this file after data exists.*

---

## The show's rules this rests on

As the show's format is generally described, reviewed by Kham and Kehai before any data. Every definition below leans on them:

1. In each challenge, each Joker who plays either takes a loss or doesn't. Losses are what the show counts.
2. Some challenges judge each Joker on their own task, with a thumbs up or a thumbs down each.
3. Some challenges are contests that name a winner, a loser, or both. The Jokers who are neither aren't judged individually.
4. A Joker who refuses to do what they're told gets a thumbs down.
5. Some challenges are played in teams, which win or lose together.
6. Not every Joker plays every challenge.
7. At the end of an episode, the Joker with the most losses is punished, with ties settled in the episode.

Rule 7 is about episodes, not challenges, so the punishment is recorded per episode and is not an outcome here.

---

## Outcomes a Joker can get in one challenge

The collector records exactly one outcome per Joker per challenge: the first entry in this list that the source's words support. The order puts the more specific outcome first, so that, for example, a refusal isn't swallowed by the thumbs down it earned.

| # | Outcome | Definition | Fold target |
|---|---|---|---|
| 1 | `refused` | The source says the Joker refused, or wouldn't do what they were told, in this challenge. (Rule 4 gives a refusal a thumbs down. It is still recorded as `refused`.) | `failed` |
| 2 | `tied` | The challenge ended with this Joker level with another, and the source doesn't say which of them won or lost. | `no_decision` |
| 3 | `no_decision` | The source says the challenge gave this Joker no result: abandoned, voided or cut short. | `safe` |
| 4 | `sat_out` | In the episode, but didn't take part in this challenge. | none |
| 5 | `won` | Named the winner, or on the winning team. | `passed` |
| 6 | `lost` | Named the loser, came last, or on the losing team. | none |
| 7 | `passed` | Judged on their own task and given a thumbs up, or said to have passed or succeeded. | `safe` |
| 8 | `failed` | Judged on their own task and given a thumbs down, or said to have failed. | `lost` |
| 9 | `safe` | Took part and wasn't the loser, without being said to have passed or won. | none |
| 10 | `other` | Anything a source records that fits none of the above. A few words in the collector's own words go in `note`. | never a digit |

**Not outcomes:**
- `not_stated`: the source doesn't say. This is missing data. It is never counted as an outcome, and never as any digit.
- A Joker who isn't in the episode at all is listed at the episode level and has no rows.

---

## The fold targets

The last column is used only by the radix procedure in `PREREGISTRATION.md`, when an outcome is too rare to be a digit (rule 2) or can't be told apart from its target in the records (rule 3). The collector never sees it.

The targets follow the show's own ledger (rule 1):
- `refused` → `failed` → `lost`: a refusal earns a thumbs down, and a thumbs down counts as a loss.
- `won` → `passed` → `safe`: a favourable verdict, then no loss at all.
- `tied` → `no_decision` → `safe`: no result, so no loss is counted.
- `lost`, `safe` and `sat_out` are roots. They fold into nothing.
- `other` is never a digit. Its rows are set aside and counted.

`sat_out` is a real outcome: a Joker in the episode who did not take part in a challenge. It can become a digit if it clears the bar. The decision was made before any data, by Kham.

---

## Challenge formats

Recorded per challenge, as the source describes it:

| Format | Definition |
|---|---|
| `pass_fail` | Each Joker is judged on their own task (rule 2). |
| `single_loser` | Exactly one Joker is named the loser of the challenge (rule 3). |
| `scored` | Points or a ranking decide the loser. |
| `team` | The Jokers win or lose as teams (rule 5). |
| `other` | Anything else, with a few words in `note`. |
| `not_stated` | The source doesn't say. |

---

## The one derivation

Done by our script after delivery, never by the collector:

In a challenge whose recorded format gives a verdict only to the loser or losers (`single_loser`, `scored` or `team`), a Joker who played, is recorded `not_stated`, and isn't a named loser is coded `safe`, flagged `derived`.

No other outcome is ever derived. Derived and stated `safe` rows are counted separately.

---

## Recorded per episode, for later

Not outcomes, and not used by the radix procedure:
- who was punished, and the basis the source gives (`most_losses`, `tiebreaker`, `multiple`, `none`, `other`, `not_stated`);
- the episode's loss tallies, only where a source states them;
- each Joker's points in a `scored` challenge, where a source gives them.

*Drafted and approved: 2026-11-29. Authors: Kham, Ren Interim. Review: Kehai Interim (ConsciousNode SoftWorks).*
