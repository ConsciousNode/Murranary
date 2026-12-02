#!/usr/bin/env node
'use strict';

/**
 * Phase 2b — Synthetic Data Generator (synth.js)
 *
 * Seeded zero-dependency generator producing collections in the exact
 * data-collection/PROMPT.md schema with invented Joker names, configurable
 * per-seat digit probabilities, guest seat, ineligible episodes, punishment
 * rules (argmax, random, fixedSeat), carry effects, and drift between halves.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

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

// LIFT: synth.js sampleFromDistribution, unchanged
function sampleFromDistribution(rng, entries) {
  const u = rng();
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += entries[i][1];
    if (u <= acc) return entries[i][0];
  }
  return entries[entries.length - 1][0];
}

// LIFT: synth.js normalizeFrequencies, unchanged
function normalizeFrequencies(freqMap) {
  const entries = Object.entries(freqMap).filter(([, v]) => v > 0);
  if (entries.length === 0) {
    throw new Error('outcomeFrequencies must have at least one positive weight.');
  }
  const total = entries.reduce((s, [, v]) => s + v, 0);
  return entries.map(([k, v]) => [k, v / total]);
}

const DEFAULT_SEATS_CONFIG = Object.freeze({
  seats: ['G', 'B', 'C', 'D'],
  regulars: {
    G: 'Alvarez',
    B: 'Benson',
    C: 'Castillo',
    D: 'Donovan',
  },
  guest_seat: 'G',
  focal: 'B',
});

const DEFAULT_DIGIT_PROBS = Object.freeze({
  R: 0.08,
  N: 0.62,
  S: 0.05,
  L: 0.25,
});

const N_OUTCOMES = Object.freeze(['passed', 'safe', 'won', 'no_decision', 'tied']);

function digitToOutcome(digit, rng, allowDerivedFormat) {
  if (digit === 'R') return 'refused';
  if (digit === 'S') return 'sat_out';
  if (digit === 'L') return 'lost';
  if (digit === 'N') {
    if (allowDerivedFormat) return 'not_stated';
    return N_OUTCOMES[Math.floor(rng() * N_OUTCOMES.length)];
  }
  return 'not_stated';
}

function shiftDistForCarry(probs, carryEffect) {
  if (!carryEffect || carryEffect === 0) return probs;
  const newL = Math.min(0.95, Math.max(0.01, probs.L + carryEffect));
  const oldNonL = probs.R + probs.N + probs.S;
  const newNonL = 1 - newL;
  const scale = oldNonL > 0 ? newNonL / oldNonL : 0;
  return {
    R: probs.R * scale,
    N: probs.N * scale,
    S: probs.S * scale,
    L: newL,
  };
}

/**
 * Generates synthetic Phase 2b dataset + halves.json + seats.json + flagged.json.
 */
