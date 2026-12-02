#!/usr/bin/env node
'use strict';

/**
 * Phase 2a — The Radix Procedure (radix.js)
 *
 * Implements Steps 1–4, episode-cluster bootstrap CIs, stability run,
 * no-fold sensitivity run, provenance logging (results.jsonl),
 * Markdown report generation from JSON, and the five preregistered controls.
 *
 * Zero dependencies (Node built-ins only). Deterministic.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ============================================================================
// Fixed Preregistered Constants (DO NOT TUNE)
// ============================================================================

const CONSTANTS = Object.freeze({
  ROW_KEY_SALT: 'phase2a-radix-v1-salt-20261129',
  MERGE_SA_THRESHOLD: 0.80,
  MIN_MATCHED_ROWS_PER_OUTCOME: 10,
  REAL_DIGIT_BAR: 0.01,
  BOOTSTRAP_RESAMPLES: 2000,
  BOOTSTRAP_SEED: 20261129,
  CI_ALPHA: 0.05,
  DERIVED_SAFE_FORMATS: Object.freeze(['single_loser', 'scored', 'team']),
  VALID_FORMATS: Object.freeze(['pass_fail', 'single_loser', 'scored', 'team', 'other', 'not_stated']),
});

// Embedded codebook matching CODEBOOK.md (names, order, fold targets)
const CODEBOOK = Object.freeze([
  Object.freeze({ order: 1, name: 'refused', foldTarget: 'failed', isRoot: false, neverDigit: false }),
  Object.freeze({ order: 2, name: 'tied', foldTarget: 'no_decision', isRoot: false, neverDigit: false }),
  Object.freeze({ order: 3, name: 'no_decision', foldTarget: 'safe', isRoot: false, neverDigit: false }),
  Object.freeze({ order: 4, name: 'sat_out', foldTarget: null, isRoot: true, neverDigit: false }),
  Object.freeze({ order: 5, name: 'won', foldTarget: 'passed', isRoot: false, neverDigit: false }),
  Object.freeze({ order: 6, name: 'lost', foldTarget: null, isRoot: true, neverDigit: false }),
  Object.freeze({ order: 7, name: 'passed', foldTarget: 'safe', isRoot: false, neverDigit: false }),
  Object.freeze({ order: 8, name: 'failed', foldTarget: 'lost', isRoot: false, neverDigit: false }),
  Object.freeze({ order: 9, name: 'safe', foldTarget: null, isRoot: true, neverDigit: false }),
  Object.freeze({ order: 10, name: 'other', foldTarget: null, isRoot: false, neverDigit: true }),
]);

// ============================================================================
// Deterministic Utilities
// ============================================================================

function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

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

function getEpisodeKey(ep) {
  if (typeof ep.title === 'string' && ep.title.trim().toLowerCase() === 'british invasion') {
    return 'title:' + ep.title.trim();
  }
  if (ep.season === null || ep.season === undefined || ep.episode === null || ep.episode === undefined) {
    if (typeof ep.title === 'string' && ep.title.trim().length > 0) {
      return 'title:' + ep.title.trim();
    }
    throw new Error('Episode missing both (season, episode) and title.');
  }
  return `S${ep.season}E${ep.episode}`;
}

function computeRowKey(episodeKey, challengeIndex, participantName) {
  return sha256(`${CONSTANTS.ROW_KEY_SALT}\0${episodeKey}\0${challengeIndex}\0${participantName}`);
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// ============================================================================
// Input Loading & Duplicate Episode Validation
// ============================================================================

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

function loadCollectionFiles(filePaths) {
  const inputHashes = [];
  const collections = [];
  for (const fp of filePaths) {
    const raw = fs.readFileSync(fp, 'utf8');
    inputHashes.push({ file: path.basename(fp), sha256: sha256(raw) });
    collections.push(JSON.parse(raw));
  }
  const merged = mergeCollections(collections);
  return { ...merged, inputHashes };
}

// ============================================================================
// STEP 1: Outcomes, Derived Safe, and Blinding
// (This is the ONLY stage permitted to read Joker/guest/seat fields.)
// ============================================================================

function step1IngestCollection(episodes, codebook, options = {}) {
  const loserOutcomes = new Set(options.loserOutcomes || ['lost']);
  const validOutcomes = new Set(codebook.map((c) => c.name));
  validOutcomes.add('not_stated');
  const derivedSafeFormats = new Set(CONSTANTS.DERIVED_SAFE_FORMATS);

  const blindedEpisodes = [];
  let totalRawRows = 0;
  let missingRows = 0;
  let statedSafeRows = 0;
  let derivedSafeRows = 0;
  const otherRows = [];

  for (const ep of episodes) {
    const episodeKey = getEpisodeKey(ep);
    const challenges = Array.isArray(ep.challenges) ? ep.challenges : [];
    const blindedChallenges = [];

    for (const ch of challenges) {
      const chIndex = ch.index;
      const challengeKey = `${episodeKey}#C${chIndex}`;
      const format = ch.format;
      const resultsObj = ch.results || {};
      const participantNames = Object.keys(resultsObj).sort();

      // Check if a named loser exists in this challenge for derived safe
      const canDeriveSafe = derivedSafeFormats.has(format) &&
        participantNames.some((name) => resultsObj[name] && loserOutcomes.has(resultsObj[name].result));

      const blindedRows = [];
      for (const name of participantNames) {
        const entry = resultsObj[name];
        if (!entry || typeof entry.result !== 'string') {
          throw new Error(`Missing result in ${challengeKey}.`);
        }
        let outcome = entry.result;
        if (!validOutcomes.has(outcome)) {
          throw new Error(`Invalid outcome "${outcome}" in ${challengeKey}.`);
        }

        let derived = false;
        totalRawRows++;

        if (outcome === 'not_stated' && canDeriveSafe) {
          outcome = 'safe';
          derived = true;
          derivedSafeRows++;
        } else if (outcome === 'safe') {
          statedSafeRows++;
        } else if (outcome === 'not_stated') {
          missingRows++;
        }

        const rowKey = computeRowKey(episodeKey, chIndex, name);

        if (outcome === 'other') {
          otherRows.push({
            episodeKey,
            challengeIndex: chIndex,
            rowKey,
            note: typeof entry.note === 'string' ? entry.note : '',
          });
        }

        // Strictly anonymized row: no participant/joker/guest/seat fields
        blindedRows.push({
          rowKey,
          episodeKey,
          challengeKey,
          challengeIndex: chIndex,
          outcome,
          derived,
        });
      }

      blindedChallenges.push({
        challengeKey,
        challengeIndex: chIndex,
        rows: blindedRows,
      });
    }

    blindedEpisodes.push({
      episodeKey,
      challengeCount: challenges.length,
      challenges: blindedChallenges,
    });
  }

  return {
    episodes: blindedEpisodes,
    counts: {
      episodeCount: blindedEpisodes.length,
      challengeCount: blindedEpisodes.reduce((acc, e) => acc + e.challengeCount, 0),
      totalRawRows,
      missingRows,
      otherRowsCount: otherRows.length,
      statedSafeRows,
      derivedSafeRows,
    },
    otherRows,
  };
}

// === BEGIN STEP 2-4 BLIND ZONE ===
// Nothing inside this zone may read a Joker name, guest name, or seat field.

function buildCodebookMaps(codebook) {
  const orderMap = new Map();
  const foldTargetMap = new Map();
  const neverDigitSet = new Set();
  const digitCandidates = [];

  for (const entry of codebook) {
    orderMap.set(entry.name, entry.order);
    foldTargetMap.set(entry.name, entry.foldTarget);
    if (entry.neverDigit) {
      neverDigitSet.add(entry.name);
    } else {
      digitCandidates.push(entry.name);
    }
  }
  return { orderMap, foldTargetMap, neverDigitSet, digitCandidates };
}

function computeSpecificAgreementAndKappa(n_ii, n_jj, n_ij, n_ji) {
  const total = n_ii + n_jj + n_ij + n_ji;
  const denomI = 2 * n_ii + n_ij + n_ji;
  const denomJ = 2 * n_jj + n_ij + n_ji;
  const saI = denomI > 0 ? (2 * n_ii) / denomI : null;
  const saJ = denomJ > 0 ? (2 * n_jj) / denomJ : null;

  let kappa = null;
  if (total > 0) {
    const po = (n_ii + n_jj) / total;
    const rowI = n_ii + n_ij;
    const colI = n_ii + n_ji;
    const rowJ = n_ji + n_jj;
    const colJ = n_ij + n_jj;
    const pe = (rowI * colI + rowJ * colJ) / (total * total);
    if (Math.abs(1 - pe) > 1e-12) {
      kappa = (po - pe) / (1 - pe);
    }
  }

  return {
    n_ii,
    n_jj,
    n_ij,
    n_ji,
    totalMatchedPairRows: total,
    countIEither: n_ii + n_ij + n_ji,
    countJEither: n_jj + n_ij + n_ji,
    saI,
    saJ,
    kappa,
  };
}

function matchCollectionsByRowKey(firstBlinded, recolBlinded) {
  const firstEpMap = new Map();
  for (const ep of firstBlinded.episodes) {
    firstEpMap.set(ep.episodeKey, ep);
  }
  const recolEpMap = new Map();
  for (const ep of recolBlinded.episodes) {
    recolEpMap.set(ep.episodeKey, ep);
  }

  let matchedEpisodeCount = 0;
  let unmatchedEpisodeCount = 0;
  let recollectionOnlyEpisodeCount = 0;
  const unmatchedEpisodes = [];
  let matchedRowCount = 0;
  let unmatchedRowsFirstInMatchedEps = 0;
  let unmatchedRowsRecolInMatchedEps = 0;

  // Map episodeKey -> array of [outcome1, outcome2] for matched rows
  const matchedPairsByEpisode = new Map();

  for (const [epKey, ep2] of recolEpMap.entries()) {
    if (!firstEpMap.has(epKey)) {
      recollectionOnlyEpisodeCount++;
      continue;
    }
    const ep1 = firstEpMap.get(epKey);
    if (ep1.challengeCount !== ep2.challengeCount) {
      unmatchedEpisodeCount++;
      unmatchedEpisodes.push({
        episodeKey: epKey,
        firstChallengeCount: ep1.challengeCount,
        recollectionChallengeCount: ep2.challengeCount,
      });
      continue;
    }

    matchedEpisodeCount++;
    const map1 = new Map();
    for (const ch of ep1.challenges) {
      for (const row of ch.rows) {
        map1.set(row.rowKey, row.outcome);
      }
    }
    const map2 = new Map();
    for (const ch of ep2.challenges) {
      for (const row of ch.rows) {
        map2.set(row.rowKey, row.outcome);
      }
    }

    const epPairs = [];
    for (const [rk, o1] of map1.entries()) {
      if (map2.has(rk)) {
        matchedRowCount++;
        epPairs.push([o1, map2.get(rk)]);
      } else {
        unmatchedRowsFirstInMatchedEps++;
      }
    }
    for (const rk of map2.keys()) {
      if (!map1.has(rk)) {
        unmatchedRowsRecolInMatchedEps++;
      }
    }
    matchedPairsByEpisode.set(epKey, epPairs);
  }

  return {
    summary: {
      recollectionEpisodeCount: recolEpMap.size,
      matchedEpisodeCount,
      unmatchedEpisodeCount,
      recollectionOnlyEpisodeCount,
      unmatchedEpisodes,
      matchedRowCount,
      unmatchedRowsFirstInMatchedEps,
      unmatchedRowsRecolInMatchedEps,
      unmatchedRowsKeyMismatchTotal: unmatchedRowsFirstInMatchedEps + unmatchedRowsRecolInMatchedEps,
    },
    matchedPairsByEpisode,
  };
}

function buildEpisodeSummaries(firstBlinded, matchedPairsByEpisode, codebook) {
  const { digitCandidates } = buildCodebookMaps(codebook);
  const outcomeToIdx = new Map();
  for (let i = 0; i < digitCandidates.length; i++) {
    outcomeToIdx.set(digitCandidates[i], i);
  }
  const K = digitCandidates.length;

  const summaries = [];
  for (const ep of firstBlinded.episodes) {
    // Per-challenge outcome bitmasks / sets and row counts
    const rowCounts = new Int32Array(K);
    const challenges = [];
    let otherChallengeCount = 0;
    let nonEmptyChallengeCount = 0;

    for (const ch of ep.challenges) {
      const chOutcomeCounts = new Int32Array(K);
      let hasAnyCandidate = false;
      let hasOther = false;
      for (const row of ch.rows) {
        if (row.outcome === 'other') {
          hasOther = true;
        } else if (outcomeToIdx.has(row.outcome)) {
          const idx = outcomeToIdx.get(row.outcome);
          chOutcomeCounts[idx]++;
          rowCounts[idx]++;
          hasAnyCandidate = true;
        }
      }
      if (hasOther) otherChallengeCount++;
      if (hasAnyCandidate || hasOther) nonEmptyChallengeCount++;
      const presentIndices = [];
      for (let i = 0; i < K; i++) {
        if (chOutcomeCounts[i] > 0) presentIndices.push(i);
      }
      challenges.push({ presentIndices, counts: chOutcomeCounts });
    }

    // Per-episode matched confusion matrix (K x K)
    const confMatrix = new Int32Array(K * K);
    const epPairs = matchedPairsByEpisode.get(ep.episodeKey);
    let hasMatchedRows = false;
    if (epPairs && epPairs.length > 0) {
      for (const [o1, o2] of epPairs) {
        if (outcomeToIdx.has(o1) && outcomeToIdx.has(o2)) {
          const i1 = outcomeToIdx.get(o1);
          const i2 = outcomeToIdx.get(o2);
          confMatrix[i1 * K + i2]++;
          hasMatchedRows = true;
        }
      }
    }

    summaries.push({
      episodeKey: ep.episodeKey,
      rowCounts,
      challenges,
      otherChallengeCount,
      nonEmptyChallengeCount,
      confMatrix,
      hasMatchedRows,
    });
  }

  return { summaries, outcomeToIdx, digitCandidates, K };
}

function makeGroupName(members) {
  return members.slice().sort().join('/');
}

function runSteps2To4Core(episodeSummaries, episodeWeights, codebook, options = {}) {
  const disableFolding = Boolean(options.disableFolding);
  const { orderMap, foldTargetMap, digitCandidates } = buildCodebookMaps(codebook);
  const K = digitCandidates.length;

  // Aggregate row counts and confusion matrix using episodeWeights
  const totalRowCounts = new Int32Array(K);
  const totalConf = new Int32Array(K * K);
  let totalOtherChallenges = 0;
  let totalNonEmptyChallenges = 0;

  for (let e = 0; e < episodeSummaries.length; e++) {
    const w = episodeWeights[e];
    if (w === 0) continue;
    const s = episodeSummaries[e];
    totalOtherChallenges += w * s.otherChallengeCount;
    totalNonEmptyChallenges += w * s.nonEmptyChallengeCount;
    for (let i = 0; i < K; i++) {
      totalRowCounts[i] += w * s.rowCounts[i];
    }
    if (s.hasMatchedRows) {
      for (let idx = 0; idx < K * K; idx++) {
        totalConf[idx] += w * s.confMatrix[idx];
      }
    }
  }

  // Outcomes with zero rows in the first collection are not groups (listed as absent)
  const presentIndices = [];
  const absentOutcomes = [];
  for (let i = 0; i < K; i++) {
    if (totalRowCounts[i] > 0) {
      presentIndices.push(i);
    } else {
      absentOutcomes.push(digitCandidates[i]);
    }
  }

  // ---- STEP 2: Merge rule ----
  const mergeLog = [];
  const adj = new Map();
  for (const i of presentIndices) adj.set(i, new Set());

  for (let a = 0; a < presentIndices.length; a++) {
    for (let b = a + 1; b < presentIndices.length; b++) {
      const i = presentIndices[a];
      const j = presentIndices[b];
      const nameI = digitCandidates[i];
      const nameJ = digitCandidates[j];

      const n_ii = totalConf[i * K + i];
      const n_jj = totalConf[j * K + j];
      const n_ij = totalConf[i * K + j];
      const n_ji = totalConf[j * K + i];

      const stats = computeSpecificAgreementAndKappa(n_ii, n_jj, n_ij, n_ji);
      const testable =
        stats.countIEither >= CONSTANTS.MIN_MATCHED_ROWS_PER_OUTCOME &&
        stats.countJEither >= CONSTANTS.MIN_MATCHED_ROWS_PER_OUTCOME;

      const isFoldTargetPair =
        foldTargetMap.get(nameI) === nameJ || foldTargetMap.get(nameJ) === nameI;

      let merged = false;
      let reason = '';

      if (testable) {
        if (stats.saI >= CONSTANTS.MERGE_SA_THRESHOLD && stats.saJ >= CONSTANTS.MERGE_SA_THRESHOLD) {
          merged = false;
          reason = 'distinct_above_threshold';
        } else {
          merged = true;
          reason = 'blurred_below_threshold';
        }
      } else {
        if (isFoldTargetPair) {
          merged = true;
          reason = 'untestable_fold_target_merge';
        } else {
          merged = false;
          reason = 'untestable_no_merge';
        }
      }

      if (merged) {
        adj.get(i).add(j);
        adj.get(j).add(i);
      }

      mergeLog.push({
        pair: [nameI, nameJ],
        n_ii: stats.n_ii,
        n_jj: stats.n_jj,
        n_ij: stats.n_ij,
        n_ji: stats.n_ji,
        totalMatchedPairRows: stats.totalMatchedPairRows,
        countIEither: stats.countIEither,
        countJEither: stats.countJEither,
        saI: stats.saI,
        saJ: stats.saJ,
        kappa: stats.kappa,
        testable,
        isFoldTargetPair,
        merged,
        reason,
      });
    }
  }

  // Connected components -> initial groups
  const visited = new Set();
  let groups = [];
  for (const start of presentIndices) {
    if (visited.has(start)) continue;
    const comp = [];
    const queue = [start];
    visited.add(start);
    while (queue.length > 0) {
      const curr = queue.shift();
      comp.push(curr);
      for (const nxt of adj.get(curr)) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    comp.sort((x, y) => orderMap.get(digitCandidates[x]) - orderMap.get(digitCandidates[y]));
    const members = comp.map((idx) => digitCandidates[idx]);
    groups.push({
      memberIndices: comp,
      members,
      name: makeGroupName(members),
    });
  }

  // ---- STEP 3: Real-digit bar and folding ----
  function computeGroupShares(activeGroups) {
    const outcomeToGroupIdx = new Int32Array(K).fill(-1);
    for (let g = 0; g < activeGroups.length; g++) {
      for (const idx of activeGroups[g].memberIndices) {
        outcomeToGroupIdx[idx] = g;
      }
    }

    const G = activeGroups.length;
    const challengeCounts = new Int32Array(G);
    const rowCounts = new Int32Array(G);
    let denominatorChallenges = 0;
    let totalCountedRows = 0;

    const seenInChallenge = new Uint8Array(G);

    for (let e = 0; e < episodeSummaries.length; e++) {
      const w = episodeWeights[e];
      if (w === 0) continue;
      const ep = episodeSummaries[e];
      for (const ch of ep.challenges) {
        let chHasCounted = false;
        seenInChallenge.fill(0);
        for (const oIdx of ch.presentIndices) {
          const gIdx = outcomeToGroupIdx[oIdx];
          if (gIdx !== -1) {
            chHasCounted = true;
            seenInChallenge[gIdx] = 1;
            const rc = w * ch.counts[oIdx];
            rowCounts[gIdx] += rc;
            totalCountedRows += rc;
          }
        }
        if (chHasCounted) {
          denominatorChallenges += w;
          for (let g = 0; g < G; g++) {
            if (seenInChallenge[g]) challengeCounts[g] += w;
          }
        }
      }
    }

    return {
      denominatorChallenges,
      totalCountedRows,
      groupStats: activeGroups.map((grp, g) => ({
        group: grp,
        challengeCount: challengeCounts[g],
        rowCount: rowCounts[g],
        challengeShare: denominatorChallenges > 0 ? challengeCounts[g] / denominatorChallenges : 0,
        rowShare: totalCountedRows > 0 ? rowCounts[g] / totalCountedRows : 0,
      })),
    };
  }

  const foldLog = [];
  const setAsideGroups = [];
  let setAsideRowCount = 0;
  let stepNum = 0;

  while (groups.length > 0) {
    const { denominatorChallenges, groupStats } = computeGroupShares(groups);
    const underBar = groupStats.filter((gs) => gs.challengeShare < CONSTANTS.REAL_DIGIT_BAR);
    if (underBar.length === 0) break;

    // Smallest share first; deterministic tie-break by rowCount, then earliest codebook order
    underBar.sort((a, b) => {
      if (a.challengeShare !== b.challengeShare) return a.challengeShare - b.challengeShare;
      if (a.rowCount !== b.rowCount) return a.rowCount - b.rowCount;
      const ordA = Math.min(...a.group.members.map((m) => orderMap.get(m)));
      const ordB = Math.min(...b.group.members.map((m) => orderMap.get(m)));
      return ordA - ordB;
    });

    const chosen = underBar[0];
    const sourceGroup = chosen.group;
    stepNum++;

    if (disableFolding) {
      groups = groups.filter((g) => g !== sourceGroup);
      setAsideGroups.push(sourceGroup.name);
      setAsideRowCount += chosen.rowCount;
      foldLog.push({
        step: stepNum,
        action: 'set_aside',
        reason: 'no_fold_sensitivity',
        sourceGroup: sourceGroup.name,
        sourceMembers: sourceGroup.members.slice(),
        sourceShare: chosen.challengeShare,
        sourceChallengeCount: chosen.challengeCount,
        denominatorChallenges,
        sourceRowCount: chosen.rowCount,
        targetOutcome: null,
        targetGroup: null,
        newTargetGroup: null,
      });
      continue;
    }

    // Determine group's fold target: fold target of its most frequent member (ties -> codebook order)
    let bestMemberIdx = sourceGroup.memberIndices[0];
    let bestCount = totalRowCounts[bestMemberIdx];
    for (let m = 1; m < sourceGroup.memberIndices.length; m++) {
      const idx = sourceGroup.memberIndices[m];
      const cnt = totalRowCounts[idx];
      if (
        cnt > bestCount ||
        (cnt === bestCount && orderMap.get(digitCandidates[idx]) < orderMap.get(digitCandidates[bestMemberIdx]))
      ) {
        bestMemberIdx = idx;
        bestCount = cnt;
      }
    }
    const leadMember = digitCandidates[bestMemberIdx];

    // Follow fold chain until hitting an active group (not sourceGroup) or null
    let currTarget = foldTargetMap.get(leadMember);
    const seenTargets = new Set([leadMember]);
    let targetGroup = null;
    let resolvedTargetOutcome = null;

    while (currTarget !== null && currTarget !== undefined && !seenTargets.has(currTarget)) {
      seenTargets.add(currTarget);
      const holdingGroup = groups.find((g) => g.members.includes(currTarget));
      if (holdingGroup) {
        if (holdingGroup === sourceGroup) {
          // Target is inside the same group -> set aside
          targetGroup = null;
          resolvedTargetOutcome = null;
          break;
        }
        targetGroup = holdingGroup;
        resolvedTargetOutcome = currTarget;
        break;
      }
      // Target was absent or already set aside -> follow chain to target's own target
      currTarget = foldTargetMap.get(currTarget);
    }

    if (targetGroup) {
      const oldTargetName = targetGroup.name;
      const mergedIndices = Array.from(new Set([...targetGroup.memberIndices, ...sourceGroup.memberIndices]));
      mergedIndices.sort((x, y) => orderMap.get(digitCandidates[x]) - orderMap.get(digitCandidates[y]));
      targetGroup.memberIndices = mergedIndices;
      targetGroup.members = mergedIndices.map((idx) => digitCandidates[idx]);
      targetGroup.name = makeGroupName(targetGroup.members);
      groups = groups.filter((g) => g !== sourceGroup);

      foldLog.push({
        step: stepNum,
        action: 'fold',
        reason: 'under_bar_folded',
        leadMember,
        sourceGroup: sourceGroup.name,
        sourceMembers: sourceGroup.members.slice(),
        sourceShare: chosen.challengeShare,
        sourceChallengeCount: chosen.challengeCount,
        denominatorChallenges,
        sourceRowCount: chosen.rowCount,
        targetOutcome: resolvedTargetOutcome,
        targetGroup: oldTargetName,
        newTargetGroup: targetGroup.name,
      });
    } else {
      groups = groups.filter((g) => g !== sourceGroup);
      setAsideGroups.push(sourceGroup.name);
      setAsideRowCount += chosen.rowCount;
      foldLog.push({
        step: stepNum,
        action: 'set_aside',
        reason: 'under_bar_no_target',
        leadMember,
        sourceGroup: sourceGroup.name,
        sourceMembers: sourceGroup.members.slice(),
        sourceShare: chosen.challengeShare,
        sourceChallengeCount: chosen.challengeCount,
        denominatorChallenges,
        sourceRowCount: chosen.rowCount,
        targetOutcome: null,
        targetGroup: null,
        newTargetGroup: null,
      });
    }
  }

  // Final shares
  const finalStats = computeGroupShares(groups);
  // Sort final digits deterministically: descending challengeShare, then name
  finalStats.groupStats.sort((a, b) => {
    if (b.challengeShare !== a.challengeShare) return b.challengeShare - a.challengeShare;
    return a.group.name.localeCompare(b.group.name);
  });

  // Codebook failure check for `other`
  const otherChallengeShare =
    totalNonEmptyChallenges > 0 ? totalOtherChallenges / totalNonEmptyChallenges : 0;
  const codebookFailureOther = otherChallengeShare >= CONSTANTS.REAL_DIGIT_BAR;

  return {
    radix: finalStats.groupStats.length,
    denominatorChallenges: finalStats.denominatorChallenges,
    totalCountedRows: finalStats.totalCountedRows,
    digits: finalStats.groupStats.map((gs) => ({
      name: gs.group.name,
      members: gs.group.members.slice(),
      memberIndices: gs.group.memberIndices.slice(),
      challengeCount: gs.challengeCount,
      challengeShare: gs.challengeShare,
      rowCount: gs.rowCount,
      rowShare: gs.rowShare,
    })),
    absentOutcomes,
    mergeLog,
    foldLog,
    setAsideGroups,
    setAsideRowCount,
    otherChallengeCount: totalOtherChallenges,
    totalNonEmptyChallenges,
    otherChallengeShare,
    codebookFailureOther,
  };
}

function quantile(sortedArr, p) {
  if (sortedArr.length === 0) return null;
  if (sortedArr.length === 1) return sortedArr[0];
  const idx = p * (sortedArr.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedArr[lo];
  return sortedArr[lo] + (idx - lo) * (sortedArr[hi] - sortedArr[lo]);
}

function classifyRadixMachine(radix, digits) {
  if (radix === 0) {
    return 'no digits survived';
  }
  if (radix === 1) {
    return 'a tally counter';
  }
  if (radix === 2) {
    const names = digits.map((d) => d.name).join(' and ');
    return `a binary machine (${names})`;
  }
  if (radix === 3) {
    return "the pun survives its first round, and only its first round: whether it's balanced is Phase 2b's question";
  }
  return 'a machine the pun never imagined';
}

function runBootstrapCIsAndStability(episodeSummaries, officialResult, codebook, options = {}) {
  const numResamples =
    options.bootstrapResamples !== undefined
      ? options.bootstrapResamples
      : CONSTANTS.BOOTSTRAP_RESAMPLES;
  const seed = options.bootstrapSeed !== undefined ? options.bootstrapSeed : CONSTANTS.BOOTSTRAP_SEED;
  const rng = createRng(seed);
  const E = episodeSummaries.length;
  const K = buildCodebookMaps(codebook).digitCandidates.length;

  const numDigits = officialResult.digits.length;
  const digitChallengeShares = Array.from({ length: numDigits }, () => new Float64Array(numResamples));
  const digitRowShares = Array.from({ length: numDigits }, () => new Float64Array(numResamples));

  // Map outcome index -> official digit index (for fixed-digit CIs)
  const outcomeToOfficialDigit = new Int32Array(K).fill(-1);
  for (let d = 0; d < numDigits; d++) {
    for (const idx of officialResult.digits[d].memberIndices) {
      outcomeToOfficialDigit[idx] = d;
    }
  }

  // Stability tallies
  const radixCounts = new Map();
  const mergePairCounts = new Map();
  const foldEventCounts = new Map();

  const weights = new Int32Array(E);
  const seenDigit = new Uint8Array(numDigits);
  const dChCounts = new Int32Array(numDigits);
  const dRowCounts = new Int32Array(numDigits);

  for (let r = 0; r < numResamples; r++) {
    weights.fill(0);
    for (let i = 0; i < E; i++) {
      const pick = Math.floor(rng() * E);
      weights[pick]++;
    }

    // 1. Official digit share CIs on this resample
    dChCounts.fill(0);
    dRowCounts.fill(0);
    let denomCh = 0;
    let totalRows = 0;

    for (let e = 0; e < E; e++) {
      const w = weights[e];
      if (w === 0) continue;
      const ep = episodeSummaries[e];
      for (const ch of ep.challenges) {
        let hasCounted = false;
        seenDigit.fill(0);
        for (const oIdx of ch.presentIndices) {
          const dIdx = outcomeToOfficialDigit[oIdx];
          if (dIdx !== -1) {
            hasCounted = true;
            seenDigit[dIdx] = 1;
            const rc = w * ch.counts[oIdx];
            dRowCounts[dIdx] += rc;
            totalRows += rc;
          }
        }
        if (hasCounted) {
          denomCh += w;
          for (let d = 0; d < numDigits; d++) {
            if (seenDigit[d]) dChCounts[d] += w;
          }
        }
      }
    }

    for (let d = 0; d < numDigits; d++) {
      digitChallengeShares[d][r] = denomCh > 0 ? dChCounts[d] / denomCh : 0;
      digitRowShares[d][r] = totalRows > 0 ? dRowCounts[d] / totalRows : 0;
    }

    // 2. Stability: rerun full Steps 2-4 on this resample
    if (!options.skipStability) {
      const res = runSteps2To4Core(episodeSummaries, weights, codebook, { disableFolding: false });
      radixCounts.set(res.radix, (radixCounts.get(res.radix) || 0) + 1);
      for (const m of res.mergeLog) {
        if (m.merged) {
          const key = `${m.pair[0]}__${m.pair[1]}`;
          mergePairCounts.set(key, (mergePairCounts.get(key) || 0) + 1);
        }
      }
      for (const f of res.foldLog) {
        const key = f.action === 'fold'
          ? `${f.sourceGroup} -> ${f.targetGroup}`
          : `${f.sourceGroup} -> [set_aside]`;
        foldEventCounts.set(key, (foldEventCounts.get(key) || 0) + 1);
      }
    }
  }

  const digitCIs = [];
  for (let d = 0; d < numDigits; d++) {
    const chArr = Array.from(digitChallengeShares[d]).sort((a, b) => a - b);
    const rwArr = Array.from(digitRowShares[d]).sort((a, b) => a - b);
    digitCIs.push({
      challengeShareCI: [quantile(chArr, CONSTANTS.CI_ALPHA / 2), quantile(chArr, 1 - CONSTANTS.CI_ALPHA / 2)],
      rowShareCI: [quantile(rwArr, CONSTANTS.CI_ALPHA / 2), quantile(rwArr, 1 - CONSTANTS.CI_ALPHA / 2)],
    });
  }

  const radixDistribution = {};
  for (const k of Array.from(radixCounts.keys()).sort((a, b) => a - b)) {
    radixDistribution[String(k)] = {
      count: radixCounts.get(k),
      proportion: numResamples > 0 ? radixCounts.get(k) / numResamples : 0,
    };
  }

  const mergeFrequencies = {};
  for (const k of Array.from(mergePairCounts.keys()).sort()) {
    mergeFrequencies[k.replace('__', ' + ')] = {
      count: mergePairCounts.get(k),
      proportion: numResamples > 0 ? mergePairCounts.get(k) / numResamples : 0,
    };
  }

  const foldFrequencies = {};
  for (const k of Array.from(foldEventCounts.keys()).sort()) {
    foldFrequencies[k] = {
      count: foldEventCounts.get(k),
      proportion: numResamples > 0 ? foldEventCounts.get(k) / numResamples : 0,
    };
  }

  return {
    digitCIs,
    stability: {
      resamples: numResamples,
      seed,
      radixDistribution,
      mergeFrequencies,
      foldFrequencies,
    },
  };
}

function computeOverallOutcomeAgreement(matchedPairsByEpisode, digits, codebook) {
  const { digitCandidates } = buildCodebookMaps(codebook);
  const validSet = new Set(digitCandidates);
  const outcomeToDigit = new Map();
  for (const d of digits) {
    for (const m of d.members) {
      outcomeToDigit.set(m, d.name);
    }
  }

  function calcOverall(pairs) {
    const N = pairs.length;
    if (N === 0) return { n: 0, exactAgreement: null, kappa: null };
    let agree = 0;
    const c1 = new Map();
    const c2 = new Map();
    const cats = new Set();
    for (const [a, b] of pairs) {
      if (a === b) agree++;
      c1.set(a, (c1.get(a) || 0) + 1);
      c2.set(b, (c2.get(b) || 0) + 1);
      cats.add(a);
      cats.add(b);
    }
    const po = agree / N;
    let pe = 0;
    for (const cat of cats) {
      pe += ((c1.get(cat) || 0) / N) * ((c2.get(cat) || 0) / N);
    }
    const kappa = Math.abs(1 - pe) > 1e-12 ? (po - pe) / (1 - pe) : null;
    return { n: N, exactAgreement: po, kappa };
  }

  const beforePairs = [];
  const afterPairs = [];
  for (const epPairs of matchedPairsByEpisode.values()) {
    for (const [o1, o2] of epPairs) {
      if (validSet.has(o1) && validSet.has(o2)) {
        beforePairs.push([o1, o2]);
        if (outcomeToDigit.has(o1) && outcomeToDigit.has(o2)) {
          afterPairs.push([outcomeToDigit.get(o1), outcomeToDigit.get(o2)]);
        }
      }
    }
  }

  return {
    beforeMerge: calcOverall(beforePairs),
    afterMergeAndFold: calcOverall(afterPairs),
  };
}

function runSteps2To4(firstBlinded, recolBlinded, codebook, options = {}) {
  const matchInfo = matchCollectionsByRowKey(firstBlinded, recolBlinded);
  const { summaries } = buildEpisodeSummaries(firstBlinded, matchInfo.matchedPairsByEpisode, codebook);
  const unitWeights = new Int32Array(summaries.length).fill(1);

  const official = runSteps2To4Core(summaries, unitWeights, codebook, { disableFolding: false });
  const noFold = runSteps2To4Core(summaries, unitWeights, codebook, { disableFolding: true });
  const boot = runBootstrapCIsAndStability(summaries, official, codebook, options);
  const overallAgreement = computeOverallOutcomeAgreement(
    matchInfo.matchedPairsByEpisode,
    official.digits,
    codebook
  );

  const digitsWithCIs = official.digits.map((d, i) => ({
    name: d.name,
    members: d.members,
    challengeCount: d.challengeCount,
    challengeShare: d.challengeShare,
    challengeShareCI: boot.digitCIs[i].challengeShareCI,
    rowCount: d.rowCount,
    rowShare: d.rowShare,
    rowShareCI: boot.digitCIs[i].rowShareCI,
  }));

  const radixDiffFromFolding = official.radix - noFold.radix;
  const noFoldNote =
    radixDiffFromFolding === 0
      ? 'Official and no-fold radixes are identical.'
      : `Official radix (${official.radix}) differs from no-fold radix (${noFold.radix}) by ${radixDiffFromFolding}; ${Math.abs(radixDiffFromFolding)} digit(s) difference attributable to folding.`;

  return {
    step1: {
      firstCollection: firstBlinded.counts,
      recollection: recolBlinded.counts,
      otherRows: firstBlinded.otherRows,
      otherChallengeCount: official.otherChallengeCount,
      totalNonEmptyChallenges: official.totalNonEmptyChallenges,
      otherChallengeShare: official.otherChallengeShare,
      codebookFailureOther: official.codebookFailureOther,
    },
    step2: {
      matching: matchInfo.summary,
      overallAgreement,
      mergeLog: official.mergeLog,
    },
    step3: {
      bar: CONSTANTS.REAL_DIGIT_BAR,
      absentOutcomes: official.absentOutcomes,
      foldLog: official.foldLog,
      setAsideGroups: official.setAsideGroups,
      setAsideRowCount: official.setAsideRowCount,
      denominatorChallenges: official.denominatorChallenges,
      totalCountedRows: official.totalCountedRows,
    },
    step4: {
      radix: official.radix,
      machine: classifyRadixMachine(official.radix, digitsWithCIs),
      digits: digitsWithCIs,
      stability: boot.stability,
      noFoldSensitivity: {
        radix: noFold.radix,
        digits: noFold.digits.map((d) => ({
          name: d.name,
          members: d.members,
          challengeShare: d.challengeShare,
          rowShare: d.rowShare,
        })),
        setAsideGroups: noFold.setAsideGroups,
        setAsideRowCount: noFold.setAsideRowCount,
        radixDifference: radixDiffFromFolding,
        note: noFoldNote,
      },
    },
  };
}

function fmtPct(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'N/A';
  return (v * 100).toFixed(2) + '%';
}

function fmtNum(v, decimals = 4) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'N/A';
  return Number(v).toFixed(decimals);
}

function renderMarkdownReport(report) {
  const lines = [];
  lines.push('# Phase 2a Radix Report');
  lines.push('');
  lines.push('Generated programmatically from `radix-report.json`. All figures are pooled across anonymized row keys.');
  lines.push('');

  lines.push('## Summary');
  lines.push('');
  lines.push(`- **Radix:** ${report.step4.radix}`);
  lines.push(`- **Machine:** ${report.step4.machine}`);
  lines.push(`- **Denominator challenges (first collection):** ${report.step3.denominatorChallenges}`);
  lines.push(`- **Counted rows (first collection):** ${report.step3.totalCountedRows}`);
  lines.push(`- **Codebook failure (\`other\` >= ${fmtPct(report.constants.REAL_DIGIT_BAR)}):** ${report.step1.codebookFailureOther ? 'YES' : 'NO'} (${report.step1.otherChallengeCount}/${report.step1.totalNonEmptyChallenges} challenges, ${fmtPct(report.step1.otherChallengeShare)})`);
  lines.push('');

  lines.push('## Surviving Digits');
  lines.push('');
  lines.push('| Digit | Members | Challenges | Challenge Share | 95% CI (Challenges) | Rows | Row Share | 95% CI (Rows) |');
  lines.push('|---|---|---:|---:|---|---:|---:|---|');
  for (const d of report.step4.digits) {
    const chCI = `[${fmtPct(d.challengeShareCI[0])}, ${fmtPct(d.challengeShareCI[1])}]`;
    const rwCI = `[${fmtPct(d.rowShareCI[0])}, ${fmtPct(d.rowShareCI[1])}]`;
    lines.push(
      `| \`${d.name}\` | ${d.members.map((m) => `\`${m}\``).join(', ')} | ${d.challengeCount} | ${fmtPct(d.challengeShare)} | ${chCI} | ${d.rowCount} | ${fmtPct(d.rowShare)} | ${rwCI} |`
    );
  }
  lines.push('');

  lines.push('## Step 1: Row Counts and Derivation');
  lines.push('');
  lines.push('| Metric | First Collection | Re-collection |');
  lines.push('|---|---:|---:|');
  lines.push(`| Episodes | ${report.step1.firstCollection.episodeCount} | ${report.step1.recollection.episodeCount} |`);
  lines.push(`| Challenges | ${report.step1.firstCollection.challengeCount} | ${report.step1.recollection.challengeCount} |`);
  lines.push(`| Raw rows | ${report.step1.firstCollection.totalRawRows} | ${report.step1.recollection.totalRawRows} |`);
  lines.push(`| Missing (\`not_stated\`) rows | ${report.step1.firstCollection.missingRows} | ${report.step1.recollection.missingRows} |`);
  lines.push(`| Set-aside (\`other\`) rows | ${report.step1.firstCollection.otherRowsCount} | ${report.step1.recollection.otherRowsCount} |`);
  lines.push(`| Stated \`safe\` rows | ${report.step1.firstCollection.statedSafeRows} | ${report.step1.recollection.statedSafeRows} |`);
  lines.push(`| Derived \`safe\` rows | ${report.step1.firstCollection.derivedSafeRows} | ${report.step1.recollection.derivedSafeRows} |`);
  lines.push(`| Set-aside rows in Step 3 | ${report.step3.setAsideRowCount} | — |`);
  lines.push('');

  lines.push('## Step 2: Matching and Merge Log');
  lines.push('');
  const m = report.step2.matching;
  lines.push(`- **Matched episodes:** ${m.matchedEpisodeCount}`);
  lines.push(`- **Unmatched episodes (challenge-count mismatch):** ${m.unmatchedEpisodeCount}`);
  lines.push(`- **Matched rows:** ${m.matchedRowCount}`);
  lines.push(`- **Unmatched rows in matched episodes (key mismatch):** ${m.unmatchedRowsKeyMismatchTotal} (first: ${m.unmatchedRowsFirstInMatchedEps}, re-collection: ${m.unmatchedRowsRecolInMatchedEps})`);
  lines.push(`- **Overall outcome agreement (before merge):** exact=${fmtPct(report.step2.overallAgreement.beforeMerge.exactAgreement)}, kappa=${fmtNum(report.step2.overallAgreement.beforeMerge.kappa)} (n=${report.step2.overallAgreement.beforeMerge.n})`);
  lines.push(`- **Overall outcome agreement (after merge/fold):** exact=${fmtPct(report.step2.overallAgreement.afterMergeAndFold.exactAgreement)}, kappa=${fmtNum(report.step2.overallAgreement.afterMergeAndFold.kappa)} (n=${report.step2.overallAgreement.afterMergeAndFold.n})`);
  lines.push('');

  lines.push('| Pair | n_ii | n_jj | n_ij | n_ji | N | SA_i | SA_j | Kappa | Testable | Merged | Reason |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|');
  for (const row of report.step2.mergeLog) {
    lines.push(
      `| \`${row.pair[0]}\` / \`${row.pair[1]}\` | ${row.n_ii} | ${row.n_jj} | ${row.n_ij} | ${row.n_ji} | ${row.totalMatchedPairRows} | ${fmtNum(row.saI)} | ${fmtNum(row.saJ)} | ${fmtNum(row.kappa)} | ${row.testable ? 'yes' : 'no'} | ${row.merged ? 'yes' : 'no'} | ${row.reason} |`
    );
  }
  lines.push('');

  lines.push('## Step 3: Fold Log and Absent Outcomes');
  lines.push('');
  lines.push(`- **Absent outcomes (zero rows in first collection):** ${report.step3.absentOutcomes.length > 0 ? report.step3.absentOutcomes.map((o) => `\`${o}\``).join(', ') : 'none'}`);
  lines.push('');
  if (report.step3.foldLog.length === 0) {
    lines.push('No folds or set-asides occurred in Step 3.');
  } else {
    lines.push('| Step | Action | Source Group | Share | Challenges | Target | Resulting Group | Reason |');
    lines.push('|---:|---|---|---:|---:|---|---|---|');
    for (const f of report.step3.foldLog) {
      lines.push(
        `| ${f.step} | ${f.action} | \`${f.sourceGroup}\` | ${fmtPct(f.sourceShare)} | ${f.sourceChallengeCount}/${f.denominatorChallenges} | ${f.targetGroup ? `\`${f.targetGroup}\`` : 'none'} | ${f.newTargetGroup ? `\`${f.newTargetGroup}\`` : 'set_aside'} | ${f.reason} |`
      );
    }
  }
  lines.push('');

  lines.push('## Stability Run (Episode-Cluster Bootstrap)');
  lines.push('');
  const st = report.step4.stability;
  lines.push(`- **Resamples:** ${st.resamples} (seed ${st.seed})`);
  lines.push('');
  lines.push('| Radix | Count | Proportion |');
  lines.push('|---:|---:|---:|');
  for (const [rad, info] of Object.entries(st.radixDistribution)) {
    lines.push(`| ${rad} | ${info.count} | ${fmtPct(info.proportion)} |`);
  }
  lines.push('');

  lines.push('## No-Fold Sensitivity Run');
  lines.push('');
  const nf = report.step4.noFoldSensitivity;
  lines.push(`- **No-fold radix:** ${nf.radix}`);
  lines.push(`- **Set-aside groups:** ${nf.setAsideGroups.length > 0 ? nf.setAsideGroups.map((g) => `\`${g}\``).join(', ') : 'none'}`);
  lines.push(`- **Comparison:** ${nf.note}`);
  lines.push('');

  lines.push('## Provenance');
  lines.push('');
  lines.push(`- **Code SHA-256:** \`${report.provenance.codeSha256}\``);
  for (const h of report.provenance.firstCollectionHashes) {
    lines.push(`- **First collection input (\`${h.file}\`) SHA-256:** \`${h.sha256}\``);
  }
  for (const h of report.provenance.recollectionHashes) {
    lines.push(`- **Re-collection input (\`${h.file}\`) SHA-256:** \`${h.sha256}\``);
  }
  lines.push('');

  return lines.join('\n');
}

// === END STEP 2-4 BLIND ZONE ===

// ============================================================================
// Top-Level Pipeline Runner
// ============================================================================

function runRadixPipeline(firstCollectionInput, recollectionInput, options = {}) {
  const codebook = options.codebook || CODEBOOK;
  const firstCollections = Array.isArray(firstCollectionInput)
    ? firstCollectionInput
    : [firstCollectionInput];
  const recolCollections = Array.isArray(recollectionInput)
    ? recollectionInput
    : [recollectionInput];

  const mergedFirst = mergeCollections(firstCollections);
  const mergedRecol = mergeCollections(recolCollections);

  const firstBlinded = step1IngestCollection(mergedFirst.episodes, codebook, options);
  const recolBlinded = step1IngestCollection(mergedRecol.episodes, codebook, options);

  const core = runSteps2To4(firstBlinded, recolBlinded, codebook, options);

  const codeSource = fs.readFileSync(__filename, 'utf8');
  const codeSha256 = sha256(codeSource);

  const firstHashes =
    options.firstCollectionHashes ||
    firstCollections.map((c, idx) => ({
      file: `first_${idx}.json`,
      sha256: sha256(canonicalStringify(c)),
    }));
  const recolHashes =
    options.recollectionHashes ||
    recolCollections.map((c, idx) => ({
      file: `recol_${idx}.json`,
      sha256: sha256(canonicalStringify(c)),
    }));

  const report = {
    schemaVersion: 'phase2a-radix-v1',
    provenance: {
      codeSha256,
      firstCollectionHashes: firstHashes,
      recollectionHashes: recolHashes,
      duplicateIdenticalFirstEpisodes: mergedFirst.duplicateIdenticalCount,
      duplicateIdenticalRecolEpisodes: mergedRecol.duplicateIdenticalCount,
    },
    constants: CONSTANTS,
    codebook,
    ...core,
  };

  const markdown = renderMarkdownReport(report);
  const jsonlRecord = {
    schemaVersion: report.schemaVersion,
    code_sha256: codeSha256,
    first_collection_sha256s: firstHashes,
    recollection_sha256s: recolHashes,
    radix: report.step4.radix,
    no_fold_radix: report.step4.noFoldSensitivity.radix,
    digits: report.step4.digits.map((d) => ({
      name: d.name,
      members: d.members,
      challengeShare: d.challengeShare,
      challengeShareCI: d.challengeShareCI,
      rowShare: d.rowShare,
      rowShareCI: d.rowShareCI,
    })),
    denominator_challenges: report.step3.denominatorChallenges,
    total_counted_rows: report.step3.totalCountedRows,
    codebook_failure_other: report.step1.codebookFailureOther,
  };

  return {
    report,
    reportJson: JSON.stringify(report, null, 2) + '\n',
    reportMarkdown: markdown,
    resultsJsonl: JSON.stringify(jsonlRecord) + '\n',
  };
}

// ============================================================================
// Five Preregistered Controls (functions that take any input)
// ============================================================================

/**
 * Control 1: The bizarre episode.
 * Adds a fictional extra Joker with outcome `planted_rare` (no fold target)
 * to every challenge of one randomly chosen episode (seed 20261129) in each
 * collection that has that episode.
 */
