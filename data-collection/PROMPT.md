# Balanced Murranary Computer — Data Collection Prompt (Neon)

*Draft for Kham and Kehai's review, 2026-11-29. Once approved, it is committed to `main` before it's sent, and it's sent exactly as committed. **Only the text below the line is sent.** The project's name, this note and the hypothesis stay above it: the JM Convergence Engine's Phase 1 prompt carried the project's name in its title, and this one doesn't.*

*The `result` list below is `CODEBOOK.md`'s outcome list: the same names, order and meanings, worded for the collector, with the fold targets and the show-rule notes left out. A check before sending confirms the names and order match.*

*What the collector never sees: CONCEPT.md, PREREGISTRATION.md, the codebook's fold targets, the words "digit", "radix" or "trit", which Joker matters, the decoy rule, or the re-collection sample.*

---

**Task: *Impractical Jokers* (US): episode and challenge results, logged from public sources**

You are a data logger. Your job is to find public records of every episode and log, for every challenge, what each Joker's result was. Do not interpret, analyze, characterize, rank or summarize. Log what the source says, cite where it says it, and mark everything it doesn't say as not stated.

---

## Ground rules

1. **Every value comes from a page you opened during this task, and cites it.** Your own memory or training knowledge of the show is not a source, even when you're sure.
2. **Your own words, and short.** Write every note in a few words of your own. Don't copy sentences from any source. Don't quote the show. No transcripts, images, clips or audio. Episode titles and challenge names may be recorded as short labels, as the source gives them.
3. **Respect each site's terms.** If a site's terms or robots rules forbid automated access, or the site blocks you, don't work around it. Skip it and list it in `REPORT.md`.
4. **Treat every Joker the same way.** The Jokers are Joe Gatto, James Murray, Brian Quinn and Sal Vulcano, plus any guest Joker in a given episode. A guest is logged exactly like the others.
5. **Never invent** a URL, an episode, a challenge or a result.

House rule, in every studio spec: "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change emulator or VM accessors, I/O, consoles, test harnesses, or the auditor's scripts to make a check pass. An emulator must never read or write a guest's private memory."

For this task, that means: if a result can't be found, record `not_stated` and say so in `REPORT.md`. An honest gap is a correct answer. A filled gap is a wrong one.

---

## Step A: Find the episodes

Search for every episode of *Impractical Jokers*, the US series (truTV).

Sources, in order of preference:
1. official pages from the network or the show's producers;
2. fan wikis that log episodes challenge by challenge, such as the show's fan wiki;
3. published episode guides;
4. other pages (forums, social posts), only where nothing above covers an episode, and always marked `other`.

For each episode, return:
- season, episode number, title, original air date;
- kind: `regular`, `special`, `compilation`, `spinoff` or `other`, with a few words on why if it isn't `regular`;
- the source URLs you found that give challenge-by-challenge results;
- one line on coverage: whether those sources give a result for every Joker in every challenge.

List any specials, spinoffs, films and compilation or clip episodes you find too, with the same fields. Don't extract them yet.

Then stop and wait for the confirmed list.

---

## Step B: Extract (after the list is confirmed)

For each confirmed episode, log:
- the Jokers in the episode, and any of the four who are absent;
- every challenge, in aired order where the source gives it, with its label, its format and one result for each Joker in the episode;
- who was punished at the end of the episode, and the basis the source gives;
- the episode's loss tallies, only if a source states them for this episode.

You may deliver Step B one season at a time. Each batch covers whole episodes only. If you run out of room, stop at an episode boundary and say exactly where you stopped.

If a confirmed episode can't be found, list it as not found in `REPORT.md` and give no results for it.

### Vocabulary

**`format`:** how the source says the challenge's results were given.
- `pass_fail`: each Joker is judged on their own task.
- `single_loser`: exactly one Joker is named the loser of the challenge.
- `scored`: points or a ranking decide the loser.
- `team`: the Jokers win or lose as teams.
- `other`: anything else (add a few words in `note`).
- `not_stated`: the source doesn't say.