function generatePhase2bData(options = {}) {
  const seed = options.seed !== undefined ? options.seed : 20261129;
  const rng = createRng(seed);

  const seatsCfg = options.seatsConfig
    ? JSON.parse(JSON.stringify(options.seatsConfig))
    : JSON.parse(JSON.stringify(DEFAULT_SEATS_CONFIG));

  const numEpisodes = options.episodes !== undefined ? options.episodes : 80;
  const episodesPerSeason = options.episodesPerSeason !== undefined ? options.episodesPerSeason : 20;
  const challengesPerEpisode = options.challengesPerEpisode !== undefined ? options.challengesPerEpisode : 4;
  const includeBritishInvasion = options.includeBritishInvasion !== undefined ? options.includeBritishInvasion : false;
  const missingRate = options.missingRate !== undefined ? options.missingRate : 0.04;
  const derivedSafeRate = options.derivedSafeRate !== undefined ? options.derivedSafeRate : 0.25;
  const guestRate = options.guestRate !== undefined ? options.guestRate : 0.15;
  const ineligibleCount = options.ineligibleCount !== undefined ? options.ineligibleCount : 0;
  const punishmentRule = options.punishmentRule || 'argmax'; // 'argmax' | 'random' | { fixedSeat }
  const carryEffect = options.carryEffect !== undefined ? options.carryEffect : 0;
  const driftProbs = options.driftProbs || null; // optional { R, N, S, L } for focal seat in confirmation
  const flaggedRate = options.flaggedRate !== undefined ? options.flaggedRate : 0.15;

  const baseSeatProbs = {};
  for (const s of seatsCfg.seats) {
    baseSeatProbs[s] =
      options.seatProbs && options.seatProbs[s]
        ? { ...options.seatProbs[s] }
        : { ...DEFAULT_DIGIT_PROBS };
  }

  // Decide halves per episode first so drift can be applied cleanly to confirmation episodes
  const episodeSpecs = [];
  for (let e = 0; e < numEpisodes; e++) {
    const season = Math.floor(e / episodesPerSeason) + 1;
    const epNum = (e % episodesPerSeason) + 1;
    // Alternating blocks of 2 or alternating 0/1 inside season to keep both halves balanced
    // and ensure adjacent (P, X) confirmation pairs exist for T3!
    const inSeasonIdx = e % episodesPerSeason;
    const half = inSeasonIdx < Math.floor(episodesPerSeason / 2) ? 'exploration' : 'confirmation';
    episodeSpecs.push({
      key: `S${season}E${epNum}`,
      season,
      episode: epNum,
      title: `Synthetic Episode S${season}E${epNum}`,
      half,
      isBritishInvasion: false,
    });
  }

  if (includeBritishInvasion) {
    episodeSpecs.push({
      key: 'BritishInvasion',
      season: null,
      episode: null,
      title: 'British Invasion',
      half: 'confirmation',
      isBritishInvasion: true,
    });
  }

  // Pick ineligible indices if requested (spread across episodes)
  const ineligibleMap = new Map();
  const ineligTypes = ['three_jokers', 'absent_regular', 'two_guests'];
  for (let k = 0; k < Math.min(ineligibleCount, episodeSpecs.length); k++) {
    const idx = Math.floor(((k + 1) * episodeSpecs.length) / (ineligibleCount + 1));
    ineligibleMap.set(idx, ineligTypes[k % ineligTypes.length]);
  }

  const episodes = [];
  const explorationKeys = [];
  const confirmationKeys = [];
  const flaggedKeys = [];

  let prevPunishedBySeason = new Map();

  for (let idx = 0; idx < episodeSpecs.length; idx++) {
    const spec = episodeSpecs[idx];
    if (spec.half === 'exploration') explorationKeys.push(spec.key);
    else confirmationKeys.push(spec.key);

    if (rng() < flaggedRate) flaggedKeys.push(spec.key);

    const nonGuestSeats = seatsCfg.seats.filter((s) => s !== seatsCfg.guest_seat);
    const ineligType = ineligibleMap.get(idx) || null;
    let jokers;
    let absent = [];
    let seatForJoker = new Map();

    if (ineligType === 'three_jokers') {
      jokers = nonGuestSeats.map((s) => seatsCfg.regulars[s]);
      absent = [seatsCfg.regulars[seatsCfg.guest_seat]];
      for (const s of nonGuestSeats) seatForJoker.set(seatsCfg.regulars[s], s);
    } else if (ineligType === 'absent_regular') {
      const droppedSeat = nonGuestSeats[0];
      jokers = [
        seatsCfg.regulars[seatsCfg.guest_seat],
        ...nonGuestSeats.slice(1).map((s) => seatsCfg.regulars[s]),
        `GuestSolo_${idx}`,
      ];
      absent = [seatsCfg.regulars[droppedSeat]];
      seatForJoker.set(seatsCfg.regulars[seatsCfg.guest_seat], seatsCfg.guest_seat);
      for (const s of nonGuestSeats.slice(1)) seatForJoker.set(seatsCfg.regulars[s], s);
      seatForJoker.set(`GuestSolo_${idx}`, droppedSeat);
    } else if (ineligType === 'two_guests') {
      const droppedSeat = nonGuestSeats[0];
      jokers = [
        `GuestAlpha_${idx}`,
        `GuestBeta_${idx}`,
        ...nonGuestSeats.slice(1).map((s) => seatsCfg.regulars[s]),
      ];
      absent = [seatsCfg.regulars[seatsCfg.guest_seat], seatsCfg.regulars[droppedSeat]];
      seatForJoker.set(`GuestAlpha_${idx}`, seatsCfg.guest_seat);
      seatForJoker.set(`GuestBeta_${idx}`, droppedSeat);
      for (const s of nonGuestSeats.slice(1)) seatForJoker.set(seatsCfg.regulars[s], s);
    } else {
      const useGuest = rng() < guestRate;
      const gHolder = useGuest ? `GuestStar_${idx}` : seatsCfg.regulars[seatsCfg.guest_seat];
      if (useGuest) absent = [seatsCfg.regulars[seatsCfg.guest_seat]];
      jokers = seatsCfg.seats.map((s) => (s === seatsCfg.guest_seat ? gHolder : seatsCfg.regulars[s]));
      for (const s of seatsCfg.seats) {
        seatForJoker.set(s === seatsCfg.guest_seat ? gHolder : seatsCfg.regulars[s], s);
      }
    }

    const seasonKey = spec.isBritishInvasion ? 'BritishInvasion' : String(spec.season);
    const prevPunished = prevPunishedBySeason.get(seasonKey) || new Set();

    const challenges = [];
    const lrCounts = new Map();
    for (const j of jokers) lrCounts.set(j, 0);

    for (let c = 1; c <= challengesPerEpisode; c++) {
      const useDerivedFormat = rng() < derivedSafeRate;
      const format = useDerivedFormat ? 'single_loser' : 'pass_fail';
      const digits = {};

      for (const j of jokers) {
        if (missingRate > 0 && rng() < missingRate) {
          digits[j] = null;
          continue;
        }
        const seat = seatForJoker.get(j) || seatsCfg.focal;
        let probs = baseSeatProbs[seat];
        if (spec.half === 'confirmation' && driftProbs && seat === seatsCfg.focal) {
          probs = driftProbs;
        }
        if (carryEffect !== 0 && prevPunished.has(j)) {
          probs = shiftDistForCarry(probs, carryEffect);
        }
        const norm = normalizeFrequencies(probs);
        const d = sampleFromDistribution(rng, norm);
        digits[j] = d;
        if (d === 'L' || d === 'R') {
          lrCounts.set(j, lrCounts.get(j) + 1);
        }
      }

      const hasLoser = Object.values(digits).some((d) => d === 'L');
      const results = {};
      for (const j of jokers) {
        const d = digits[j];
        let outcome;
        if (d === null) {
          // If format is single_loser and a loser exists, not_stated would become derived safe!
          // Keep true missing rows in pass_fail or when no loser exists.
          outcome = 'not_stated';
        } else {
          outcome = digitToOutcome(d, rng, useDerivedFormat && hasLoser && d === 'N');
        }
        results[j] = {
          result: outcome,
          points: null,
          source: 1,
          note: '',
        };
      }

      // If any row was meant to be true missing in a derived format with a loser, switch format to pass_fail
      const hadTrueMissing = jokers.some((j) => digits[j] === null);
      const finalFormat = hadTrueMissing && hasLoser && useDerivedFormat ? 'pass_fail' : format;
      if (finalFormat === 'pass_fail' && useDerivedFormat && hasLoser) {
        for (const j of jokers) {
          if (digits[j] === 'N' && results[j].result === 'not_stated') {
            results[j].result = 'safe';
          }
        }
      }

      challenges.push({
        index: c,
        label: `Challenge ${c}`,
        format: finalFormat,
        results,
      });
    }

    // Determine punishment
    let punished = [];
    let punishmentBasis = 'most_losses';
    if (punishmentRule === 'argmax') {
      let maxLR = -Infinity;
      for (const v of lrCounts.values()) if (v > maxLR) maxLR = v;
      const argmax = jokers.filter((j) => lrCounts.get(j) === maxLR);
      punished = [argmax[Math.floor(rng() * argmax.length)]];
    } else if (punishmentRule === 'random') {
      punished = [jokers[Math.floor(rng() * jokers.length)]];
    } else if (punishmentRule && typeof punishmentRule === 'object' && punishmentRule.fixedSeat) {
      const targetSeat = punishmentRule.fixedSeat;
      const holder = jokers.find((j) => seatForJoker.get(j) === targetSeat) || jokers[0];
      punished = [holder];
    } else if (punishmentRule === 'none') {
      punished = [];
      punishmentBasis = 'none';
    }

    prevPunishedBySeason.set(seasonKey, new Set(punished));

    episodes.push({
      season: spec.season,
      episode: spec.episode,
      title: spec.title,
      air_date: `2020-01-${String((idx % 28) + 1).padStart(2, '0')}`,
      kind: spec.isBritishInvasion ? 'special' : 'regular',
      jokers,
      absent,
      order_known: true,
      sources: [{ index: 1, url: `https://example.invalid/${spec.key}`, kind: 'wiki' }],
      challenges,
      punished,
      punishment_basis: punishmentBasis,
      punishment_source: 1,
      loss_tally_as_stated: null,
      conflicts: [],
      note: '',
    });
  }

  const halves = {
    exploration: explorationKeys,
    confirmation: confirmationKeys,
  };

  return {
    collection: {
      series: 'Synthetic Series',
      episodes,
    },
    halves,
    shaExploration: sha256(explorationKeys.join('\n')),
    shaConfirmation: sha256(confirmationKeys.join('\n')),
    seats: seatsCfg,
    flagged: flaggedKeys,
  };
}

function main() {
  const outDir = process.argv[2] || '.';
  const gen = generatePhase2bData({
    episodes: 80,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    includeBritishInvasion: true,
    ineligibleCount: 4,
    seed: 20261129,
  });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(gen.collection, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'halves.json'), JSON.stringify(gen.halves, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'seats.json'), JSON.stringify(gen.seats, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'flagged.json'), JSON.stringify(gen.flagged, null, 2) + '\n', 'utf8');
  console.log(`Generated synthetic Phase 2b inputs in ${outDir}`);
  console.log(`--sha-exploration ${gen.shaExploration}`);
  console.log(`--sha-confirmation ${gen.shaConfirmation}`);
}

if (require.main === module) {
  main();
}

module.exports = {
  DEFAULT_SEATS_CONFIG,
  DEFAULT_DIGIT_PROBS,
  createRng,
  sha256,
  sampleFromDistribution,
  normalizeFrequencies,
  generatePhase2bData,
};