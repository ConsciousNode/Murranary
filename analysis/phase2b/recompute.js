#!/usr/bin/env node
'use strict';

/**
 * Phase 2b — Blind Recompute Implementation (recompute.js)
 *
 * Independent implementation of T1 and T2 (statistics, p-values, and T2 bootstrap CI)
 * from raw results.json files and the binding Phase 2b specification.
 *
 * Zero dependencies. Does NOT require pipeline.js or share helper code with it.
 * Allowed lifts (each lifted separately from radix.js):
 *   1. createRng
 *   2. applyDerivedSafe (derived-safe rule from step1IngestCollection)
 */

const fs = require('fs');
const crypto = require('crypto');

const BLIND_SEED = 20261129;
const BLIND_PERMS = 10000;
const BLIND_BOOTS = 2000;
const BLIND_DIGIT_MAP = Object.freeze({
  refused: 'R',
  no_decision: 'N',
  passed: 'N',
  safe: 'N',
  tied: 'N',
  won: 'N',
  sat_out: 'S',
  lost: 'L',
});

// ============================================================================
// Allowed Lifts (from radix.js, lifted independently)
// ============================================================================

// LIFT: radix.js createRng, unchanged
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// LIFT: radix.js step1IngestCollection (derived-safe logic), changed: standalone per-challenge derived-safe coding for blind recompute
function applyDerivedSafe(challenge, epTag) {
  const formats = new Set(['single_loser', 'scored', 'team']);
  const res = challenge.results || {};
  const names = Object.keys(res).sort();
  const hasNamedLoser =
    formats.has(challenge.format) &&
    names.some((n) => res[n] && res[n].result === 'lost');

  const out = {};
  for (const n of names) {
    const row = res[n];
    if (!row || typeof row.result !== 'string') {
      throw new Error(`Missing result for "${n}" in ${epTag}#C${challenge.index}`);
    }
    const rawOutcome = row.result;
    out[n] = rawOutcome === 'not_stated' && hasNamedLoser ? 'safe' : rawOutcome;
  }
  return out;
}

// ============================================================================
// Independent Blind Implementation (distinct function names)
// ============================================================================

