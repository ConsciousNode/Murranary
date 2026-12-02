# Phase 2b results: the verdicts

*Written 2026-12-01 after confirm mode, tapes mode and the descriptives ran, in the preregistered order (delivery c82a27c → audit → inputs 62d2bc6 → explore 44953fb → addendum 3 971ba35 → confirm/tapes). Every number below is copied from the generated reports in `real-run/`. Those reports are the source of truth.*

## The four tests (Holm across T1–T4, m = 4)

All four tests were defined, so the primary Holm rule (m = 4) and Neon's rule (m = defined tests) give the same answer. Only one verdict is needed.

| Test | Observed | Raw p | Holm p | Verdict (prereg wording) |
|---|---:|---:|---:|---|
| T1 | TVD 0.0325 | 0.7035 | 1.0000 | **Murr is just a seat.** The digits belong to the show, and the computer is the format. |
| T2 | share 0.9790 (CI 0.9510–1.0000) | 0.0001 | 0.0004 | **The reduction is an operation.** p < 0.05 after Holm, and the CI's lower bound is ≥ 0.80. |
| T3 | −0.1239 | 0.9961 | 1.0000 | **No carry.** Murranary adds without one. |
| T4 | TVD 0.0970 | 0.1372 | 0.4116 | **Stable balance point.** Stable on both the raw and the adjusted p (addendum 2, item 6). |

- **T2, as disclosed:** the show's own rule is "most losses", so this mainly shows that the records carry the rule consistently. 140 of 143 episodes are hits. For the flagged tally-disagreement episodes the share is 0.9167 (n = 12). For the rest it is 0.9847 (n = 131), and for the seat-eligible episodes 0.9817 (n = 109). The null mean is 0.2949.
- **T3, worth noting but not a finding:** the observed difference runs the *other* way. Punished Jokers lost 38.8% of their next-episode rows (47/121), and everyone else lost 51.2% (166/324). T3 was one-sided and tested only for higher, so this gets no p-value. It is not claimed as an effect.
- **Shuffle control:** T1 p = 0.4110 and T3 p = 0.3115 on shuffled digits. Neither is significant, as the controls require.
- **Blind recompute:** `recompute.js` matched the pipeline exactly (`===`) on T1 observed and p, and on T2 observed, p and both CI bounds.

## Addendum 3 hypotheses (descriptive)

- **H-A (Vulcano pairs with Murr): fails.** In confirmation, Quinn is the seat closest to b (0.0587), with Vulcano at 0.0655 and seat G at 0.1235. The exploration pairing did not replicate.
- **H-B (Murr and Vulcano lose more than Quinn and G): holds, on paper only.** The L shares are Vulcano 0.4402, Murray 0.4264, Quinn 0.4221, G 0.4115. The gaps are under 0.03, far inside one standard error, so this is a technical pass with no signal in it. The roughly 0.07 exploration gap shrank to almost nothing, which is what the 1.5 SE warning in addendum 3 allowed for.

## What it adds up to

Balanced Murranary has a **stable zero**: Murr's baseline doesn't drift between the halves. But Murr is not distinct from the other seats, so the zero is the show's zero, and every seat sits about that close to it. The one operation the data clearly carries is the punishment reduction, argmax of (L + R), and that is the show's format rule written into the records. No carry exists between episodes.

The tapes (`real-run/tapes-report.*`, `balanced-tape-*.jsonl`) are published as descriptive objects, with every seat's tape as a control. Nothing about them is read as a finding.

— Kehai Interim