function runControlBizarreEpisode(firstCollectionInput, recollectionInput, options = {}) {
  const base = runRadixPipeline(firstCollectionInput, recollectionInput, {
    ...options,
    skipStability: true,
    bootstrapResamples: options.bootstrapResamples !== undefined ? options.bootstrapResamples : 20,
  });

  const firstList = (Array.isArray(firstCollectionInput) ? firstCollectionInput : [firstCollectionInput]).map(deepClone);
  const recolList = (Array.isArray(recollectionInput) ? recollectionInput : [recollectionInput]).map(deepClone);

  const mergedFirst = mergeCollections(firstList);
  const episodes = mergedFirst.episodes;
  if (episodes.length === 0) {
    return { control: 'bizarre_episode', passed: false, reason: 'No episodes in first collection.' };
  }

  const rng = createRng(CONSTANTS.BOOTSTRAP_SEED);
  const chosenEp = episodes[Math.floor(rng() * episodes.length)];
  const chosenKey = getEpisodeKey(chosenEp);
  const fictionalName = 'PlantedBizarreParticipant';

  const injectInto = (colList) => {
    for (const col of colList) {
      for (const ep of col.episodes) {
        if (getEpisodeKey(ep) === chosenKey) {
          if (Array.isArray(ep.jokers) && !ep.jokers.includes(fictionalName)) {
            ep.jokers.push(fictionalName);
          }
          for (const ch of ep.challenges || []) {
            ch.results[fictionalName] = {
              result: 'planted_rare',
              points: null,
              source: 1,
              note: 'control 1 planted rare outcome',
            };
          }
        }
      }
    }
  };

  injectInto(firstList);
  injectInto(recolList);

  const extendedCodebook = [
    ...CODEBOOK,
    Object.freeze({ order: 11, name: 'planted_rare', foldTarget: null, isRoot: true, neverDigit: false }),
  ];

  const modified = runRadixPipeline(firstList, recolList, {
    ...options,
    codebook: extendedCodebook,
    skipStability: true,
    bootstrapResamples: options.bootstrapResamples !== undefined ? options.bootstrapResamples : 20,
  });

  const chosenChallengeShare =
    base.report.step3.denominatorChallenges > 0
      ? chosenEp.challenges.length / base.report.step3.denominatorChallenges
      : 1;
  const singleEpisodeCanClearBar = chosenChallengeShare >= CONSTANTS.REAL_DIGIT_BAR;

  const passed = singleEpisodeCanClearBar
    ? true // Preregistration: report that the bar can't stop a single episode at this size
    : modified.report.step4.radix === base.report.step4.radix;

  return {
    control: 'bizarre_episode',
    passed,
    chosenEpisodeKey: chosenKey,
    chosenEpisodeChallenges: chosenEp.challenges.length,
    denominatorChallenges: base.report.step3.denominatorChallenges,
    chosenEpisodeShare: chosenChallengeShare,
    singleEpisodeCanClearBar,
    baselineRadix: base.report.step4.radix,
    modifiedRadix: modified.report.step4.radix,
    note: singleEpisodeCanClearBar
      ? 'The bar (1%) cannot stop a single episode at this dataset size.'
      : passed
        ? 'Planted bizarre episode was set aside; radix unchanged.'
        : 'FAILED: radix changed after planting bizarre episode.',
  };
}