function blindHashHex(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function blindStableJson(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(blindStableJson).join(',') + ']';
  const ks = Object.keys(val).sort();
  return '{' + ks.map((k) => JSON.stringify(k) + ':' + blindStableJson(val[k])).join(',') + '}';
}

function blindEpIdentifier(ep) {
  if (typeof ep.title === 'string' && ep.title.trim().toLowerCase() === 'british invasion') {
    return 'BritishInvasion';
  }
  return `S${ep.season}E${ep.episode}`;
}

function blindLexOrder(x, y) {
  return x < y ? -1 : x > y ? 1 : 0;
}

function blindPermuteInPlace(list, prng) {
  for (let i = list.length - 1; i >= 1; i--) {
    const j = Math.floor(prng() * (i + 1));
    const hold = list[i];
    list[i] = list[j];
    list[j] = hold;
  }
  return list;
}

function blindLinearPercentile(sortedVals, prob) {
  if (sortedVals.length === 0) return null;
  if (sortedVals.length === 1) return sortedVals[0];
  const pos = prob * (sortedVals.length - 1);
  const low = Math.floor(pos);
  const high = Math.ceil(pos);
  if (low === high) return sortedVals[low];
  return sortedVals[low] + (pos - low) * (sortedVals[high] - sortedVals[low]);
}

function blindAirComparator(epA, epB) {
  const idA = blindEpIdentifier(epA);
  const idB = blindEpIdentifier(epB);
  if (idA === 'BritishInvasion' && idB === 'BritishInvasion') return 0;
  if (idA === 'BritishInvasion') return 1;
  if (idB === 'BritishInvasion') return -1;
  if (epA.season !== epB.season) return epA.season - epB.season;
  if (epA.episode !== epB.episode) return epA.episode - epB.episode;
  return blindLexOrder(idA, idB);
}

function blindIngestRawCollections(collectionObjects) {
  const seen = new Map();
  const list = [];
  for (const col of collectionObjects) {
    for (const ep of col.episodes) {
      const id = blindEpIdentifier(ep);
      const sig = blindStableJson(ep);
      if (seen.has(id)) {
        if (seen.get(id) !== sig) {
          throw new Error(`Duplicate episode conflict for ${id}`);
        }
      } else {
        seen.set(id, sig);
        list.push(ep);
      }
    }
  }
  return list;
}

function blindVerifySplit(halvesObj, allEps, expSha, confSha) {
  if (blindHashHex(halvesObj.exploration.join('\n')) !== expSha) {
    throw new Error('Exploration hash mismatch in blind recompute.');
  }
  if (blindHashHex(halvesObj.confirmation.join('\n')) !== confSha) {
    throw new Error('Confirmation hash mismatch in blind recompute.');
  }
  const expSet = new Set(halvesObj.exploration);
  const confSet = new Set(halvesObj.confirmation);
  if (expSet.size !== halvesObj.exploration.length || confSet.size !== halvesObj.confirmation.length) {
    throw new Error('Duplicate key in halves list.');
  }
  for (const k of confSet) {
    if (expSet.has(k)) throw new Error(`Overlapping key ${k} in halves.`);
  }
  const allIds = new Set(allEps.map(blindEpIdentifier));
  if (allIds.size !== expSet.size + confSet.size) {
    throw new Error('Halves do not match collection size.');
  }
  for (const k of allIds) {
    if (!expSet.has(k) && !confSet.has(k)) throw new Error(`Missing key ${k} from halves.`);
  }
  return confSet;
}

function blindSeatAssignment(ep, seatConfig) {
  const jokers = Array.isArray(ep.jokers) ? ep.jokers : [];
  const jSet = new Set(jokers);
  if (jokers.length !== 4 || jSet.size !== 4) return null;

  const fixedSeats = seatConfig.seats.filter((s) => s !== seatConfig.guest_seat);
  for (const s of fixedSeats) {
    if (!jSet.has(seatConfig.regulars[s])) return null;
  }

  const assignment = {};
  for (const s of fixedSeats) {
    assignment[s] = seatConfig.regulars[s];
  }
  const regularNames = new Set(seatConfig.seats.map((s) => seatConfig.regulars[s]));
  const guestSeatReg = seatConfig.regulars[seatConfig.guest_seat];
  if (jSet.has(guestSeatReg)) {
    assignment[seatConfig.guest_seat] = guestSeatReg;
  } else {
    const outsiders = jokers.filter((j) => !regularNames.has(j));
    if (outsiders.length !== 1) return null;
    assignment[seatConfig.guest_seat] = outsiders[0];
  }
  return assignment;
}

function blindDigitFromOutcome(outcome, tag) {
  if (outcome === 'not_stated') return null;
  if (Object.prototype.hasOwnProperty.call(BLIND_DIGIT_MAP, outcome)) {
    return BLIND_DIGIT_MAP[outcome];
  }
  throw new Error(`Invalid outcome "${outcome}" at ${tag}`);
}

function blindComputeT1(confEps, seatConfig) {
  const focalPos = seatConfig.seats.indexOf(seatConfig.focal);
  const tuples = [];

  for (const ep of confEps) {
    const mapping = blindSeatAssignment(ep, seatConfig);
    if (!mapping) continue;
    const epId = blindEpIdentifier(ep);
    const chs = ep.challenges.slice().sort((a, b) => a.index - b.index);
    for (const ch of chs) {
      const coded = applyDerivedSafe(ch, epId);
      const tuple = seatConfig.seats.map((s) => {
        const who = mapping[s];
        return blindDigitFromOutcome(coded[who], `${epId}#C${ch.index}:${who}`);
      });
      tuples.push(tuple);
    }
  }

  let fR = 0, fN = 0, fS = 0, fL = 0;
  let oR = 0, oN = 0, oS = 0, oL = 0;
  for (const t of tuples) {
    for (let i = 0; i < 4; i++) {
      const d = t[i];
      if (d === null) continue;
      if (i === focalPos) {
        if (d === 'R') fR++; else if (d === 'N') fN++; else if (d === 'S') fS++; else fL++;
      } else {
        if (d === 'R') oR++; else if (d === 'N') oN++; else if (d === 'S') oS++; else oL++;
      }
    }
  }
  const fSum = fR + fN + fS + fL;
  const oSum = oR + oN + oS + oL;
  if (fSum === 0 || oSum === 0) {
    return { observed: null, p_value: null };
  }
  const obsTvd =
    0.5 *
    (Math.abs(fR / fSum - oR / oSum) +
      Math.abs(fN / fSum - oN / oSum) +
      Math.abs(fS / fSum - oS / oSum) +
      Math.abs(fL / fSum - oL / oSum));

  const prng = createRng(BLIND_SEED);
  let ge = 0;
  const work = new Array(4);
  for (let iter = 0; iter < BLIND_PERMS; iter++) {
    let nfR = 0, nfN = 0, nfS = 0, nfL = 0;
    let noR = 0, noN = 0, noS = 0, noL = 0;
    for (let u = 0; u < tuples.length; u++) {
      const t = tuples[u];
      work[0] = t[0]; work[1] = t[1]; work[2] = t[2]; work[3] = t[3];
      blindPermuteInPlace(work, prng);
      for (let i = 0; i < 4; i++) {
        const d = work[i];
        if (d === null) continue;
        if (i === focalPos) {
          if (d === 'R') nfR++; else if (d === 'N') nfN++; else if (d === 'S') nfS++; else nfL++;
        } else {
          if (d === 'R') noR++; else if (d === 'N') noN++; else if (d === 'S') noS++; else noL++;
        }
      }
    }
    const nfSum = nfR + nfN + nfS + nfL;
    const noSum = noR + noN + noS + noL;
    if (nfSum > 0 && noSum > 0) {
      const tvd =
        0.5 *
        (Math.abs(nfR / nfSum - noR / noSum) +
          Math.abs(nfN / nfSum - noN / noSum) +
          Math.abs(nfS / nfSum - noS / noSum) +
          Math.abs(nfL / nfSum - noL / noSum));
      if (tvd >= obsTvd) ge++;
    }
  }

  return {
    observed: obsTvd,
    p_value: (1 + ge) / (1 + BLIND_PERMS),
  };
}

function blindComputeT2(confEps) {
  const usable = [];
  for (const ep of confEps) {
    if (!Array.isArray(ep.punished) || ep.punished.length === 0) continue;
    if (ep.punishment_basis === 'not_stated') continue;
    const jSet = new Set(ep.jokers || []);
    if (ep.punished.some((p) => !jSet.has(p))) continue;

    const epId = blindEpIdentifier(ep);
    const tally = new Map();
    for (const j of ep.jokers) tally.set(j, 0);

    const chs = ep.challenges.slice().sort((a, b) => a.index - b.index);
    for (const ch of chs) {
      const coded = applyDerivedSafe(ch, epId);
      for (const j of ep.jokers) {
        const d = blindDigitFromOutcome(coded[j], `${epId}#C${ch.index}:${j}`);
        if (d === 'L' || d === 'R') {
          tally.set(j, tally.get(j) + 1);
        }
      }
    }

    let hi = -Infinity;
    for (const v of tally.values()) if (v > hi) hi = v;
    const maxers = new Set();
    for (const [j, v] of tally.entries()) if (v === hi) maxers.add(j);

    const isHit = ep.punished.every((p) => maxers.has(p)) ? 1 : 0;
    const orderedJokers = ep.jokers.slice().sort(blindLexOrder);
    usable.push({ orderedJokers, maxers, k: ep.punished.length, isHit });
  }

  const m = usable.length;
  if (m === 0) {
    return { observed: null, p_value: null, ci_95: null };
  }

  let hits = 0;
  for (const u of usable) hits += u.isHit;
  const obsShare = hits / m;

  const permPrng = createRng(BLIND_SEED);
  let ge = 0;
  for (let iter = 0; iter < BLIND_PERMS; iter++) {
    let iterHits = 0;
    for (let e = 0; e < m; e++) {
      const u = usable[e];
      const copy = u.orderedJokers.slice();
      blindPermuteInPlace(copy, permPrng);
      let ok = true;
      for (let i = 0; i < u.k; i++) {
        if (!u.maxers.has(copy[i])) {
          ok = false;
          break;
        }
      }
      if (ok) iterHits++;
    }
    if (iterHits / m >= obsShare) ge++;
  }

  const bootPrng = createRng(BLIND_SEED);
  const draws = new Float64Array(BLIND_BOOTS);
  for (let b = 0; b < BLIND_BOOTS; b++) {
    let bHits = 0;
    for (let i = 0; i < m; i++) {
      const pick = Math.floor(bootPrng() * m);
      bHits += usable[pick].isHit;
    }
    draws[b] = bHits / m;
  }
  const sortedDraws = Array.from(draws).sort((a, b) => a - b);

  return {
    observed: obsShare,
    p_value: (1 + ge) / (1 + BLIND_PERMS),
    ci_95: [blindLinearPercentile(sortedDraws, 0.025), blindLinearPercentile(sortedDraws, 0.975)],
  };
}

function executeBlindRecompute(collectionObjects, halvesObj, expSha, confSha, seatConfig) {
  const allEps = blindIngestRawCollections(collectionObjects);
  const confSet = blindVerifySplit(halvesObj, allEps, expSha, confSha);
  const confEps = allEps
    .filter((ep) => confSet.has(blindEpIdentifier(ep)))
    .sort(blindAirComparator);

  return {
    T1: blindComputeT1(confEps, seatConfig),
    T2: blindComputeT2(confEps),
  };
}

function blindCliRun() {
  const argv = process.argv;
  const cols = [];
  let halvesPath = null;
  let expSha = null;
  let confSha = null;
  let seatsPath = null;

  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--collection' || a === '--input') && i + 1 < argv.length) cols.push(argv[++i]);
    else if (a === '--halves' && i + 1 < argv.length) halvesPath = argv[++i];
    else if (a === '--sha-exploration' && i + 1 < argv.length) expSha = argv[++i];
    else if (a === '--sha-confirmation' && i + 1 < argv.length) confSha = argv[++i];
    else if (a === '--seats' && i + 1 < argv.length) seatsPath = argv[++i];
  }

  if (cols.length === 0 || !halvesPath || !seatsPath) {
    console.error(
      'Usage: node recompute.js --collection <results.json> [--collection ...] --halves <halves.json> ' +
        '--sha-exploration <hex> --sha-confirmation <hex> --seats <seats.json>'
    );
    process.exit(1);
  }

  const colObjs = cols.map((fp) => JSON.parse(fs.readFileSync(fp, 'utf8')));
  const halvesObj = JSON.parse(fs.readFileSync(halvesPath, 'utf8'));
  const seatConfig = JSON.parse(fs.readFileSync(seatsPath, 'utf8'));

  const out = executeBlindRecompute(colObjs, halvesObj, expSha, confSha, seatConfig);
  console.log(JSON.stringify(out, null, 2));
}

if (require.main === module) {
  blindCliRun();
}

module.exports = {
  createRng,
  applyDerivedSafe,
  executeBlindRecompute,
};