#!/usr/bin/env node
'use strict';

/**
 * Synthetic Data Generator for Phase 2a Radix Pipeline (synth.js)
 *
 * Generates paired first-collection and re-collection datasets in the exact
 * schema of data-collection/PROMPT.md. Seeded and zero-dependency.
 */

const fs = require('fs');
const path = require('path');
const { createRng } = require('./radix');

const DEFAULT_JOKERS = ['ParticipantA', 'ParticipantB', 'ParticipantC', 'ParticipantD'];

function sampleFromDistribution(rng, entries) {
  const u = rng();
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += entries[i][1];
    if (u <= acc) return entries[i][0];
  }
  return entries[entries.length - 1][0];
}

function normalizeFrequencies(freqMap) {
  const entries = Object.entries(freqMap).filter(([, v]) => v > 0);
  if (entries.length === 0) {
    throw new Error('outcomeFrequencies must have at least one positive weight.');
  }
  const total = entries.reduce((s, [, v]) => s + v, 0);
  return entries.map(([k, v]) => [k, v / total]);
}

/**
 * Generates synthetic firstCollection and recollection datasets.
 *
 * @param {Object} params
 * @param {number} [params.episodes=120] Number of episodes in first collection
 * @param {number} [params.challengesPerEpisode=4] Challenges per episode
 * @param {string[]} [params.jokers] Participant names per episode
 * @param {Object<string, number>} [params.outcomeFrequencies] Outcome probabilities/weights
 * @param {Array<{pair: [string, string], rate: number}>} [params.blurredPairs=[]] Pairs that swap at random in re-collection
 * @param {number} [params.missingRate=0] Probability a row is recorded as `not_stated`
 * @param {number} [params.recollectionFraction=0.35] Fraction of episodes included in re-collection (1.0 = all)
 * @param {string} [params.defaultFormat='pass_fail'] Default challenge format
 * @param {number} [params.seed=20261129] Deterministic PRNG seed
 * @param {number} [params.unmatchedEpisodes=0] Number of re-collection episodes with altered challenge count
 * @param {number} [params.mismatchedNameRows=0] Number of re-collection rows with an altered participant name
 * @returns {{ firstCollection: Object, recollection: Object }}
 */