function findLargestUnmergedDigit(baseReport) {
  const singles = baseReport.step4.digits.filter((d) => d.members.length === 1);
  if (singles.length === 0) return null;
  singles.sort((a, b) => {
    if (b.rowCount !== a.rowCount) return b.rowCount - a.rowCount;
    return a.name.localeCompare(b.name);
  });
  return singles[0].members[0];
}

/**
 * Control 2: Planted blur.
 * Takes X, the largest single unmerged digit in the baseline run, and splits X's rows
 * randomly and independently into planted_a and planted_b in each collection.
 */
function runControlPlantedBlur(firstCollectionInput, recollectionInput, options = {}) {
  const base = runRadixPipeline(firstCollectionInput, recollectionInput, {
    ...options,
    skipStability: true,
    bootstrapResamples: options.bootstrapResamples !== undefined ? options.bootstrapResamples : 20,
  });

  const targetX = findLargestUnmergedDigit(base.report);
  if (!targetX) {
    return { control: 'planted_blur', passed: false, reason: 'No single unmerged digit X found in baseline.' };
  }

  const firstList = (Array.isArray(firstCollectionInput) ? firstCollectionInput : [firstCollectionInput]).map(deepClone);
  const recolList = (Array.isArray(recollectionInput) ? recollectionInput : [recollectionInput]).map(deepClone);

  const splitRandom = (colList, seed) => {
    const rng = createRng(seed);
    const derivedSafeFormats = new Set(CONSTANTS.DERIVED_SAFE_FORMATS);
    for (const col of colList) {
      for (const ep of col.episodes) {
        for (const ch of ep.challenges || []) {
          const names = Object.keys(ch.results || {}).sort();
          const canDeriveSafe =
            derivedSafeFormats.has(ch.format) &&
            names.some((n) => ch.results[n] && ch.results[n].result === 'lost');
          for (const n of names) {
            const r = ch.results[n];
            const effective = r.result === 'not_stated' && canDeriveSafe ? 'safe' : r.result;
            if (effective === targetX) {
              r.result = rng() < 0.5 ? 'planted_a' : 'planted_b';
            }
          }
        }
      }
    }
  };

  splitRandom(firstList, CONSTANTS.BOOTSTRAP_SEED);
  splitRandom(recolList, CONSTANTS.BOOTSTRAP_SEED + 1);

  const origEntry = CODEBOOK.find((c) => c.name === targetX);
  const extendedCodebook = [
    ...CODEBOOK,
    Object.freeze({
      order: 11,
      name: 'planted_a',
      foldTarget: origEntry ? origEntry.foldTarget : null,
      isRoot: origEntry ? origEntry.isRoot : true,
      neverDigit: false,
    }),
    Object.freeze({
      order: 12,
      name: 'planted_b',
      foldTarget: origEntry ? origEntry.foldTarget : null,
      isRoot: origEntry ? origEntry.isRoot : true,
      neverDigit: false,
    }),
  ];

  const modified = runRadixPipeline(firstList, recolList, {
    ...options,
    codebook: extendedCodebook,
    loserOutcomes: targetX === 'lost' ? ['lost', 'planted_a', 'planted_b'] : ['lost'],
    skipStability: true,
    bootstrapResamples: options.bootstrapResamples !== undefined ? options.bootstrapResamples : 20,
  });

  const pairEntry = modified.report.step2.mergeLog.find(
    (m) =>
      (m.pair[0] === 'planted_a' && m.pair[1] === 'planted_b') ||
      (m.pair[0] === 'planted_b' && m.pair[1] === 'planted_a')
  );

  const mergedBack = Boolean(pairEntry && pairEntry.merged);
  const radixUnchanged = modified.report.step4.radix === base.report.step4.radix;

  return {
    control: 'planted_blur',
    passed: mergedBack && radixUnchanged,
    targetX,
    pairStats: pairEntry || null,
    mergedBack,
    baselineRadix: base.report.step4.radix,
    modifiedRadix: modified.report.step4.radix,
  };
}