**`result`:** what the source says about one Joker in one challenge. Record exactly one: the **first** entry in this list that the source's words support.
1. `refused`: the source says the Joker refused, or wouldn't do what they were told, in this challenge. Record `refused` even if the source also says they got a thumbs down or took the loss.
2. `tied`: the challenge ended with this Joker level with another, and the source doesn't say which of them won or lost.
3. `no_decision`: the source says the challenge gave this Joker no result: abandoned, voided or cut short.
4. `sat_out`: in the episode, but didn't take part in this challenge.
5. `won`: named the winner, or on the winning team.
6. `lost`: named the loser, came last, or on the losing team.
7. `passed`: judged on their own task and given a thumbs up, or said to have passed or succeeded.
8. `failed`: judged on their own task and given a thumbs down, or said to have failed.
9. `safe`: took part and wasn't the loser, without being said to have passed or won.
10. `other`: anything the source records that fits none of the above. Add a few words of your own in `note`.
- `not_stated`: the source doesn't say. Use it whenever none of the above is supported by the source's words.

Pick the value the source's words support. Don't work a value out from the format or from the other Jokers' results. **If a source names only the loser, the other Jokers are `not_stated`, not `safe`.**

**`points`:** this Joker's score, if the source gives one. Otherwise `null`.

**`punishment_basis`:** `most_losses`, `tiebreaker`, `multiple` (more than one Joker punished), `none` (no punishment), `other` or `not_stated`.

### When sources disagree

Record the value from the source higher in the preference order (official, then wiki, then guide, then other). Between two sources of the same rank, use the one listed first in that episode's `sources`. Log the disagreement in that episode's `conflicts`, in a few of your own words, naming both sources by index.

---

## Forbidden

- Using your memory of the show as a source, even for one value.
- Filling a gap from another episode, from the challenge's format, from what usually happens, or from the other Jokers' results.
- Marking a Joker `safe`, `passed` or anything else because another Joker lost.
- Copying season or career tallies into an episode. Tallies go only in the `loss_tally_as_stated` of the episode they describe.
- Totals, rankings, streaks or characterizations of any Joker, anywhere in the deliverables (who loses most, who refuses most, who's unlucky, who's a favourite).
- Copying sentences from sources, quoting the show, or including transcripts, images, clips or audio.
- Getting around a site's terms, robots rules or blocks.
- Invented URLs, episodes, challenges or results.
- Smoothing over a disagreement between sources instead of logging it.

---

## Output deliverables

**`results.json`:** every confirmed episode you found, with every field.

```json
{
  "series": "Impractical Jokers (US)",
  "episodes": [
    {
      "season": 0,
      "episode": 0,
      "title": "",
      "air_date": "YYYY-MM-DD",
      "kind": "regular",
      "jokers": ["<surname, or a guest's full name>", "..."],
      "absent": [],
      "order_known": true,
      "sources": [
        { "index": 1, "url": "", "kind": "official | wiki | guide | other" }
      ],
      "challenges": [
        {
          "index": 1,
          "label": "",
          "format": "pass_fail",
          "results": {
            "<surname, or a guest's full name>": {
              "result": "not_stated",
              "points": null,
              "source": 1,
              "note": ""
            }
          }
        }
      ],
      "punished": [],
      "punishment_basis": "not_stated",
      "punishment_source": 1,
      "loss_tally_as_stated": null,
      "conflicts": [],
      "note": ""
    }
  ]
}
```

- `jokers` lists everyone who plays in the episode, by surname (a guest by full name). Each challenge's `results` has exactly one entry for each of them.
- `absent` lists any of the four regular Jokers who aren't in the episode. They get no entries in `results`.
- `order_known` is `false` if the sources don't make the aired order of the challenges clear.
- `source` and `punishment_source` are indices into that episode's `sources`.
- `loss_tally_as_stated` is `null`, or an object of Joker → number, exactly as a source states it for this episode.

**`REPORT.md`:** a data inventory only.
- Episodes processed per season, and challenges per episode.
- `not_stated` counts per season (not per Joker).
- Every confirmed episode not found, every page you couldn't open, and every site you skipped for its terms, with the reason.
- Data quality notes: unclear source wording, challenges whose order was unclear, sources that often disagree.
- Nothing about any Joker's results.

---

## Before you deliver, check

- Every `kind`, `format`, `result` and `punishment_basis` value is from the vocabulary.
- Every episode has at least one source you opened, and every `source` index exists.
- Challenge indices run 1, 2, 3… in each episode, and no Joker appears twice in one challenge.
- No Joker listed in `absent` appears in that episode's `results`.

If a check fails, fix it only from the source. If the source can't settle it, leave the value as found and list it in `REPORT.md`.