function generateSyntheticData(params = {}) {
  const numEpisodes = params.episodes !== undefined ? params.episodes : 120;
  const challengesPerEpisode = params.challengesPerEpisode !== undefined ? params.challengesPerEpisode : 4;
  const jokers = Array.isArray(params.jokers) && params.jokers.length > 0 ? params.jokers.slice() : DEFAULT_JOKERS.slice();
  const outcomeFrequencies = params.outcomeFrequencies || {
    passed: 0.35,
    failed: 0.30,
    safe: 0.25,
    lost: 0.10,
  };
  const blurredPairs = Array.isArray(params.blurredPairs) ? params.blurredPairs : [];
  const missingRate = params.missingRate !== undefined ? params.missingRate : 0;
  const recollectionFraction = params.recollectionFraction !== undefined ? params.recollectionFraction : 1.0;
  const defaultFormat = params.defaultFormat || 'pass_fail';
  const seed = params.seed !== undefined ? params.seed : 20261129;
  const unmatchedEpisodes = params.unmatchedEpisodes || 0;
  const mismatchedNameRows = params.mismatchedNameRows || 0;

  const rng = createRng(seed);
  const dist = normalizeFrequencies(outcomeFrequencies);

  // Build lookup for blurred pairs: outcome -> [{ target, rate }]
  const blurMap = new Map();
  for (const bp of blurredPairs) {
    const [a, b] = bp.pair;
    const rate = bp.rate;
    if (!blurMap.has(a)) blurMap.set(a, []);
    if (!blurMap.has(b)) blurMap.set(b, []);
    blurMap.get(a).push({ target: b, rate });
    blurMap.get(b).push({ target: a, rate });
  }

  const firstEpisodes = [];
  const recolEpisodes = [];

  const episodesPerSeason = 26;
  const numRecol = Math.min(numEpisodes, Math.max(1, Math.round(numEpisodes * recollectionFraction)));

  for (let e = 0; e < numEpisodes; e++) {
    const season = Math.floor(e / episodesPerSeason) + 1;
    const episodeNum = (e % episodesPerSeason) + 1;
    const airMonth = String(((e % 12) + 1)).padStart(2, '0');
    const airDay = String(((e % 28) + 1)).padStart(2, '0');
    const airYear = 2011 + Math.floor(e / episodesPerSeason);

    const baseEpMeta = {
      season,
      episode: episodeNum,
      title: `Synthetic Episode S${season}E${episodeNum}`,
      air_date: `${airYear}-${airMonth}-${airDay}`,
      kind: 'regular',
      jokers: jokers.slice(),
      absent: [],
      order_known: true,
      sources: [{ index: 1, url: `https://example.invalid/ep/s${season}e${episodeNum}`, kind: 'wiki' }],
      punished: [],
      punishment_basis: 'not_stated',
      punishment_source: 1,
      loss_tally_as_stated: null,
      conflicts: [],
      note: '',
    };

    const firstChallenges = [];
    const recolChallenges = [];
    const includeInRecol = e < numRecol;

    for (let c = 1; c <= challengesPerEpisode; c++) {
      const results1 = {};
      const results2 = {};

      for (const pName of jokers) {
        let outcome1;
        if (missingRate > 0 && rng() < missingRate) {
          outcome1 = 'not_stated';
        } else {
          outcome1 = sampleFromDistribution(rng, dist);
        }

        let outcome2 = outcome1;
        if (includeInRecol && outcome1 !== 'not_stated' && blurMap.has(outcome1)) {
          const rules = blurMap.get(outcome1);
          const u = rng();
          let acc = 0;
          for (const rule of rules) {
            acc += rule.rate;
            if (u < acc) {
              outcome2 = rule.target;
              break;
            }
          }
        }

        results1[pName] = {
          result: outcome1,
          points: null,
          source: 1,
          note: outcome1 === 'other' ? 'synthetic other' : '',
        };

        if (includeInRecol) {
          results2[pName] = {
            result: outcome2,
            points: null,
            source: 1,
            note: outcome2 === 'other' ? 'synthetic other' : '',
          };
        }
      }

      firstChallenges.push({
        index: c,
        label: `Challenge ${c}`,
        format: defaultFormat,
        results: results1,
      });

      if (includeInRecol) {
        recolChallenges.push({
          index: c,
          label: `Challenge ${c}`,
          format: defaultFormat,
          results: results2,
        });
      }
    }

    firstEpisodes.push({
      ...baseEpMeta,
      challenges: firstChallenges,
    });

    if (includeInRecol) {
      recolEpisodes.push({
        ...baseEpMeta,
        jokers: jokers.slice(),
        sources: baseEpMeta.sources.map((s) => ({ ...s })),
        challenges: recolChallenges,
      });
    }
  }

  // Optionally introduce unmatched episodes (different challenge counts in re-collection)
  for (let u = 0; u < Math.min(unmatchedEpisodes, recolEpisodes.length); u++) {
    const ep = recolEpisodes[recolEpisodes.length - 1 - u];
    if (ep.challenges.length > 1) {
      ep.challenges.pop();
    }
  }

  // Optionally introduce mismatched participant names in matched re-collection episodes
  let renamed = 0;
  for (let e = 0; e < recolEpisodes.length - unmatchedEpisodes && renamed < mismatchedNameRows; e++) {
    const ep = recolEpisodes[e];
    for (const ch of ep.challenges) {
      if (renamed >= mismatchedNameRows) break;
      const firstKey = Object.keys(ch.results)[0];
      if (firstKey) {
        ch.results[firstKey + '_Typo'] = ch.results[firstKey];
        delete ch.results[firstKey];
        renamed++;
      }
    }
  }

  return {
    firstCollection: {
      series: 'Impractical Jokers (US)',
      episodes: firstEpisodes,
    },
    recollection: {
      series: 'Impractical Jokers (US)',
      episodes: recolEpisodes,
    },
  };
}

function main() {
  const outDir = process.argv[2] || '.';
  const data = generateSyntheticData({
    episodes: 60,
    challengesPerEpisode: 4,
    seed: 20261129,
  });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'synth-first.json'), JSON.stringify(data.firstCollection, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'synth-recol.json'), JSON.stringify(data.recollection, null, 2) + '\n', 'utf8');
  console.log(`Generated synth-first.json and synth-recol.json in ${outDir}`);
}

if (require.main === module) {
  main();
}

module.exports = {
  DEFAULT_JOKERS,
  generateSyntheticData,
};