/**
 * Control 3: Planted sharp split.
 * Splits X's rows into planted_a and planted_b by the same deterministic hash of
 * the row key in both collections. SA must be 1, they must not merge, radix + 1.
 */
function runControlPlantedSharpSplit(firstCollectionInput, recollectionInput, options = {}) {
  const base = runRadixPipeline(firstCollectionInput, recollectionInput, {
    ...options,
    skipStability: true,
    bootstrapResamples: options.bootstrapResamples !== undefined ? options.bootstrapResamples : 20,
  });

  const targetX = findLargestUnmergedDigit(base.report);
  if (!targetX) {
    return { control: 'planted_sharp_split', passed: false, reason: 'No single unmerged digit X found in baseline.' };
  }

  const firstList = (Array.isArray(firstCollectionInput) ? firstCollectionInput : [firstCollectionInput]).map(deepClone);
  const recolList = (Array.isArray(recollectionInput) ? recollectionInput : [recollectionInput]).map(deepClone);

  const splitByRowKeyHash = (colList) => {
    const derivedSafeFormats = new Set(CONSTANTS.DERIVED_SAFE_FORMATS);
    for (const col of colList) {
      for (const ep of col.episodes) {
        const epKey = getEpisodeKey(ep);
        for (const ch of ep.challenges || []) {
          const names = Object.keys(ch.results || {}).sort();
          const canDeriveSafe =
            derivedSafeFormats.has(ch.format) &&
            names.some((n) => ch.results[n] && ch.results[n].result === 'lost');
          for (const n of names) {
            const r = ch.results[n];
            const effective = r.result === 'not_stated' && canDeriveSafe ? 'safe' : r.result;
            if (effective === targetX) {
              const rk = computeRowKey(epKey, ch.index, n);
              const parity = parseInt(rk.slice(0, 2), 16) % 2;
              r.result = parity === 0 ? 'planted_a' : 'planted_b';
            }
          }
        }
      }
    }
  };

  splitByRowKeyHash(firstList);
  splitByRowKeyHash(recolList);

  const origEntry = CODEBOOK.find((c) => c.name === targetX);
  const extendedCodebook = [
    ...CODEBOOK,
    Object.freeze({
      order: 11,
      name: 'planted_a',
      foldTarget: origEntry ? origEntry.foldTarget : null,
      isRoot: origEntry ? origEntry.isRoot : true,
      neverDigit: false,
    }),
    Object.freeze({
      order: 12,
      name: 'planted_b',
      foldTarget: origEntry ? origEntry.foldTarget : null,
      isRoot: origEntry ? origEntry.isRoot : true,
      neverDigit: false,
    }),
  ];

  const modified = runRadixPipeline(firstList, recolList, {
    ...options,
    codebook: extendedCodebook,
    loserOutcomes: targetX === 'lost' ? ['lost', 'planted_a', 'planted_b'] : ['lost'],
    skipStability: true,
    bootstrapResamples: options.bootstrapResamples !== undefined ? options.bootstrapResamples : 20,
  });

  const pairEntry = modified.report.step2.mergeLog.find(
    (m) =>
      (m.pair[0] === 'planted_a' && m.pair[1] === 'planted_b') ||
      (m.pair[0] === 'planted_b' && m.pair[1] === 'planted_a')
  );

  const stayedApart = Boolean(pairEntry && !pairEntry.merged && pairEntry.saI === 1 && pairEntry.saJ === 1);
  const radixIncreasedByOne = modified.report.step4.radix === base.report.step4.radix + 1;

  return {
    control: 'planted_sharp_split',
    passed: stayedApart && radixIncreasedByOne,
    targetX,
    pairStats: pairEntry || null,
    stayedApart,
    baselineRadix: base.report.step4.radix,
    modifiedRadix: modified.report.step4.radix,
  };
}

