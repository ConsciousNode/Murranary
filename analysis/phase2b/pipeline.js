#!/usr/bin/env node
'use strict';

/**
 * Phase 2b — Seat Arithmetic Pipeline (pipeline.js)
 *
 * Zero-dependency deterministic Node pipeline measuring digit distributions by seat,
 * running four preregistered permutation tests (T1–T4) with Holm adjustment and
 * shuffle control, and emitting base-4 / hex / balanced tapes.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ============================================================================
// Fixed Binding Constants (DO NOT TUNE)
// ============================================================================

const CONSTANTS = Object.freeze({
  SEED: 20261129,
  PERMUTATIONS: 10000,
  BOOTSTRAP_RESAMPLES: 2000,
  ALPHA: 0.05,
  DIGITS: Object.freeze(['R', 'N', 'S', 'L']),
  DIGIT_VALUES: Object.freeze({ R: 0, N: 1, S: 2, L: 3 }),
  MISSING_SYMBOL: '·',
  MISSING_OUTCOME: 'not_stated',
  DERIVED_SAFE_FORMATS: Object.freeze(['single_loser', 'scored', 'team']),
  OUTCOME_TO_DIGIT: Object.freeze({
    refused: 'R',
    no_decision: 'N',
    passed: 'N',
    safe: 'N',
    tied: 'N',
    won: 'N',
    sat_out: 'S',
    lost: 'L',
  }),
  STOPPING_OUTCOMES: Object.freeze(['failed', 'other']),
});

// ============================================================================
// Lifted Utilities (from radix.js)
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

// LIFT: radix.js sha256, unchanged
function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

// LIFT: radix.js canonicalStringify, unchanged
function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalStringify).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
}

// LIFT: radix.js getEpisodeKey, changed: maps title:British Invasion to BritishInvasion
function getEpisodeKey(ep) {
  if (typeof ep.title === 'string' && ep.title.trim().toLowerCase() === 'british invasion') {
    return 'BritishInvasion';
  }
  if (ep.season === null || ep.season === undefined || ep.episode === null || ep.episode === undefined) {
    if (typeof ep.title === 'string' && ep.title.trim().length > 0) {
      return 'title:' + ep.title.trim();
    }
    throw new Error('Episode missing both (season, episode) and title.');
  }
  return `S${ep.season}E${ep.episode}`;
}

// LIFT: radix.js mergeCollections, unchanged
function mergeCollections(collections) {
  const episodeMap = new Map();
  const episodeOrder = [];
  let duplicateIdenticalCount = 0;

  for (let cIdx = 0; cIdx < collections.length; cIdx++) {
    const col = collections[cIdx];
    if (!col || !Array.isArray(col.episodes)) {
      throw new Error(`Invalid collection at index ${cIdx}: missing episodes array.`);
    }
    for (const ep of col.episodes) {
      const key = getEpisodeKey(ep);
      const canon = canonicalStringify(ep);
      if (episodeMap.has(key)) {
        const existing = episodeMap.get(key);
        if (existing.canon !== canon) {
          throw new Error(`Conflicting duplicate episode detected for key "${key}". Refusing to run.`);
        }
        duplicateIdenticalCount++;
      } else {
        episodeMap.set(key, { ep, canon });
        episodeOrder.push(key);
      }
    }
  }

  return {
    episodes: episodeOrder.map((k) => episodeMap.get(k).ep),
    duplicateIdenticalCount,
  };
}

// LIFT: radix.js step1IngestCollection (derived-safe logic), changed: extracted per-challenge helper returning coded outcomes without blinding
function applyDerivedSafe(challenge, episodeKey) {
  const derivedSafeFormats = new Set(CONSTANTS.DERIVED_SAFE_FORMATS);
  const resultsObj = challenge.results || {};
  const participantNames = Object.keys(resultsObj).sort();
  const format = challenge.format;
  const chIndex = challenge.index;

  const canDeriveSafe =
    derivedSafeFormats.has(format) &&
    participantNames.some((name) => resultsObj[name] && resultsObj[name].result === 'lost');

  const coded = {};
  for (const name of participantNames) {
    const entry = resultsObj[name];
    if (!entry || typeof entry.result !== 'string') {
      throw new Error(`Missing result in ${episodeKey}#C${chIndex} for participant "${name}".`);
    }
    let outcome = entry.result;
    let derived = false;
    if (outcome === 'not_stated' && canDeriveSafe) {
      outcome = 'safe';
      derived = true;
    }
    coded[name] = { outcome, derived };
  }
  return coded;
}

// LIFT: radix.js quantile, unchanged
function quantile(sortedArr, p) {
  if (sortedArr.length === 0) return null;
  if (sortedArr.length === 1) return sortedArr[0];
  const idx = p * (sortedArr.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedArr[lo];
  return sortedArr[lo] + (idx - lo) * (sortedArr[hi] - sortedArr[lo]);
}

// ============================================================================
// Core Helpers
// ============================================================================

function compareCodePoint(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function fisherYatesShuffle(arr, rng) {
  for (let i = arr.length - 1; i >= 1; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function compareEpisodesAirOrder(a, b) {
  const keyA = a.episodeKey || getEpisodeKey(a);
  const keyB = b.episodeKey || getEpisodeKey(b);
  const biA = keyA === 'BritishInvasion';
  const biB = keyB === 'BritishInvasion';
  if (biA && biB) return 0;
  if (biA) return 1;
  if (biB) return -1;
  if (a.season !== b.season) return a.season - b.season;
  if (a.episode !== b.episode) return a.episode - b.episode;
  return compareCodePoint(keyA, keyB);
}

function getSeasonLabel(ep) {
  if (getEpisodeKey(ep) === 'BritishInvasion') return 'BritishInvasion';
  return String(ep.season);
}

function compareSeasonLabels(a, b) {
  if (a === 'BritishInvasion' && b === 'BritishInvasion') return 0;
  if (a === 'BritishInvasion') return 1;
  if (b === 'BritishInvasion') return -1;
  return Number(a) - Number(b);
}

function mapOutcomeToDigit(outcome, rowLabel) {
  if (outcome === CONSTANTS.MISSING_OUTCOME) {
    return null;
  }
  if (Object.prototype.hasOwnProperty.call(CONSTANTS.OUTCOME_TO_DIGIT, outcome)) {
    return CONSTANTS.OUTCOME_TO_DIGIT[outcome];
  }
  throw new Error(`Disallowed or unknown outcome "${outcome}" at row ${rowLabel}.`);
}

function computeDistribution(counts) {
  const total = counts.R + counts.N + counts.S + counts.L;
  if (total === 0) return null;
  return {
    R: counts.R / total,
    N: counts.N / total,
    S: counts.S / total,
    L: counts.L / total,
  };
}

function computeTvd(p, q) {
  if (!p || !q) return null;
  let sum = 0;
  for (const d of CONSTANTS.DIGITS) {
    sum += Math.abs(p[d] - q[d]);
  }
  return 0.5 * sum;
}

function computeHolm(testResults, alpha = CONSTANTS.ALPHA) {
  // testResults: array of { id, p }
  const defined = [];
  for (let i = 0; i < testResults.length; i++) {
    if (testResults[i].p !== null && testResults[i].p !== undefined && !Number.isNaN(testResults[i].p)) {
      defined.push({ idx: i, id: testResults[i].id, p: testResults[i].p });
    }
  }
  defined.sort((a, b) => {
    if (a.p !== b.p) return a.p - b.p;
    return a.idx - b.idx;
  });

  const m = defined.length;
  const adjusted = new Map();
  let runningMax = 0;
  for (let rank = 0; rank < m; rank++) {
    const mult = m - rank;
    const rawAdj = Math.min(1, defined[rank].p * mult);
    runningMax = Math.max(runningMax, rawAdj);
    adjusted.set(defined[rank].id, runningMax);
  }

  return testResults.map((tr) => {
    const pAdj = adjusted.has(tr.id) ? adjusted.get(tr.id) : null;
    return {
      id: tr.id,
      raw_p: tr.p !== undefined ? tr.p : null,
      adjusted_p: pAdj,
      significant: pAdj !== null ? pAdj < alpha : null,
    };
  });
}

// ============================================================================
// Validation: Seats & Halves
// ============================================================================

function validateSeatsConfig(seatsCfg) {
  if (!seatsCfg || !Array.isArray(seatsCfg.seats) || seatsCfg.seats.length !== 4) {
    throw new Error('seats.json must have a "seats" array of length 4.');
  }
  const seatSet = new Set(seatsCfg.seats);
  if (seatSet.size !== 4) {
    throw new Error('seats.json "seats" entries must be unique.');
  }
  if (!seatsCfg.regulars || typeof seatsCfg.regulars !== 'object') {
    throw new Error('seats.json must define "regulars" mapping each seat to a name.');
  }
  for (const s of seatsCfg.seats) {
    if (typeof seatsCfg.regulars[s] !== 'string' || seatsCfg.regulars[s].trim().length === 0) {
      throw new Error(`seats.json missing valid regular name for seat "${s}".`);
    }
  }
  if (!seatSet.has(seatsCfg.guest_seat)) {
    throw new Error(`seats.json "guest_seat" ("${seatsCfg.guest_seat}") must be in seats.`);
  }
  if (!seatSet.has(seatsCfg.focal)) {
    throw new Error(`seats.json "focal" ("${seatsCfg.focal}") must be in seats.`);
  }
  return seatsCfg;
}

function validateHalves(halves, collectionEpisodes, shaExploration, shaConfirmation) {
  if (!halves || !Array.isArray(halves.exploration) || !Array.isArray(halves.confirmation)) {
    throw new Error('halves.json must have "exploration" and "confirmation" arrays.');
  }
  const actualExpSha = sha256(halves.exploration.join('\n'));
  const actualConfSha = sha256(halves.confirmation.join('\n'));

  if (actualExpSha !== shaExploration) {
    throw new Error(
      `Exploration halves sha256 mismatch: expected ${shaExploration}, got ${actualExpSha}.`
    );
  }
  if (actualConfSha !== shaConfirmation) {
    throw new Error(
      `Confirmation halves sha256 mismatch: expected ${shaConfirmation}, got ${actualConfSha}.`
    );
  }

  const expSet = new Set();
  for (const k of halves.exploration) {
    if (expSet.has(k)) {
      throw new Error(`Duplicate episode key "${k}" within exploration list.`);
    }
    expSet.add(k);
  }

  const confSet = new Set();
  for (const k of halves.confirmation) {
    if (confSet.has(k)) {
      throw new Error(`Duplicate episode key "${k}" within confirmation list.`);
    }
    if (expSet.has(k)) {
      throw new Error(`Halves are not disjoint: key "${k}" appears in both lists.`);
    }
    confSet.add(k);
  }

  const collectionKeys = new Set(collectionEpisodes.map((ep) => getEpisodeKey(ep)));
  const unionSize = expSet.size + confSet.size;

  const missingFromHalves = [];
  for (const k of collectionKeys) {
    if (!expSet.has(k) && !confSet.has(k)) {
      missingFromHalves.push(k);
    }
  }
  if (missingFromHalves.length > 0) {
    throw new Error(
      `Halves do not cover collection: missing ${missingFromHalves.length} episode(s): ${missingFromHalves.slice(0, 5).join(', ')}.`
    );
  }

  const extraInHalves = [];
  for (const k of [...expSet, ...confSet]) {
    if (!collectionKeys.has(k)) {
      extraInHalves.push(k);
    }
  }
  if (extraInHalves.length > 0) {
    throw new Error(
      `Halves contain episode(s) not in collection: ${extraInHalves.slice(0, 5).join(', ')}.`
    );
  }

  if (unionSize !== collectionKeys.size) {
    throw new Error('Halves union size does not match collection size.');
  }

  return { expSet, confSet, actualExpSha, actualConfSha };
}

// ============================================================================
// Seat Eligibility & Episode Coding
// ============================================================================

function evaluateSeatEligibility(ep, seatsCfg) {
  const jokers = Array.isArray(ep.jokers) ? ep.jokers : [];
  const uniqueJokers = new Set(jokers);
  if (uniqueJokers.size !== jokers.length) {
    return {
      eligible: false,
      reason: 'duplicate_jokers',
      seatMap: null,
      hasGuest: false,
    };
  }
  if (jokers.length !== 4) {
    return {
      eligible: false,
      reason: `joker_count_not_4 (count=${jokers.length})`,
      seatMap: null,
      hasGuest: false,
    };
  }

  const nonGuestSeats = seatsCfg.seats.filter((s) => s !== seatsCfg.guest_seat);
  const allRegularNames = new Set(seatsCfg.seats.map((s) => seatsCfg.regulars[s]));
  const missingNonGuest = nonGuestSeats.filter((s) => !uniqueJokers.has(seatsCfg.regulars[s]));

  if (missingNonGuest.length > 0) {
    const guests = jokers.filter((j) => !allRegularNames.has(j));
    const reasonParts = [`absent_non_guest_regular (${missingNonGuest.join(',')})`];
    if (guests.length >= 2) {
      reasonParts.push(`multiple_guests (count=${guests.length})`);
    }
    return {
      eligible: false,
      reason: reasonParts.join('; '),
      seatMap: null,
      hasGuest: guests.length > 0,
    };
  }

  const seatMap = {};
  for (const s of nonGuestSeats) {
    seatMap[s] = seatsCfg.regulars[s];
  }

  const guestSeatRegular = seatsCfg.regulars[seatsCfg.guest_seat];
  if (uniqueJokers.has(guestSeatRegular)) {
    seatMap[seatsCfg.guest_seat] = guestSeatRegular;
    return { eligible: true, reason: null, seatMap, hasGuest: false };
  }

  const nonRegulars = jokers.filter((j) => !allRegularNames.has(j));
  if (nonRegulars.length === 1) {
    seatMap[seatsCfg.guest_seat] = nonRegulars[0];
    return { eligible: true, reason: null, seatMap, hasGuest: true };
  }

  return {
    eligible: false,
    reason: `guest_seat_unresolvable (non_regular_count=${nonRegulars.length})`,
    seatMap: null,
    hasGuest: nonRegulars.length > 0,
  };
}

function codeEpisode(ep, seatsCfg) {
  const episodeKey = getEpisodeKey(ep);
  const seasonLabel = getSeasonLabel(ep);
  const eligibility = evaluateSeatEligibility(ep, seatsCfg);
  const sortedChallenges = (Array.isArray(ep.challenges) ? ep.challenges.slice() : []).sort(
    (a, b) => a.index - b.index
  );

  const codedChallenges = [];
  for (const ch of sortedChallenges) {
    const derivedMap = applyDerivedSafe(ch, episodeKey);
    const digitsByParticipant = {};
    const outcomesByParticipant = {};
    for (const [name, info] of Object.entries(derivedMap)) {
      const rowLabel = `${episodeKey}#C${ch.index}:${name}`;
      const digit = mapOutcomeToDigit(info.outcome, rowLabel);
      digitsByParticipant[name] = digit;
      outcomesByParticipant[name] = info;
    }

    let word = null;
    if (eligibility.eligible) {
      word = seatsCfg.seats.map((s) => {
        const pName = eligibility.seatMap[s];
        if (!Object.prototype.hasOwnProperty.call(digitsByParticipant, pName)) {
          throw new Error(`Missing participant "${pName}" (seat ${s}) in ${episodeKey}#C${ch.index}.`);
        }
        return digitsByParticipant[pName];
      });
    }

    codedChallenges.push({
      index: ch.index,
      format: ch.format,
      digitsByParticipant,
      outcomesByParticipant,
      word,
    });
  }

  return {
    episodeKey,
    title: ep.title,
    season: ep.season,
    episode: ep.episode,
    seasonLabel,
    jokers: Array.isArray(ep.jokers) ? ep.jokers.slice() : [],
    punished: Array.isArray(ep.punished) ? ep.punished.slice() : [],
    punishment_basis: ep.punishment_basis,
    eligibility,
    challenges: codedChallenges,
  };
}

// ============================================================================
// Mode: EXPLORE
// ============================================================================

function runExploreMode(rawEpisodes, halves, shaExploration, shaConfirmation, seatsCfg) {
  validateSeatsConfig(seatsCfg);
  const { expSet } = validateHalves(halves, rawEpisodes, shaExploration, shaConfirmation);

  // Filter immediately after loading: exploration-half episodes ONLY
  const keptRaw = [];
  let droppedCount = 0;
  for (const ep of rawEpisodes) {
    const key = getEpisodeKey(ep);
    if (expSet.has(key)) {
      keptRaw.push(ep);
    } else {
      droppedCount++;
    }
  }
  keptRaw.sort(compareEpisodesAirOrder);
  const keptKeys = keptRaw.map((ep) => getEpisodeKey(ep));
  const keptKeysSha256 = sha256(keptKeys.join('\n'));

  const codedEpisodes = keptRaw.map((ep) => codeEpisode(ep, seatsCfg));
  const eligibleEpisodes = codedEpisodes.filter((e) => e.eligibility.eligible);
  const ineligibleEpisodes = codedEpisodes
    .filter((e) => !e.eligibility.eligible)
    .map((e) => ({ episodeKey: e.episodeKey, reason: e.eligibility.reason }));

  const seatCounts = {};
  const seasonSeatCounts = new Map();
  for (const s of seatsCfg.seats) {
    seatCounts[s] = { R: 0, N: 0, S: 0, L: 0, missing: 0 };
  }

  for (const ep of eligibleEpisodes) {
    if (!seasonSeatCounts.has(ep.seasonLabel)) {
      const m = {};
      for (const s of seatsCfg.seats) {
        m[s] = { R: 0, N: 0, S: 0, L: 0, missing: 0 };
      }
      seasonSeatCounts.set(ep.seasonLabel, m);
    }
    const sMap = seasonSeatCounts.get(ep.seasonLabel);
    for (const ch of ep.challenges) {
      for (let i = 0; i < seatsCfg.seats.length; i++) {
        const seat = seatsCfg.seats[i];
        const d = ch.word[i];
        if (d === null) {
          seatCounts[seat].missing++;
          sMap[seat].missing++;
        } else {
          seatCounts[seat][d]++;
          sMap[seat][d]++;
        }
      }
    }
  }

  const seatDistributions = {};
  for (const s of seatsCfg.seats) {
    seatDistributions[s] = computeDistribution(seatCounts[s]);
  }

  const balancePoint = seatDistributions[seatsCfg.focal];

  const otherSeatsVsBalance = {};
  for (const s of seatsCfg.seats) {
    if (s === seatsCfg.focal) continue;
    const dist = seatDistributions[s];
    const deviation = dist && balancePoint
      ? {
          R: dist.R - balancePoint.R,
          N: dist.N - balancePoint.N,
          S: dist.S - balancePoint.S,
          L: dist.L - balancePoint.L,
        }
      : null;
    otherSeatsVsBalance[s] = {
      tvd: computeTvd(dist, balancePoint),
      deviation,
    };
  }

  const sortedSeasons = Array.from(seasonSeatCounts.keys()).sort(compareSeasonLabels);
  const perSeasonTvd = {};
  for (const season of sortedSeasons) {
    const sCounts = seasonSeatCounts.get(season);
    perSeasonTvd[season] = {};
    for (const s of seatsCfg.seats) {
      const dist = computeDistribution(sCounts[s]);
      perSeasonTvd[season][s] = {
        counts: sCounts[s],
        tvd_from_b: computeTvd(dist, balancePoint),
      };
    }
  }

  const report = {
    schemaVersion: 'phase2b-explore-v1',
    mode: 'explore',
    kept_episodes: keptRaw.length,
    dropped_episodes: droppedCount,
    kept_keys_sha256: keptKeysSha256,
    seats_config: seatsCfg,
    seat_eligibility: {
      eligible_count: eligibleEpisodes.length,
      ineligible_count: ineligibleEpisodes.length,
      ineligible_episodes: ineligibleEpisodes,
    },
    seat_counts: seatCounts,
    seat_distributions: seatDistributions,
    balance_point: balancePoint,
    other_seats_vs_balance: otherSeatsVsBalance,
    per_season_tvd: perSeasonTvd,
  };

  return {
    report,
    reportJson: JSON.stringify(report, null, 2) + '\n',
    reportMarkdown: renderExploreMarkdown(report),
    keptKeysSha256,
    keptEpisodes: keptRaw.length,
    droppedEpisodes: droppedCount,
  };
}

// ============================================================================
// Tests T1–T4 & Shuffle Control
// ============================================================================

function runT1(eligibleConfEpisodes, seatsCfg) {
  const focalIdx = seatsCfg.seats.indexOf(seatsCfg.focal);
  const words = [];
  for (const ep of eligibleConfEpisodes) {
    for (const ch of ep.challenges) {
      words.push(ch.word);
    }
  }

  function calcStat(wordList) {
    const fCounts = { R: 0, N: 0, S: 0, L: 0 };
    const rCounts = { R: 0, N: 0, S: 0, L: 0 };
    for (const w of wordList) {
      for (let i = 0; i < 4; i++) {
        const d = w[i];
        if (d === null) continue;
        if (i === focalIdx) fCounts[d]++;
        else rCounts[d]++;
      }
    }
    const fDist = computeDistribution(fCounts);
    const rDist = computeDistribution(rCounts);
    return { tvd: computeTvd(fDist, rDist), fCounts, rCounts, fDist, rDist };
  }

  const obs = calcStat(words);
  if (obs.tvd === null) {
    return {
      status: 'undefined',
      n_challenges: words.length,
      observed: null,
      p_value: null,
      focal_distribution: obs.fDist,
      rest_distribution: obs.rDist,
    };
  }

  const rng = createRng(CONSTANTS.SEED);
  let geCount = 0;
  const buf = new Array(4);

  for (let p = 0; p < CONSTANTS.PERMUTATIONS; p++) {
    let fR = 0, fN = 0, fS = 0, fL = 0;
    let rR = 0, rN = 0, rS = 0, rL = 0;

    for (let u = 0; u < words.length; u++) {
      const w = words[u];
      buf[0] = w[0];
      buf[1] = w[1];
      buf[2] = w[2];
      buf[3] = w[3];
      fisherYatesShuffle(buf, rng);

      for (let i = 0; i < 4; i++) {
        const d = buf[i];
        if (d === null) continue;
        if (i === focalIdx) {
          if (d === 'R') fR++;
          else if (d === 'N') fN++;
          else if (d === 'S') fS++;
          else fL++;
        } else {
          if (d === 'R') rR++;
          else if (d === 'N') rN++;
          else if (d === 'S') rS++;
          else rL++;
        }
      }
    }

    const fTot = fR + fN + fS + fL;
    const rTot = rR + rN + rS + rL;
    if (fTot > 0 && rTot > 0) {
      const nullTvd =
        0.5 *
        (Math.abs(fR / fTot - rR / rTot) +
          Math.abs(fN / fTot - rN / rTot) +
          Math.abs(fS / fTot - rS / rTot) +
          Math.abs(fL / fTot - rL / rTot));
      if (nullTvd >= obs.tvd) geCount++;
    }
  }

  return {
    status: 'ok',
    n_challenges: words.length,
    observed: obs.tvd,
    p_value: (1 + geCount) / (1 + CONSTANTS.PERMUTATIONS),
    null_ge_count: geCount,
    permutations: CONSTANTS.PERMUTATIONS,
    focal_distribution: obs.fDist,
    rest_distribution: obs.rDist,
  };
}

function getUsablePunishmentInfo(ep) {
  if (!Array.isArray(ep.punished) || ep.punished.length === 0) {
    return { usable: false, excluded: false, reason: 'empty_punished' };
  }
  if (ep.punishment_basis === 'not_stated') {
    return { usable: false, excluded: false, reason: 'basis_not_stated' };
  }
  const jokerSet = new Set(ep.jokers);
  const notInJokers = ep.punished.filter((p) => !jokerSet.has(p));
  if (notInJokers.length > 0) {
    return {
      usable: false,
      excluded: true,
      reason: `punished_not_in_jokers (${notInJokers.join(', ')})`,
      invalidNames: notInJokers,
    };
  }
  return { usable: true, excluded: false, reason: null };
}

function runT2(codedConfEpisodes, flaggedSet) {
  const included = [];
  const excluded = [];

  for (const ep of codedConfEpisodes) {
    const info = getUsablePunishmentInfo(ep);
    if (info.excluded) {
      excluded.push({ episodeKey: ep.episodeKey, reason: info.reason, invalidNames: info.invalidNames });
      continue;
    }
    if (!info.usable) continue;

    // Count L + R per Joker in this episode (missing counts for nothing)
    const scores = new Map();
    for (const j of ep.jokers) scores.set(j, 0);
    for (const ch of ep.challenges) {
      for (const j of ep.jokers) {
        const d = ch.digitsByParticipant[j];
        if (d === 'L' || d === 'R') {
          scores.set(j, scores.get(j) + 1);
        }
      }
    }

    let maxScore = -Infinity;
    for (const val of scores.values()) {
      if (val > maxScore) maxScore = val;
    }
    const argmaxSet = new Set();
    for (const [j, val] of scores.entries()) {
      if (val === maxScore) argmaxSet.add(j);
    }

    const hit = ep.punished.every((p) => argmaxSet.has(p)) ? 1 : 0;
    const sortedJokers = ep.jokers.slice().sort(compareCodePoint);

    included.push({
      episodeKey: ep.episodeKey,
      eligible: ep.eligibility.eligible,
      flagged: flaggedSet.has(ep.episodeKey),
      k: ep.punished.length,
      sortedJokers,
      argmaxSet,
      hit,
    });
  }

  const n = included.length;
  if (n === 0) {
    return {
      status: 'undefined',
      n_episodes: 0,
      excluded_episodes: excluded,
      observed: null,
      p_value: null,
      ci_95: null,
      descriptive: {
        flagged: { n: 0, share: null },
        unflagged: { n: 0, share: null },
        seat_eligible: { n: 0, share: null },
      },
    };
  }

  let hitSum = 0;
  for (const item of included) hitSum += item.hit;
  const obsShare = hitSum / n;

  // Permutation test: seed 20261129
  const permRng = createRng(CONSTANTS.SEED);
  let geCount = 0;
  let nullMeanAcc = 0;
  const nullShares = new Float64Array(CONSTANTS.PERMUTATIONS);

  for (let p = 0; p < CONSTANTS.PERMUTATIONS; p++) {
    let pHits = 0;
    for (let e = 0; e < n; e++) {
      const item = included[e];
      const arr = item.sortedJokers.slice();
      fisherYatesShuffle(arr, permRng);
      let allInA = true;
      for (let i = 0; i < item.k; i++) {
        if (!item.argmaxSet.has(arr[i])) {
          allInA = false;
          break;
        }
      }
      if (allInA) pHits++;
    }
    const share = pHits / n;
    nullShares[p] = share;
    nullMeanAcc += share;
    if (share >= obsShare) geCount++;
  }

  const sortedNull = Array.from(nullShares).sort((a, b) => a - b);

  // Episode bootstrap CI: 2,000 resamples, seed 20261129, 95% percentile
  const bootRng = createRng(CONSTANTS.SEED);
  const bootShares = new Float64Array(CONSTANTS.BOOTSTRAP_RESAMPLES);
  for (let r = 0; r < CONSTANTS.BOOTSTRAP_RESAMPLES; r++) {
    let bHits = 0;
    for (let i = 0; i < n; i++) {
      const pick = Math.floor(bootRng() * n);
      bHits += included[pick].hit;
    }
    bootShares[r] = bHits / n;
  }
  const sortedBoot = Array.from(bootShares).sort((a, b) => a - b);
  const ci95 = [quantile(sortedBoot, 0.025), quantile(sortedBoot, 0.975)];

  // Descriptive subsets
  const flaggedItems = included.filter((it) => it.flagged);
  const unflaggedItems = included.filter((it) => !it.flagged);
  const eligibleItems = included.filter((it) => it.eligible);

  const shareOf = (arr) =>
    arr.length > 0 ? arr.reduce((s, it) => s + it.hit, 0) / arr.length : null;

  return {
    status: 'ok',
    n_episodes: n,
    hits: hitSum,
    excluded_episodes: excluded,
    observed: obsShare,
    p_value: (1 + geCount) / (1 + CONSTANTS.PERMUTATIONS),
    null_ge_count: geCount,
    null_mean: nullMeanAcc / CONSTANTS.PERMUTATIONS,
    null_95_range: [quantile(sortedNull, 0.025), quantile(sortedNull, 0.975)],
    permutations: CONSTANTS.PERMUTATIONS,
    ci_95: ci95,
    bootstrap_resamples: CONSTANTS.BOOTSTRAP_RESAMPLES,
    descriptive: {
      flagged: { n: flaggedItems.length, share: shareOf(flaggedItems) },
      unflagged: { n: unflaggedItems.length, share: shareOf(unflaggedItems) },
      seat_eligible: { n: eligibleItems.length, share: shareOf(eligibleItems) },
    },
  };
}

function buildAdjacentSameSeasonPrevMap(allRawEpisodes) {
  // Uses ONLY episode metadata (season, episode, key) to identify air-order predecessor P for X
  const sorted = allRawEpisodes.slice().sort(compareEpisodesAirOrder);
  const prevMap = new Map();
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (getSeasonLabel(prev) === getSeasonLabel(curr)) {
      prevMap.set(getEpisodeKey(curr), getEpisodeKey(prev));
    }
  }
  return prevMap;
}

function runT3(codedConfEpisodes, prevKeyMap) {
  const confByKey = new Map();
  for (const ep of codedConfEpisodes) {
    confByKey.set(ep.episodeKey, ep);
  }

  // codedConfEpisodes is already in air order
  const pairs = [];
  for (const epX of codedConfEpisodes) {
    const prevKey = prevKeyMap.get(epX.episodeKey);
    if (!prevKey || !confByKey.has(prevKey)) continue;
    const epP = confByKey.get(prevKey);
    const pInfo = getUsablePunishmentInfo(epP);
    if (!pInfo.usable) continue;

    const xJokerSet = new Set(epX.jokers);
    const sharedStats = new Map();
    for (const j of epP.jokers) {
      if (!xJokerSet.has(j)) continue;
      let rows = 0;
      let lost = 0;
      for (const ch of epX.challenges) {
        const d = ch.digitsByParticipant[j];
        if (d !== null && d !== undefined) {
          rows++;
          if (d === 'L') lost++;
        }
      }
      sharedStats.set(j, { rows, lost });
    }

    pairs.push({
      pKey: epP.episodeKey,
      xKey: epX.episodeKey,
      sortedPJokers: epP.jokers.slice().sort(compareCodePoint),
      punishedSet: new Set(epP.punished),
      k: epP.punished.length,
      sharedStats,
    });
  }

  let punRows = 0, punLost = 0;
  let nonRows = 0, nonLost = 0;

  for (const pair of pairs) {
    for (const [j, st] of pair.sharedStats.entries()) {
      if (pair.punishedSet.has(j)) {
        punRows += st.rows;
        punLost += st.lost;
      } else {
        nonRows += st.rows;
        nonLost += st.lost;
      }
    }
  }

  if (punRows === 0 || nonRows === 0) {
    return {
      status: 'undefined',
      n_pairs: pairs.length,
      punished_rows: punRows,
      not_punished_rows: nonRows,
      p_lost_given_punished: punRows > 0 ? punLost / punRows : null,
      p_lost_given_not_punished: nonRows > 0 ? nonLost / nonRows : null,
      observed: null,
      p_value: null,
    };
  }

  const pPun = punLost / punRows;
  const pNon = nonLost / nonRows;
  const obsDiff = pPun - pNon;

  const rng = createRng(CONSTANTS.SEED);
  let geCount = 0;
  let undefinedNullCount = 0;

  for (let p = 0; p < CONSTANTS.PERMUTATIONS; p++) {
    let nPunRows = 0, nPunLost = 0;
    let nNonRows = 0, nNonLost = 0;

    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i];
      const arr = pair.sortedPJokers.slice();
      fisherYatesShuffle(arr, rng);
      const drawnPun = new Set();
      for (let m = 0; m < pair.k; m++) drawnPun.add(arr[m]);

      for (const [j, st] of pair.sharedStats.entries()) {
        if (drawnPun.has(j)) {
          nPunRows += st.rows;
          nPunLost += st.lost;
        } else {
          nNonRows += st.rows;
          nNonLost += st.lost;
        }
      }
    }

    if (nPunRows === 0 || nNonRows === 0) {
      undefinedNullCount++;
    } else {
      const diff = nPunLost / nPunRows - nNonLost / nNonRows;
      if (diff >= obsDiff) geCount++;
    }
  }

  return {
    status: 'ok',
    n_pairs: pairs.length,
    punished_rows: punRows,
    punished_lost: punLost,
    not_punished_rows: nonRows,
    not_punished_lost: nonLost,
    p_lost_given_punished: pPun,
    p_lost_given_not_punished: pNon,
    observed: obsDiff,
    p_value: (1 + geCount) / (1 + CONSTANTS.PERMUTATIONS),
    null_ge_count: geCount,
    undefined_null_draws: undefinedNullCount,
    permutations: CONSTANTS.PERMUTATIONS,
  };
}

function runT4(allCodedEligibleEpisodes, expSet, seatsCfg) {
  const focalIdx = seatsCfg.seats.indexOf(seatsCfg.focal);

  // Group eligible episodes by season in air order
  const seasonGroups = new Map();
  const epRecords = [];

  for (const ep of allCodedEligibleEpisodes) {
    let R = 0, N = 0, S = 0, L = 0;
    for (const ch of ep.challenges) {
      const d = ch.word[focalIdx];
      if (d === 'R') R++;
      else if (d === 'N') N++;
      else if (d === 'S') S++;
      else if (d === 'L') L++;
    }
    const half = expSet.has(ep.episodeKey) ? 0 : 1; // 0 = exploration, 1 = confirmation
    const rec = { episodeKey: ep.episodeKey, seasonLabel: ep.seasonLabel, half, R, N, S, L };
    epRecords.push(rec);
    if (!seasonGroups.has(ep.seasonLabel)) seasonGroups.set(ep.seasonLabel, []);
    seasonGroups.get(ep.seasonLabel).push(rec);
  }

  const sortedSeasons = Array.from(seasonGroups.keys()).sort(compareSeasonLabels);
  const seasonArrays = sortedSeasons.map((s) => seasonGroups.get(s));

  let eR = 0, eN = 0, eS = 0, eL = 0;
  let cR = 0, cN = 0, cS = 0, cL = 0;
  for (const rec of epRecords) {
    if (rec.half === 0) {
      eR += rec.R; eN += rec.N; eS += rec.S; eL += rec.L;
    } else {
      cR += rec.R; cN += rec.N; cS += rec.S; cL += rec.L;
    }
  }

  const eDist = computeDistribution({ R: eR, N: eN, S: eS, L: eL });
  const cDist = computeDistribution({ R: cR, N: cN, S: cS, L: cL });
  const obsTvd = computeTvd(eDist, cDist);

  if (obsTvd === null) {
    return {
      status: 'undefined',
      n_episodes: epRecords.length,
      observed: null,
      p_value: null,
      exploration_focal_distribution: eDist,
      confirmation_focal_distribution: cDist,
    };
  }

  const rng = createRng(CONSTANTS.SEED);
  let geCount = 0;

  for (let p = 0; p < CONSTANTS.PERMUTATIONS; p++) {
    let neR = 0, neN = 0, neS = 0, neL = 0;
    let ncR = 0, ncN = 0, ncS = 0, ncL = 0;

    for (let s = 0; s < seasonArrays.length; s++) {
      const grp = seasonArrays[s];
      const labels = grp.map((rec) => rec.half);
      fisherYatesShuffle(labels, rng);
      for (let i = 0; i < grp.length; i++) {
        const rec = grp[i];
        if (labels[i] === 0) {
          neR += rec.R; neN += rec.N; neS += rec.S; neL += rec.L;
        } else {
          ncR += rec.R; ncN += rec.N; ncS += rec.S; ncL += rec.L;
        }
      }
    }

    const neTot = neR + neN + neS + neL;
    const ncTot = ncR + ncN + ncS + ncL;
    if (neTot > 0 && ncTot > 0) {
      const nullTvd =
        0.5 *
        (Math.abs(neR / neTot - ncR / ncTot) +
          Math.abs(neN / neTot - ncN / ncTot) +
          Math.abs(neS / neTot - ncS / ncTot) +
          Math.abs(neL / neTot - ncL / ncTot));
      if (nullTvd >= obsTvd) geCount++;
    }
  }

  return {
    status: 'ok',
    n_episodes: epRecords.length,
    n_seasons: sortedSeasons.length,
    observed: obsTvd,
    p_value: (1 + geCount) / (1 + CONSTANTS.PERMUTATIONS),
    null_ge_count: geCount,
    permutations: CONSTANTS.PERMUTATIONS,
    exploration_focal_distribution: eDist,
    confirmation_focal_distribution: cDist,
  };
}

function buildShuffleControlEpisodes(codedConfEpisodes, seatsCfg) {
  const rng = createRng(CONSTANTS.SEED);
  const shuffledEpisodes = [];

  for (const ep of codedConfEpisodes) {
    const newChallenges = [];
    for (const ch of ep.challenges) {
      const names = Object.keys(ch.digitsByParticipant).sort(compareCodePoint);
      const digits = names.map((n) => ch.digitsByParticipant[n]);
      fisherYatesShuffle(digits, rng);

      const newDigitsByParticipant = {};
      for (let i = 0; i < names.length; i++) {
        newDigitsByParticipant[names[i]] = digits[i];
      }

      let newWord = null;
      if (ep.eligibility.eligible) {
        newWord = seatsCfg.seats.map((s) => newDigitsByParticipant[ep.eligibility.seatMap[s]]);
      }

      newChallenges.push({
        ...ch,
        digitsByParticipant: newDigitsByParticipant,
        word: newWord,
      });
    }
    shuffledEpisodes.push({
      ...ep,
      challenges: newChallenges,
    });
  }

  return shuffledEpisodes;
}

// ============================================================================
// Mode: CONFIRM
// ============================================================================

function runConfirmMode(
  rawEpisodes,
  halves,
  shaExploration,
  shaConfirmation,
  seatsCfg,
  flaggedList,
  exploreReportObj,
  exploreReportSha256
) {
  validateSeatsConfig(seatsCfg);
  const { expSet, confSet } = validateHalves(halves, rawEpisodes, shaExploration, shaConfirmation);
  if (!exploreReportObj || !exploreReportObj.balance_point) {
    throw new Error('confirm mode requires a valid explore report with balance_point.');
  }
  const flaggedSet = new Set(Array.isArray(flaggedList) ? flaggedList : []);

  // Predecessor map uses air order of all collection episodes (metadata only)
  const prevKeyMap = buildAdjacentSameSeasonPrevMap(rawEpisodes);

  // Filter immediately after loading: confirmation episodes for T1–T3 and shuffle control
  const confRaw = [];
  const expRawForT4 = [];
  for (const ep of rawEpisodes) {
    const key = getEpisodeKey(ep);
    if (confSet.has(key)) {
      confRaw.push(ep);
    } else if (expSet.has(key)) {
      expRawForT4.push(ep);
    }
  }
  confRaw.sort(compareEpisodesAirOrder);
  const keptConfKeys = confRaw.map((ep) => getEpisodeKey(ep));
  const keptKeysSha256 = sha256(keptConfKeys.join('\n'));

  const codedConf = confRaw.map((ep) => codeEpisode(ep, seatsCfg));
  const eligibleConf = codedConf.filter((e) => e.eligibility.eligible);

  // T1, T2, T3 strictly on confirmation episodes
  const t1 = runT1(eligibleConf, seatsCfg);
  const t2 = runT2(codedConf, flaggedSet);
  const t3 = runT3(codedConf, prevKeyMap);

  // Shuffle control on confirmation episodes
  const shuffledConf = buildShuffleControlEpisodes(codedConf, seatsCfg);
  const shuffledEligibleConf = shuffledConf.filter((e) => e.eligibility.eligible);
  const shuffleControlT1 = runT1(shuffledEligibleConf, seatsCfg);
  const shuffleControlT3 = runT3(shuffledConf, prevKeyMap);

  // T4 uses seat-eligible episodes of BOTH halves, focal-seat digits only
  const codedExpForT4 = expRawForT4.map((ep) => codeEpisode(ep, seatsCfg));
  const allEligibleForT4 = [...codedExpForT4, ...codedConf]
    .filter((e) => e.eligibility.eligible)
    .sort((a, b) => compareEpisodesAirOrder(a, b));
  const t4 = runT4(allEligibleForT4, expSet, seatsCfg);

  const holm = computeHolm(
    [
      { id: 'T1', p: t1.p_value },
      { id: 'T2', p: t2.p_value },
      { id: 'T3', p: t3.p_value },
      { id: 'T4', p: t4.p_value },
    ],
    CONSTANTS.ALPHA
  );

  const report = {
    schemaVersion: 'phase2b-confirm-v1',
    mode: 'confirm',
    kept_episodes_confirmation: confRaw.length,
    dropped_episodes_for_t1_t3: expRawForT4.length,
    kept_keys_sha256: keptKeysSha256,
    t4_total_episodes: allEligibleForT4.length,
    explore_report_sha256: exploreReportSha256,
    balance_point_from_explore: exploreReportObj.balance_point,
    seats_config: seatsCfg,
    tests: {
      T1: t1,
      T2: t2,
      T3: t3,
      T4: t4,
    },
    holm,
    shuffle_control: {
      seed: CONSTANTS.SEED,
      T1: shuffleControlT1,
      T3: shuffleControlT3,
    },
  };

  return {
    report,
    reportJson: JSON.stringify(report, null, 2) + '\n',
    reportMarkdown: renderConfirmMarkdown(report),
    keptKeysSha256,
    keptEpisodes: confRaw.length,
    droppedEpisodes: expRawForT4.length,
  };
}

// ============================================================================
// Mode: TAPES
// ============================================================================

function base4ToHex(digitString) {
  if (digitString.length === 0) return '';
  const padded = digitString.length % 2 === 1 ? '0' + digitString : digitString;
  let hex = '';
  for (let i = 0; i < padded.length; i += 2) {
    const val = (padded.charCodeAt(i) - 48) * 4 + (padded.charCodeAt(i + 1) - 48);
    hex += val.toString(16);
  }
  return hex;
}

function runTapesMode(
  rawEpisodes,
  halves,
  shaExploration,
  shaConfirmation,
  seatsCfg,
  exploreReportObj,
  exploreReportSha256
) {
  validateSeatsConfig(seatsCfg);
  validateHalves(halves, rawEpisodes, shaExploration, shaConfirmation);
  if (!exploreReportObj || !exploreReportObj.balance_point) {
    throw new Error('tapes mode requires a valid explore report with balance_point.');
  }

  const balancePoint = exploreReportObj.balance_point;
  const keptRaw = rawEpisodes.slice().sort(compareEpisodesAirOrder);
  const keptKeys = keptRaw.map((ep) => getEpisodeKey(ep));
  const keptKeysSha256 = sha256(keptKeys.join('\n'));

  const codedEpisodes = keptRaw.map((ep) => codeEpisode(ep, seatsCfg));
  const eligibleEpisodes = codedEpisodes.filter((e) => e.eligibility.eligible);

  const tapesBySeat = {};
  const balancedTapeJsonlBySeat = {};

  for (let sIdx = 0; sIdx < seatsCfg.seats.length; sIdx++) {
    const seat = seatsCfg.seats[sIdx];
    const digitChars = [];
    const digitLetters = [];
    let missingCount = 0;

    for (const ep of eligibleEpisodes) {
      for (const ch of ep.challenges) {
        const d = ch.word[sIdx];
        if (d === null) {
          missingCount++;
        } else {
          digitLetters.push(d);
          digitChars.push(String(CONSTANTS.DIGIT_VALUES[d]));
        }
      }
    }

    const digitString = digitChars.join('');
    const n = digitString.length;
    const digitStringSha256 = sha256(digitString);
    const hex = base4ToHex(digitString);

    const runningCounts = { R: 0, N: 0, S: 0, L: 0 };
    const jsonlLines = [];
    for (let k = 1; k <= n; k++) {
      const d = digitLetters[k - 1];
      runningCounts[d]++;
      const c = {
        R: runningCounts.R - k * balancePoint.R,
        N: runningCounts.N - k * balancePoint.N,
        S: runningCounts.S - k * balancePoint.S,
        L: runningCounts.L - k * balancePoint.L,
      };
      jsonlLines.push(
        JSON.stringify({
          k,
          digit: d,
          value: CONSTANTS.DIGIT_VALUES[d],
          c,
        })
      );
    }

    const balancedTapeJsonl = jsonlLines.length > 0 ? jsonlLines.join('\n') + '\n' : '';
    const balancedTapeFile = `balanced-tape-${seat}.jsonl`;
    balancedTapeJsonlBySeat[seat] = {
      filename: balancedTapeFile,
      content: balancedTapeJsonl,
      sha256: sha256(balancedTapeJsonl),
    };

    tapesBySeat[seat] = {
      length: n,
      missing_count: missingCount,
      digit_string: digitString,
      digit_string_sha256: digitStringSha256,
      hex,
      balanced_tape_file: balancedTapeFile,
      balanced_tape_sha256: balancedTapeJsonlBySeat[seat].sha256,
      final_counts: runningCounts,
    };
  }

  const report = {
    schemaVersion: 'phase2b-tapes-v1',
    mode: 'tapes',
    kept_episodes: keptRaw.length,
    dropped_episodes: 0,
    kept_keys_sha256: keptKeysSha256,
    eligible_episodes: eligibleEpisodes.length,
    explore_report_sha256: exploreReportSha256,
    balance_point_from_explore: balancePoint,
    seats_config: seatsCfg,
    tapes: tapesBySeat,
  };

  return {
    report,
    reportJson: JSON.stringify(report, null, 2) + '\n',
    reportMarkdown: renderTapesMarkdown(report),
    balancedTapeJsonlBySeat,
    keptKeysSha256,
    keptEpisodes: keptRaw.length,
    droppedEpisodes: 0,
  };
}

// ============================================================================
// Markdown Report Renderers (100% Generated from JSON)
// ============================================================================

function fmtFloat(v, digits = 6) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'undefined';
  return Number(v).toFixed(digits);
}

function renderExploreMarkdown(report) {
  const lines = [];
  lines.push('# Phase 2b Explore Report');
  lines.push('');
  lines.push(`- **Mode:** \`${report.mode}\``);
  lines.push(`- **Kept episodes:** ${report.kept_episodes}`);
  lines.push(`- **Dropped episodes:** ${report.dropped_episodes}`);
  lines.push(`- **Kept keys SHA-256:** \`${report.kept_keys_sha256}\``);
  lines.push(`- **Seat-eligible episodes:** ${report.seat_eligibility.eligible_count}`);
  lines.push(`- **Ineligible episodes:** ${report.seat_eligibility.ineligible_count}`);
  lines.push(`- **Focal seat:** \`${report.seats_config.focal}\` (guest seat: \`${report.seats_config.guest_seat}\`)`);
  lines.push('');

  lines.push('## Seat Digit Counts and Distributions');
  lines.push('');
  lines.push('| Seat | R | N | S | L | Missing | P(R) | P(N) | P(S) | P(L) |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of report.seats_config.seats) {
    const c = report.seat_counts[s];
    const d = report.seat_distributions[s];
    lines.push(
      `| \`${s}\` | ${c.R} | ${c.N} | ${c.S} | ${c.L} | ${c.missing} | ${fmtFloat(d ? d.R : null)} | ${fmtFloat(d ? d.N : null)} | ${fmtFloat(d ? d.S : null)} | ${fmtFloat(d ? d.L : null)} |`
    );
  }
  lines.push('');

  lines.push('## Balance Point and Seat Deviations');
  lines.push('');
  const b = report.balance_point;
  lines.push(
    `Balance point **b** (focal seat \`${report.seats_config.focal}\`): R=${fmtFloat(b ? b.R : null)}, N=${fmtFloat(b ? b.N : null)}, S=${fmtFloat(b ? b.S : null)}, L=${fmtFloat(b ? b.L : null)}.`
  );
  lines.push('');
  lines.push('| Seat | TVD from b | ΔR | ΔN | ΔS | ΔL |');
  lines.push('|---|---:|---:|---:|---:|---:|');
  for (const [s, info] of Object.entries(report.other_seats_vs_balance)) {
    const dev = info.deviation;
    lines.push(
      `| \`${s}\` | ${fmtFloat(info.tvd)} | ${fmtFloat(dev ? dev.R : null)} | ${fmtFloat(dev ? dev.N : null)} | ${fmtFloat(dev ? dev.S : null)} | ${fmtFloat(dev ? dev.L : null)} |`
    );
  }
  lines.push('');

  lines.push('## Per-Season TVD from Balance Point');
  lines.push('');
  const seats = report.seats_config.seats;
  lines.push(`| Season | ${seats.map((s) => `Seat ${s} TVD`).join(' | ')} |`);
  lines.push(`|---|${seats.map(() => '---:').join('|')}|`);
  for (const [season, sObj] of Object.entries(report.per_season_tvd)) {
    lines.push(`| ${season} | ${seats.map((s) => fmtFloat(sObj[s].tvd_from_b)).join(' | ')} |`);
  }
  lines.push('');

  if (report.seat_eligibility.ineligible_episodes.length > 0) {
    lines.push('## Ineligible Episodes');
    lines.push('');
    lines.push('| Episode | Reason |');
    lines.push('|---|---|');
    for (const ie of report.seat_eligibility.ineligible_episodes) {
      lines.push(`| \`${ie.episodeKey}\` | ${ie.reason} |`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function renderConfirmMarkdown(report) {
  const lines = [];
  lines.push('# Phase 2b Confirm Report');
  lines.push('');
  lines.push(`- **Mode:** \`${report.mode}\``);
  lines.push(`- **Kept confirmation episodes (T1–T3):** ${report.kept_episodes_confirmation}`);
  lines.push(`- **Dropped episodes (for T1–T3):** ${report.dropped_episodes_for_t1_t3}`);
  lines.push(`- **Kept confirmation keys SHA-256:** \`${report.kept_keys_sha256}\``);
  lines.push(`- **Explore report SHA-256:** \`${report.explore_report_sha256}\``);
  lines.push('');

  lines.push('## Tests T1–T4 and Holm Adjustment (α = 0.05)');
  lines.push('');
  lines.push('| Test | Status | Observed | Raw p | Holm Adjusted p | Significant |');
  lines.push('|---|---|---:|---:|---:|---|');
  for (const h of report.holm) {
    const t = report.tests[h.id];
    lines.push(
      `| ${h.id} | ${t.status} | ${fmtFloat(t.observed)} | ${fmtFloat(h.raw_p)} | ${fmtFloat(h.adjusted_p)} | ${h.significant === null ? 'undefined' : h.significant ? 'yes' : 'no'} |`
    );
  }
  lines.push('');

  lines.push('## T2 Details and Descriptive Subsets');
  lines.push('');
  const t2 = report.tests.T2;
  lines.push(`- **Included episodes:** ${t2.n_episodes}`);
  lines.push(`- **Excluded episodes:** ${t2.excluded_episodes.length}`);
  lines.push(
    `- **95% Bootstrap CI (2,000 resamples):** ${t2.ci_95 ? `[${fmtFloat(t2.ci_95[0])}, ${fmtFloat(t2.ci_95[1])}]` : 'undefined'}`
  );
  lines.push(`- **Flagged subset:** n=${t2.descriptive.flagged.n}, share=${fmtFloat(t2.descriptive.flagged.share)}`);
  lines.push(`- **Unflagged subset:** n=${t2.descriptive.unflagged.n}, share=${fmtFloat(t2.descriptive.unflagged.share)}`);
  lines.push(`- **Seat-eligible subset:** n=${t2.descriptive.seat_eligible.n}, share=${fmtFloat(t2.descriptive.seat_eligible.share)}`);
  lines.push('');

  lines.push('## Shuffle Control (Seed 20261129) vs Real');
  lines.push('');
  lines.push('| Test | Real Observed | Real p | Shuffle Control Observed | Shuffle Control p |');
  lines.push('|---|---:|---:|---:|---:|');
  lines.push(
    `| T1 | ${fmtFloat(report.tests.T1.observed)} | ${fmtFloat(report.tests.T1.p_value)} | ${fmtFloat(report.shuffle_control.T1.observed)} | ${fmtFloat(report.shuffle_control.T1.p_value)} |`
  );
  lines.push(
    `| T3 | ${fmtFloat(report.tests.T3.observed)} | ${fmtFloat(report.tests.T3.p_value)} | ${fmtFloat(report.shuffle_control.T3.observed)} | ${fmtFloat(report.shuffle_control.T3.p_value)} |`
  );
  lines.push('');

  return lines.join('\n');
}

function renderTapesMarkdown(report) {
  const lines = [];
  lines.push('# Phase 2b Tapes Report');
  lines.push('');
  lines.push(`- **Mode:** \`${report.mode}\``);
  lines.push(`- **Kept episodes:** ${report.kept_episodes}`);
  lines.push(`- **Dropped episodes:** ${report.dropped_episodes}`);
  lines.push(`- **Kept keys SHA-256:** \`${report.kept_keys_sha256}\``);
  lines.push(`- **Seat-eligible episodes:** ${report.eligible_episodes}`);
  lines.push(`- **Explore report SHA-256:** \`${report.explore_report_sha256}\``);
  lines.push('');

  lines.push('## Seat Tapes Summary');
  lines.push('');
  lines.push('| Seat | Length | Missing | Digit String SHA-256 | Balanced Tape File | Balanced Tape SHA-256 |');
  lines.push('|---|---:|---:|---|---|---|');
  for (const s of report.seats_config.seats) {
    const t = report.tapes[s];
    lines.push(
      `| \`${s}\` | ${t.length} | ${t.missing_count} | \`${t.digit_string_sha256}\` | \`${t.balanced_tape_file}\` | \`${t.balanced_tape_sha256}\` |`
    );
  }
  lines.push('');

  return lines.join('\n');
}

// ============================================================================
// CLI Entrypoint
// ============================================================================

function parseCliArgs(argv) {
  const args = {
    mode: null,
    collections: [],
    halves: null,
    shaExploration: null,
    shaConfirmation: null,
    seats: null,
    flagged: null,
    exploreReport: null,
    outDir: '.',
  };

  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode' && i + 1 < argv.length) args.mode = argv[++i];
    else if ((a === '--collection' || a === '--input') && i + 1 < argv.length) args.collections.push(argv[++i]);
    else if (a === '--halves' && i + 1 < argv.length) args.halves = argv[++i];
    else if (a === '--sha-exploration' && i + 1 < argv.length) args.shaExploration = argv[++i];
    else if (a === '--sha-confirmation' && i + 1 < argv.length) args.shaConfirmation = argv[++i];
    else if (a === '--seats' && i + 1 < argv.length) args.seats = argv[++i];
    else if (a === '--flagged' && i + 1 < argv.length) args.flagged = argv[++i];
    else if (a === '--explore-report' && i + 1 < argv.length) args.exploreReport = argv[++i];
    else if (a === '--out' && i + 1 < argv.length) args.outDir = argv[++i];
    else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`Unknown or incomplete CLI argument: ${a}`);
  }
  return args;
}

function main() {
  const args = parseCliArgs(process.argv);
  if (args.help || !args.mode || args.collections.length === 0 || !args.halves || !args.seats) {
    console.log(
      'Usage: node pipeline.js --mode <explore|confirm|tapes> --collection <results.json> [--collection ...] ' +
        '--halves <halves.json> --sha-exploration <hex> --sha-confirmation <hex> --seats <seats.json> ' +
        '[--flagged <flagged.json>] [--explore-report <explore-report.json>] [--out <dir>]'
    );
    process.exit(args.help ? 0 : 1);
  }

  const inputSha256s = {};
  const collections = [];
  for (const fp of args.collections) {
    const raw = fs.readFileSync(fp, 'utf8');
    inputSha256s[path.basename(fp)] = sha256(raw);
    collections.push(JSON.parse(raw));
  }
  const merged = mergeCollections(collections);

  const halvesRaw = fs.readFileSync(args.halves, 'utf8');
  inputSha256s[path.basename(args.halves)] = sha256(halvesRaw);
  const halves = JSON.parse(halvesRaw);

  const seatsRaw = fs.readFileSync(args.seats, 'utf8');
  inputSha256s[path.basename(args.seats)] = sha256(seatsRaw);
  const seatsCfg = JSON.parse(seatsRaw);

  let flagged = [];
  if (args.flagged) {
    const flaggedRaw = fs.readFileSync(args.flagged, 'utf8');
    inputSha256s[path.basename(args.flagged)] = sha256(flaggedRaw);
    flagged = JSON.parse(flaggedRaw);
  }

  let exploreReportObj = null;
  let exploreReportSha256 = null;
  if (args.exploreReport) {
    const expRepRaw = fs.readFileSync(args.exploreReport, 'utf8');
    exploreReportSha256 = sha256(expRepRaw);
    inputSha256s[path.basename(args.exploreReport)] = exploreReportSha256;
    exploreReportObj = JSON.parse(expRepRaw);
  }

  fs.mkdirSync(args.outDir, { recursive: true });
  const codeSha256 = sha256(fs.readFileSync(__filename, 'utf8'));

  let result;
  if (args.mode === 'explore') {
    result = runExploreMode(merged.episodes, halves, args.shaExploration, args.shaConfirmation, seatsCfg);
    fs.writeFileSync(path.join(args.outDir, 'explore-report.json'), result.reportJson, 'utf8');
    fs.writeFileSync(path.join(args.outDir, 'explore-report.md'), result.reportMarkdown, 'utf8');
  } else if (args.mode === 'confirm') {
    result = runConfirmMode(
      merged.episodes,
      halves,
      args.shaExploration,
      args.shaConfirmation,
      seatsCfg,
      flagged,
      exploreReportObj,
      exploreReportSha256
    );
    fs.writeFileSync(path.join(args.outDir, 'confirm-report.json'), result.reportJson, 'utf8');
    fs.writeFileSync(path.join(args.outDir, 'confirm-report.md'), result.reportMarkdown, 'utf8');
  } else if (args.mode === 'tapes') {
    result = runTapesMode(
      merged.episodes,
      halves,
      args.shaExploration,
      args.shaConfirmation,
      seatsCfg,
      exploreReportObj,
      exploreReportSha256
    );
    fs.writeFileSync(path.join(args.outDir, 'tapes-report.json'), result.reportJson, 'utf8');
    fs.writeFileSync(path.join(args.outDir, 'tapes-report.md'), result.reportMarkdown, 'utf8');
    for (const seat of seatsCfg.seats) {
      const bt = result.balancedTapeJsonlBySeat[seat];
      fs.writeFileSync(path.join(args.outDir, bt.filename), bt.content, 'utf8');
    }
  } else {
    throw new Error(`Unsupported mode "${args.mode}". Must be explore, confirm, or tapes.`);
  }

  const jsonlRecord = {
    mode: args.mode,
    code_sha256: codeSha256,
    input_sha256s: inputSha256s,
    kept_keys_sha256: result.keptKeysSha256,
    kept_episodes: result.keptEpisodes,
    dropped_episodes: result.droppedEpisodes,
  };
  fs.appendFileSync(path.join(args.outDir, 'results.jsonl'), JSON.stringify(jsonlRecord) + '\n', 'utf8');
}

if (require.main === module) {
  main();
}

module.exports = {
  CONSTANTS,
  createRng,
  sha256,
  canonicalStringify,
  getEpisodeKey,
  mergeCollections,
  applyDerivedSafe,
  quantile,
  compareCodePoint,
  fisherYatesShuffle,
  compareEpisodesAirOrder,
  mapOutcomeToDigit,
  computeDistribution,
  computeTvd,
  computeHolm,
  validateSeatsConfig,
  validateHalves,
  evaluateSeatEligibility,
  codeEpisode,
  base4ToHex,
  runExploreMode,
  runConfirmMode,
  runTapesMode,
};