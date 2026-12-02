#!/usr/bin/env node
'use strict';
/**
 * Phase 2b — confirmation-half descriptives (addendum 2 item 9; addendum 3 H-A, H-B).
 * Written by Kehai after confirm mode ran, as addendum 3 item 4 says. Descriptive only:
 * no tests, no p-values, nothing added to Holm.
 *
 * Reads: the collection, halves.json (hash-checked by the pipeline's own validator),
 * seats.json, and the explore report (for b). Uses the audited pipeline's exported
 * coding functions, so the digits are the same digits the tests saw.
 */
const fs = require('fs');
const path = require('path');
const P = require('./pipeline');

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const cols = []; args.forEach((a, i) => { if (a === '--collection') cols.push(args[i + 1]); });
const halves = JSON.parse(fs.readFileSync(get('--halves'), 'utf8'));
const seats = JSON.parse(fs.readFileSync(get('--seats'), 'utf8'));
const exploreRaw = fs.readFileSync(get('--explore-report'), 'utf8');
const b = JSON.parse(exploreRaw).balance_point;
const out = get('--out');

const eps = P.mergeCollections(cols.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))).episodes;
const { confSet } = P.validateHalves(halves, eps, get('--sha-exploration'), get('--sha-confirmation'));
const conf = eps.filter((e) => confSet.has(P.getEpisodeKey(e))).sort(P.compareEpisodesAirOrder)
  .map((e) => P.codeEpisode(e, seats)).filter((e) => e.eligibility.eligible);

const counts = {}; for (const s of seats.seats) counts[s] = { R: 0, N: 0, S: 0, L: 0, missing: 0 };
for (const e of conf) for (const ch of e.challenges) seats.seats.forEach((s, i) => {
  const d = ch.word[i]; if (d === null) counts[s].missing++; else counts[s][d]++;
});
const seatRows = {};
for (const s of seats.seats) {
  const dist = P.computeDistribution(counts[s]);
  seatRows[s] = { regular: seats.regulars[s], counts: counts[s], distribution: dist, tvd_from_b: P.computeTvd(dist, b),
    deviation: Object.fromEntries(P.CONSTANTS.DIGITS.map((d) => [d, dist[d] - b[d]])) };
}
const f = seats.focal, others = seats.seats.filter((s) => s !== f);
// H-A and H-B name seats by role in addendum 3: D = Vulcano, C = Quinn, G = seat G.
const tv = (s) => seatRows[s].tvd_from_b, Ls = (s) => seatRows[s].distribution.L;
const report = {
  schemaVersion: 'phase2b-describe-confirm-v1',
  explore_report_sha256: P.sha256(exploreRaw),
  eligible_confirmation_episodes: conf.length,
  balance_point_from_explore: b,
  seats: seatRows,
  H_A: { rule: 'TVD(D,b) < TVD(C,b) and TVD(D,b) < TVD(G,b)', D: tv('D'), C: tv('C'), G: tv('G'), holds: tv('D') < tv('C') && tv('D') < tv('G') },
  H_B: { rule: "L share of B and D both above L share of C and G", B: Ls('B'), D: Ls('D'), C: Ls('C'), G: Ls('G'),
    holds: Math.min(Ls('B'), Ls('D')) > Math.max(Ls('C'), Ls('G')) },
};
void others;
const json = JSON.stringify(report, null, 2) + '\n';
const fmt = (x) => x.toFixed(6);
const md = ['# Phase 2b confirmation-half descriptives', '',
  `- Eligible confirmation episodes: ${conf.length}`, `- Explore report sha256: \`${report.explore_report_sha256}\``, '',
  '| Seat | Regular | R | N | S | L | Missing | P(L) | TVD from b |', '|---|---|---:|---:|---:|---:|---:|---:|---:|',
  ...seats.seats.map((s) => { const r = seatRows[s]; const c = r.counts;
    return `| \`${s}\` | ${r.regular} | ${c.R} | ${c.N} | ${c.S} | ${c.L} | ${c.missing} | ${fmt(r.distribution.L)} | ${fmt(r.tvd_from_b)} |`; }), '',
  `- **H-A** (${report.H_A.rule}): D ${fmt(tv('D'))}, C ${fmt(tv('C'))}, G ${fmt(tv('G'))} → **${report.H_A.holds ? 'holds' : 'fails'}**`,
  `- **H-B** (${report.H_B.rule}): B ${fmt(Ls('B'))}, D ${fmt(Ls('D'))}, C ${fmt(Ls('C'))}, G ${fmt(Ls('G'))} → **${report.H_B.holds ? 'holds' : 'fails'}**`, ''].join('\n');
fs.writeFileSync(path.join(out, 'describe-confirm.json'), json);
fs.writeFileSync(path.join(out, 'describe-confirm.md'), md);
console.log(md);