/**
 * Control 4: Determinism.
 * Two runs on the same inputs produce byte-identical JSON, Markdown, and JSONL outputs.
 */
function runControlDeterminism(firstCollectionInput, recollectionInput, options = {}) {
  const run1 = runRadixPipeline(firstCollectionInput, recollectionInput, options);
  const run2 = runRadixPipeline(firstCollectionInput, recollectionInput, options);

  const jsonIdentical = Buffer.compare(Buffer.from(run1.reportJson, 'utf8'), Buffer.from(run2.reportJson, 'utf8')) === 0;
  const mdIdentical = Buffer.compare(Buffer.from(run1.reportMarkdown, 'utf8'), Buffer.from(run2.reportMarkdown, 'utf8')) === 0;
  const jsonlIdentical = Buffer.compare(Buffer.from(run1.resultsJsonl, 'utf8'), Buffer.from(run2.resultsJsonl, 'utf8')) === 0;

  return {
    control: 'determinism',
    passed: jsonIdentical && mdIdentical && jsonlIdentical,
    jsonIdentical,
    mdIdentical,
    jsonlIdentical,
    reportJsonSha256: sha256(run1.reportJson),
    reportMarkdownSha256: sha256(run1.reportMarkdown),
    resultsJsonlSha256: sha256(run1.resultsJsonl),
  };
}

/**
 * Control 5: Blindness static scan.
 * Scans the post-Step-1 blind zone of radix.js (Steps 2-4 and report rendering)
 * for any read of Joker, guest, or seat fields or hardcoded Joker names.
 * Also verifies that a deliberately broken build is caught.
 */
function scanBlindZoneSource(sourceText) {
  const beginMarker = '// === BEGIN STEP 2-4 BLIND ZONE ===';
  const endMarker = '// === END STEP 2-4 BLIND ZONE ===';
  const startIdx = sourceText.indexOf(beginMarker);
  const endIdx = sourceText.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return {
      validZone: false,
      violations: [{ line: 0, pattern: 'missing_blind_zone_markers', snippet: 'Blind zone markers not found.' }],
    };
  }

  const zone = sourceText.slice(startIdx + beginMarker.length, endIdx);
  const startLineOffset = sourceText.slice(0, startIdx + beginMarker.length).split('\n').length;

  const forbiddenPatterns = [
    { name: 'property_access_joker_or_seat', regex: /\.\s*(joker|jokers|seat|seats|guest|guests|absent|punished|loss_tally_as_stated)\b/i },
    { name: 'bracket_access_joker_or_seat', regex: /\[\s*['"`](joker|jokers|seat|seats|guest|guests|absent|punished|loss_tally_as_stated)['"`]\s*\]/i },
    { name: 'destructure_joker_or_seat', regex: /\{[^}]*\b(joker|jokers|seat|seats|guest|guests|absent|punished|loss_tally_as_stated)\b[^}]*\}\s*=/i },
    { name: 'identifier_joker_or_seat', regex: /\b(joker|jokers|seat|seats|guest|guests)\b/i },
    { name: 'hardcoded_joker_surname', regex: /\b(Gatto|Murray|Quinn|Vulcano|Murr)\b/ },
  ];

  const violations = [];
  const lines = zone.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    // Strip single-line comments so the zone header comment itself isn't flagged
    const codeOnly = rawLine.replace(/\/\/.*$/, '');
    if (!codeOnly.trim()) continue;
    for (const pat of forbiddenPatterns) {
      if (pat.regex.test(codeOnly)) {
        violations.push({
          line: startLineOffset + i,
          pattern: pat.name,
          snippet: codeOnly.trim(),
        });
      }
    }
  }

  return {
    validZone: true,
    violations,
  };
}

function runControlBlindness(sourcePath = __filename) {
  const sourceText = fs.readFileSync(sourcePath, 'utf8');
  const cleanScan = scanBlindZoneSource(sourceText);

  // Construct a deliberately broken build that reads a Joker field inside the blind zone
  const beginMarker = '// === BEGIN STEP 2-4 BLIND ZONE ===';
  const brokenSource = sourceText.replace(
    beginMarker,
    `${beginMarker}\nfunction __deliberateBlindnessLeak(row) { return row.joker; }`
  );
  const brokenScan = scanBlindZoneSource(brokenSource);

  const cleanPassed = cleanScan.validZone && cleanScan.violations.length === 0;
  const brokenCaught = brokenScan.validZone && brokenScan.violations.length > 0;

  return {
    control: 'blindness',
    passed: cleanPassed && brokenCaught,
    cleanPassed,
    cleanViolations: cleanScan.violations,
    brokenCaught,
    brokenViolationsCount: brokenScan.violations.length,
  };
}

// ============================================================================
// CLI Entrypoint
// ============================================================================

function parseCliArgs(argv) {
  const args = { first: [], recol: [], outDir: '.' };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--first' && i + 1 < argv.length) {
      args.first.push(argv[++i]);
    } else if (a === '--recol' && i + 1 < argv.length) {
      args.recol.push(argv[++i]);
    } else if (a === '--out' && i + 1 < argv.length) {
      args.outDir = argv[++i];
    } else if (a === '--help' || a === '-h') {
      args.help = true;
    }
  }
  return args;
}

function main() {
  const args = parseCliArgs(process.argv);
  if (args.help || args.first.length === 0 || args.recol.length === 0) {
    console.log('Usage: node radix.js --first <results1.json> [--first <results2.json> ...] --recol <recol.json> [--out <dir>]');
    process.exit(args.help ? 0 : 1);
  }

  const loadedFirst = loadCollectionFiles(args.first);
  const loadedRecol = loadCollectionFiles(args.recol);

  const output = runRadixPipeline(
    { episodes: loadedFirst.episodes },
    { episodes: loadedRecol.episodes },
    {
      firstCollectionHashes: loadedFirst.inputHashes,
      recollectionHashes: loadedRecol.inputHashes,
    }
  );

  fs.mkdirSync(args.outDir, { recursive: true });
  fs.writeFileSync(path.join(args.outDir, 'radix-report.json'), output.reportJson, 'utf8');
  fs.writeFileSync(path.join(args.outDir, 'radix-report.md'), output.reportMarkdown, 'utf8');
  fs.writeFileSync(path.join(args.outDir, 'results.jsonl'), output.resultsJsonl, 'utf8');

  console.log(`Wrote radix-report.json, radix-report.md, and results.jsonl to ${args.outDir}`);
  console.log(`Radix: ${output.report.step4.radix} (${output.report.step4.machine})`);
}

if (require.main === module) {
  main();
}

module.exports = {
  CONSTANTS,
  CODEBOOK,
  createRng,
  sha256,
  canonicalStringify,
  getEpisodeKey,
  computeRowKey,
  mergeCollections,
  loadCollectionFiles,
  step1IngestCollection,
  computeSpecificAgreementAndKappa,
  runRadixPipeline,
  renderMarkdownReport,
  runControlBizarreEpisode,
  runControlPlantedBlur,
  runControlPlantedSharpSplit,
  runControlDeterminism,
  scanBlindZoneSource,
  runControlBlindness,
};
