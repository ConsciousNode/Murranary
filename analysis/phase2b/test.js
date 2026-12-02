#!/usr/bin/env node
'use strict';

/**
 * Phase 2b — Comprehensive Verification Suite (test.js)
 *
 * Synthetic data only. Exercises all 13 binding test categories:
 *  1. Lift oracle against radix.js step1IngestCollection
 *  2. T1 power and size (20 seeds)
 *  3. T2 argmax, random, and hand-built 3-episode case
 *  4. T3 carry power, size (20 seeds), and empty-group undefined
 *  5. T4 drift power and size (20 seeds)
 *  6. TVD and Holm hand-computed checks
 *  7. Tapes hex, sha256, and balanced tape final row
 *  8. Half blindness (explore byte-identical, confirm T1-T3 identical, broken build caught)
 *  9. Halves validation & duplicate episode checks
 * 10. Seat eligibility (5 hand-built cases)
 * 11. Blind recompute exact agreement & mechanical independence check
 * 12. Determinism across all 3 CLI modes
 * 13. Codebook outcome match & failed/other stop-on-error
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const pipeline = require('./pipeline');
const recompute = require('./recompute');
const synth = require('./synth');

function resolveAttachedFile(filename, envVar) {
  const candidates = [];
  if (envVar && process.env[envVar]) candidates.push(process.env[envVar]);
  candidates.push(
    path.resolve(__dirname, filename),
    path.resolve(__dirname, '..', 'phase2a', filename),
    path.resolve(__dirname, '..', '..', filename),
    path.resolve(__dirname, '../../../../user_uploaded_files/ttl=63d/user_uploaded', filename),
    path.resolve(process.cwd(), 'user_uploaded_files/ttl=63d/user_uploaded', filename)
  );
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(`Could not locate attached file "${filename}". Checked: ${candidates.join(', ')}`);
}

const RADIX_PATH = resolveAttachedFile('radix.js', 'RADIX_PATH');
const CODEBOOK_PATH = resolveAttachedFile('CODEBOOK.md', 'CODEBOOK_PATH');
const radix = require(RADIX_PATH);

const resultsSummary = [];

function runTest(id, name, fn) {
  const t0 = Date.now();
  try {
    const detail = fn();
    const ms = Date.now() - t0;
    resultsSummary.push({ id, name, passed: true, ms, detail: detail || '' });
    console.log(`[PASS] ${id}. ${name} (${ms}ms)${detail ? ' — ' + detail : ''}`);
  } catch (err) {
    const ms = Date.now() - t0;
    resultsSummary.push({ id, name, passed: false, ms, error: err.message });
    console.error(`[FAIL] ${id}. ${name} (${ms}ms): ${err.message}`);
    throw err;
  }
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeInputsToDir(dir, gen) {
  const colPath = path.join(dir, 'results.json');
  const halvesPath = path.join(dir, 'halves.json');
  const seatsPath = path.join(dir, 'seats.json');
  const flaggedPath = path.join(dir, 'flagged.json');
  fs.writeFileSync(colPath, JSON.stringify(gen.collection, null, 2) + '\n', 'utf8');
  fs.writeFileSync(halvesPath, JSON.stringify(gen.halves, null, 2) + '\n', 'utf8');
  fs.writeFileSync(seatsPath, JSON.stringify(gen.seats, null, 2) + '\n', 'utf8');
  fs.writeFileSync(flaggedPath, JSON.stringify(gen.flagged, null, 2) + '\n', 'utf8');
  return { colPath, halvesPath, seatsPath, flaggedPath };
}

function scrambleEpisodes(episodes, targetKeySet, seed) {
  const rng = pipeline.createRng(seed);
  const pool = ['refused', 'passed', 'safe', 'won', 'sat_out', 'lost', 'not_stated'];
  const cloned = JSON.parse(JSON.stringify(episodes));
  for (const ep of cloned) {
    const key = pipeline.getEpisodeKey(ep);
    if (!targetKeySet.has(key)) continue;
    for (const ch of ep.challenges) {
      ch.format = 'pass_fail';
      for (const name of Object.keys(ch.results)) {
        ch.results[name].result = pool[Math.floor(rng() * pool.length)];
      }
    }
    ep.punished = [ep.jokers[Math.floor(rng() * ep.jokers.length)]];
    ep.punishment_basis = 'tiebreaker';
  }
  return cloned;
}

// ============================================================================
// Independence Checker (for Test 11)
// ============================================================================

function extractDeclaredFunctionNames(sourceText) {
  // Strip block and line comments
  const noBlock = sourceText.replace(/\/\*[\s\S]*?\*\//g, '');
  const noComments = noBlock.replace(/\/\/.*$/gm, '');
  const names = new Set();

  // Function declarations: function foo(
  const fnDeclRe = /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
  let m;
  while ((m = fnDeclRe.exec(noComments)) !== null) {
    names.add(m[1]);
  }
  // Const/let/var arrow or function expressions: const foo = (...) => or const foo = function
  const varFnRe = /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)\s*=>|[A-Za-z_$][A-Za-z0-9_$]*\s*=>|function\b)/g;
  while ((m = varFnRe.exec(noComments)) !== null) {
    names.add(m[1]);
  }
  return names;
}

function checkIndependence(pipelinePath, recomputePath) {
  const pipeSrc = fs.readFileSync(pipelinePath, 'utf8');
  const recSrc = fs.readFileSync(recomputePath, 'utf8');

  const pipeBase = path.basename(pipelinePath, '.js');
  const recBase = path.basename(recomputePath, '.js');

  const requireRe = /require\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g;
  const pipeRequires = [];
  const recRequires = [];
  let m;
  while ((m = requireRe.exec(pipeSrc)) !== null) pipeRequires.push(m[1]);
  while ((m = requireRe.exec(recSrc)) !== null) recRequires.push(m[1]);

  const forbiddenRequire =
    recRequires.some((r) => r.includes(pipeBase) || r.startsWith('./') || r.startsWith('../')) ||
    pipeRequires.some((r) => r.includes(recBase) || r.startsWith('./') || r.startsWith('../'));

  const pipeFns = extractDeclaredFunctionNames(pipeSrc);
  const recFns = extractDeclaredFunctionNames(recSrc);

  // Allowed lifts: createRng (which contains inner `next`) and applyDerivedSafe
  const allowedShared = new Set(['createRng', 'next', 'applyDerivedSafe']);
  const disallowedShared = [];
  for (const fn of recFns) {
    if (pipeFns.has(fn) && !allowedShared.has(fn)) {
      disallowedShared.push(fn);
    }
  }

  return {
    passed: !forbiddenRequire && disallowedShared.length === 0,
    forbiddenRequire,
    disallowedShared,
    pipeFunctionCount: pipeFns.size,
    recFunctionCount: recFns.size,
  };
}

// ============================================================================
// TEST 1: Lift Oracle
// ============================================================================
runTest(1, 'Lift oracle against radix.js step1IngestCollection', () => {
  const gen = synth.generatePhase2bData({
    episodes: 40,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    includeBritishInvasion: true,
    derivedSafeRate: 0.5,
    missingRate: 0.1,
    ineligibleCount: 3,
    seed: 101,
  });

  const radixOut = radix.step1IngestCollection(gen.collection.episodes, radix.CODEBOOK);
  const radixByRowKey = new Map();
  for (const ep of radixOut.episodes) {
    for (const ch of ep.challenges) {
      for (const row of ch.rows) {
        radixByRowKey.set(row.rowKey, { outcome: row.outcome, derived: row.derived });
      }
    }
  }

  let checkedRows = 0;
  let derivedSafeCount = 0;
  for (const ep of gen.collection.episodes) {
    const radixEpKey = radix.getEpisodeKey(ep);
    const codedEp = pipeline.codeEpisode(ep, gen.seats);
    for (const ch of codedEp.challenges) {
      for (const [name, info] of Object.entries(ch.outcomesByParticipant)) {
        const rk = radix.computeRowKey(radixEpKey, ch.index, name);
        assert.ok(radixByRowKey.has(rk), `Missing rowKey ${rk} in radix output`);
        const expected = radixByRowKey.get(rk);
        assert.strictEqual(info.outcome, expected.outcome, `Outcome mismatch on ${rk}`);
        assert.strictEqual(info.derived, expected.derived, `Derived flag mismatch on ${rk}`);
        if (info.derived) derivedSafeCount++;
        checkedRows++;
      }
    }
  }

  assert.strictEqual(checkedRows, radixByRowKey.size, 'Checked row count must equal total radix rows');
  assert.ok(derivedSafeCount > 0, 'Test must exercise derived safe rows');
  return `${checkedRows} rows matched exactly (${derivedSafeCount} derived-safe)`;
});

// ============================================================================
// TEST 2: T1 Power and Size
// ============================================================================
runTest(2, 'T1 power (planted focal seat) and size (20 identical-seat seeds)', () => {
  // Power: planted focal seat B has much higher L and R
  const powerGen = synth.generatePhase2bData({
    episodes: 80,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    seatProbs: {
      G: { R: 0.05, N: 0.70, S: 0.05, L: 0.20 },
      B: { R: 0.25, N: 0.25, S: 0.05, L: 0.45 },
      C: { R: 0.05, N: 0.70, S: 0.05, L: 0.20 },
      D: { R: 0.05, N: 0.70, S: 0.05, L: 0.20 },
    },
    seed: 202,
  });
  const expPower = pipeline.runExploreMode(
    powerGen.collection.episodes,
    powerGen.halves,
    powerGen.shaExploration,
    powerGen.shaConfirmation,
    powerGen.seats
  );
  const confPower = pipeline.runConfirmMode(
    powerGen.collection.episodes,
    powerGen.halves,
    powerGen.shaExploration,
    powerGen.shaConfirmation,
    powerGen.seats,
    powerGen.flagged,
    expPower.report,
    pipeline.sha256(expPower.reportJson)
  );
  assert.ok(confPower.report.tests.T1.p_value < 0.01, `Expected T1 power p < 0.01, got ${confPower.report.tests.T1.p_value}`);

  // Size: 20 seeds with identical seats
  let falsePositives = 0;
  for (let s = 1; s <= 20; s++) {
    const nullGen = synth.generatePhase2bData({
      episodes: 40,
      episodesPerSeason: 20,
      challengesPerEpisode: 4,
      seed: 2000 + s,
    });
    const expN = pipeline.runExploreMode(
      nullGen.collection.episodes,
      nullGen.halves,
      nullGen.shaExploration,
      nullGen.shaConfirmation,
      nullGen.seats
    );
    const confN = pipeline.runConfirmMode(
      nullGen.collection.episodes,
      nullGen.halves,
      nullGen.shaExploration,
      nullGen.shaConfirmation,
      nullGen.seats,
      nullGen.flagged,
      expN.report,
      pipeline.sha256(expN.reportJson)
    );
    if (confN.report.tests.T1.p_value < 0.05) falsePositives++;
  }
  assert.ok(falsePositives <= 4, `Expected <= 4/20 T1 false positives, got ${falsePositives}`);
  return `power p=${confPower.report.tests.T1.p_value.toFixed(5)}, size=${falsePositives}/20 < 0.05`;
});

// ============================================================================
// TEST 3: T2 (argmax, random, hand-built 3-episode case)
// ============================================================================
runTest(3, 'T2 argmax=1, random within null 95% range, hand-built 3-episode case', () => {
  // 3a: argmax -> share === 1
  const argmaxGen = synth.generatePhase2bData({
    episodes: 60,
    episodesPerSeason: 20,
    punishmentRule: 'argmax',
    seed: 301,
  });
  const expA = pipeline.runExploreMode(
    argmaxGen.collection.episodes, argmaxGen.halves, argmaxGen.shaExploration, argmaxGen.shaConfirmation, argmaxGen.seats
  );
  const confA = pipeline.runConfirmMode(
    argmaxGen.collection.episodes, argmaxGen.halves, argmaxGen.shaExploration, argmaxGen.shaConfirmation, argmaxGen.seats,
    argmaxGen.flagged, expA.report, pipeline.sha256(expA.reportJson)
  );
  assert.strictEqual(confA.report.tests.T2.observed, 1, `Expected T2 argmax share 1, got ${confA.report.tests.T2.observed}`);

  // 3b: random -> share within null 95% range
  const randGen = synth.generatePhase2bData({
    episodes: 80,
    episodesPerSeason: 20,
    punishmentRule: 'random',
    seed: 302,
  });
  const expR = pipeline.runExploreMode(
    randGen.collection.episodes, randGen.halves, randGen.shaExploration, randGen.shaConfirmation, randGen.seats
  );
  const confR = pipeline.runConfirmMode(
    randGen.collection.episodes, randGen.halves, randGen.shaExploration, randGen.shaConfirmation, randGen.seats,
    randGen.flagged, expR.report, pipeline.sha256(expR.reportJson)
  );
  const t2R = confR.report.tests.T2;
  assert.ok(
    t2R.observed >= t2R.null_95_range[0] && t2R.observed <= t2R.null_95_range[1],
    `Expected random share ${t2R.observed} within null 95% range [${t2R.null_95_range[0]}, ${t2R.null_95_range[1]}]`
  );

  // 3c: Hand-built 3-episode confirmation case (+ 1 exploration episode + 1 excluded invalid punished)
  const seatsCfg = synth.DEFAULT_SEATS_CONFIG;
  const mkEp = (season, epNum, jokers, chOutcomes, punished, basis = 'most_losses') => ({
    season,
    episode: epNum,
    title: `Hand S${season}E${epNum}`,
    air_date: '2020-01-01',
    kind: 'regular',
    jokers,
    absent: [],
    order_known: true,
    sources: [{ index: 1, url: 'https://example.invalid', kind: 'wiki' }],
    challenges: chOutcomes.map((resMap, idx) => ({
      index: idx + 1,
      label: `C${idx + 1}`,
      format: 'pass_fail',
      results: Object.fromEntries(
        Object.entries(resMap).map(([k, v]) => [k, { result: v, points: null, source: 1, note: '' }])
      ),
    })),
    punished,
    punishment_basis: basis,
    punishment_source: 1,
    loss_tally_as_stated: null,
    conflicts: [],
    note: '',
  });

  const J = ['Alvarez', 'Benson', 'Castillo', 'Donovan'];
  const handEps = [
    // Exploration ep (needed for valid explore report)
    mkEp(1, 1, J, [{ Alvarez: 'passed', Benson: 'lost', Castillo: 'passed', Donovan: 'passed' }], ['Benson']),
    // Conf ep 1: Benson has 1 L + 1 R = 2 (argmax = {Benson}), punished = [Benson] -> HIT
    mkEp(1, 2, J, [
      { Alvarez: 'passed', Benson: 'lost', Castillo: 'passed', Donovan: 'not_stated' },
      { Alvarez: 'safe', Benson: 'refused', Castillo: 'lost', Donovan: 'passed' },
    ], ['Benson']),
    // Conf ep 2: Alvarez & Castillo tied at 1 L (argmax = {Alvarez, Castillo}), punished = [Alvarez, Castillo] -> HIT
    mkEp(1, 3, J, [
      { Alvarez: 'lost', Benson: 'passed', Castillo: 'refused', Donovan: 'sat_out' },
    ], ['Alvarez', 'Castillo'], 'multiple'),
    // Conf ep 3: Donovan has 1 L (argmax = {Donovan}), punished = [Alvarez] -> MISS
    mkEp(1, 4, J, [
      { Alvarez: 'passed', Benson: 'passed', Castillo: 'passed', Donovan: 'lost' },
    ], ['Alvarez'], 'tiebreaker'),
    // Conf ep 4: punished names someone not in jokers -> EXCLUDED and listed
    mkEp(1, 5, J, [
      { Alvarez: 'lost', Benson: 'passed', Castillo: 'passed', Donovan: 'passed' },
    ], ['NotInEpisode'], 'most_losses'),
  ];
  const handHalves = { exploration: ['S1E1'], confirmation: ['S1E2', 'S1E3', 'S1E4', 'S1E5'] };
  const shaE = pipeline.sha256(handHalves.exploration.join('\n'));
  const shaC = pipeline.sha256(handHalves.confirmation.join('\n'));
  const expH = pipeline.runExploreMode(handEps, handHalves, shaE, shaC, seatsCfg);
  const confH = pipeline.runConfirmMode(
    handEps, handHalves, shaE, shaC, seatsCfg, ['S1E2', 'S1E4'], expH.report, pipeline.sha256(expH.reportJson)
  );
  const t2H = confH.report.tests.T2;
  assert.strictEqual(t2H.n_episodes, 3);
  assert.strictEqual(t2H.hits, 2);
  assert.strictEqual(t2H.observed, 2 / 3);
  assert.strictEqual(t2H.excluded_episodes.length, 1);
  assert.strictEqual(t2H.excluded_episodes[0].episodeKey, 'S1E5');
  assert.strictEqual(t2H.descriptive.flagged.n, 2);
  assert.strictEqual(t2H.descriptive.flagged.share, 0.5);
  assert.strictEqual(t2H.descriptive.unflagged.n, 1);
  assert.strictEqual(t2H.descriptive.unflagged.share, 1);

  return `argmax=1, random=${t2R.observed.toFixed(4)} in [${t2R.null_95_range[0].toFixed(4)}, ${t2R.null_95_range[1].toFixed(4)}], hand=2/3`;
});

// ============================================================================
// TEST 4: T3 (carry power, size over 20 seeds, empty group undefined)
// ============================================================================
runTest(4, 'T3 carry power, size (20 seeds), and empty-group undefined', () => {
  // Power: strong positive carry (+0.35 L probability after punishment)
  const carryGen = synth.generatePhase2bData({
    episodes: 80,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    punishmentRule: 'random',
    carryEffect: 0.35,
    seed: 401,
  });
  const expC = pipeline.runExploreMode(
    carryGen.collection.episodes, carryGen.halves, carryGen.shaExploration, carryGen.shaConfirmation, carryGen.seats
  );
  const confC = pipeline.runConfirmMode(
    carryGen.collection.episodes, carryGen.halves, carryGen.shaExploration, carryGen.shaConfirmation, carryGen.seats,
    carryGen.flagged, expC.report, pipeline.sha256(expC.reportJson)
  );
  assert.strictEqual(confC.report.tests.T3.status, 'ok');
  assert.ok(confC.report.tests.T3.p_value < 0.01, `Expected T3 carry power p < 0.01, got ${confC.report.tests.T3.p_value}`);

  // Size: 20 seeds with no carry
  let fp = 0;
  for (let s = 1; s <= 20; s++) {
    const nullGen = synth.generatePhase2bData({
      episodes: 40,
      episodesPerSeason: 20,
      challengesPerEpisode: 4,
      punishmentRule: 'random',
      carryEffect: 0,
      seed: 4000 + s,
    });
    const expN = pipeline.runExploreMode(
      nullGen.collection.episodes, nullGen.halves, nullGen.shaExploration, nullGen.shaConfirmation, nullGen.seats
    );
    const confN = pipeline.runConfirmMode(
      nullGen.collection.episodes, nullGen.halves, nullGen.shaExploration, nullGen.shaConfirmation, nullGen.seats,
      nullGen.flagged, expN.report, pipeline.sha256(expN.reportJson)
    );
    if (confN.report.tests.T3.p_value < 0.05) fp++;
  }
  assert.ok(fp <= 4, `Expected <= 4/20 T3 false positives, got ${fp}`);

  // Empty group -> undefined (no punishments in confirmation -> 0 pairs -> both groups empty)
  const emptyGen = synth.generatePhase2bData({
    episodes: 20,
    episodesPerSeason: 10,
    punishmentRule: 'none',
    seed: 402,
  });
  const expE = pipeline.runExploreMode(
    emptyGen.collection.episodes, emptyGen.halves, emptyGen.shaExploration, emptyGen.shaConfirmation, emptyGen.seats
  );
  const confE = pipeline.runConfirmMode(
    emptyGen.collection.episodes, emptyGen.halves, emptyGen.shaExploration, emptyGen.shaConfirmation, emptyGen.seats,
    emptyGen.flagged, expE.report, pipeline.sha256(expE.reportJson)
  );
  assert.strictEqual(confE.report.tests.T3.status, 'undefined');
  assert.strictEqual(confE.report.tests.T3.observed, null);
  assert.strictEqual(confE.report.tests.T3.p_value, null);

  return `power p=${confC.report.tests.T3.p_value.toFixed(5)}, size=${fp}/20 < 0.05, empty=undefined`;
});

// ============================================================================
// TEST 5: T4 (drift power and size over 20 seeds)
// ============================================================================
runTest(5, 'T4 drift power and size (20 seeds)', () => {
  // Power: strong drift in focal seat between exploration and confirmation
  const driftGen = synth.generatePhase2bData({
    episodes: 80,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    driftProbs: { R: 0.28, N: 0.22, S: 0.05, L: 0.45 },
    seed: 501,
  });
  const expD = pipeline.runExploreMode(
    driftGen.collection.episodes, driftGen.halves, driftGen.shaExploration, driftGen.shaConfirmation, driftGen.seats
  );
  const confD = pipeline.runConfirmMode(
    driftGen.collection.episodes, driftGen.halves, driftGen.shaExploration, driftGen.shaConfirmation, driftGen.seats,
    driftGen.flagged, expD.report, pipeline.sha256(expD.reportJson)
  );
  assert.ok(confD.report.tests.T4.p_value < 0.01, `Expected T4 drift power p < 0.01, got ${confD.report.tests.T4.p_value}`);

  // Size: 20 seeds with no drift
  let fp = 0;
  for (let s = 1; s <= 20; s++) {
    const nullGen = synth.generatePhase2bData({
      episodes: 40,
      episodesPerSeason: 20,
      challengesPerEpisode: 4,
      seed: 5000 + s,
    });
    const expN = pipeline.runExploreMode(
      nullGen.collection.episodes, nullGen.halves, nullGen.shaExploration, nullGen.shaConfirmation, nullGen.seats
    );
    const confN = pipeline.runConfirmMode(
      nullGen.collection.episodes, nullGen.halves, nullGen.shaExploration, nullGen.shaConfirmation, nullGen.seats,
      nullGen.flagged, expN.report, pipeline.sha256(expN.reportJson)
    );
    if (confN.report.tests.T4.p_value < 0.05) fp++;
  }
  assert.ok(fp <= 4, `Expected <= 4/20 T4 false positives, got ${fp}`);
  return `power p=${confD.report.tests.T4.p_value.toFixed(5)}, size=${fp}/20 < 0.05`;
});

// ============================================================================
// TEST 6: TVD and Holm hand-computed checks
// ============================================================================
runTest(6, 'TVD and Holm checked against hand-computed values', () => {
  // TVD([0.1, 0.5, 0.1, 0.3], [0.2, 0.3, 0.1, 0.4])
  // = 0.5 * (|0.1-0.2| + |0.5-0.3| + |0.1-0.1| + |0.3-0.4|) = 0.5 * (0.1 + 0.2 + 0 + 0.1) = 0.2
  const tvd = pipeline.computeTvd(
    { R: 0.1, N: 0.5, S: 0.1, L: 0.3 },
    { R: 0.2, N: 0.3, S: 0.1, L: 0.4 }
  );
  assert.ok(Math.abs(tvd - 0.2) < 1e-12, `Expected TVD 0.2, got ${tvd}`);

  // Holm across 4 tests: p = [0.04, 0.005, 0.02, 0.01]
  // Sorted: T2(0.005)*4 = 0.020, T4(0.01)*3 = 0.030, T3(0.02)*2 = 0.040, T1(0.04)*1 = 0.040
  const holm = pipeline.computeHolm([
    { id: 'T1', p: 0.04 },
    { id: 'T2', p: 0.005 },
    { id: 'T3', p: 0.02 },
    { id: 'T4', p: 0.01 },
  ], 0.05);
  const byId = Object.fromEntries(holm.map((h) => [h.id, h]));
  assert.ok(Math.abs(byId.T2.adjusted_p - 0.02) < 1e-12);
  assert.ok(Math.abs(byId.T4.adjusted_p - 0.03) < 1e-12);
  assert.ok(Math.abs(byId.T3.adjusted_p - 0.04) < 1e-12);
  assert.ok(Math.abs(byId.T1.adjusted_p - 0.04) < 1e-12);
  assert.strictEqual(byId.T1.significant, true);

  // Monotonicity check: p = [0.01, 0.012, 0.03, 0.50]
  // Sorted: 0.01*4=0.04, 0.012*3=0.036 -> max(0.04, 0.036)=0.04, 0.03*2=0.06, 0.50*1=0.50
  const holm2 = pipeline.computeHolm([
    { id: 'T1', p: 0.01 },
    { id: 'T2', p: 0.012 },
    { id: 'T3', p: 0.03 },
    { id: 'T4', p: 0.50 },
  ], 0.05);
  const byId2 = Object.fromEntries(holm2.map((h) => [h.id, h]));
  assert.ok(Math.abs(byId2.T1.adjusted_p - 0.04) < 1e-12);
  assert.ok(Math.abs(byId2.T2.adjusted_p - 0.04) < 1e-12);
  assert.ok(Math.abs(byId2.T3.adjusted_p - 0.06) < 1e-12);
  assert.strictEqual(byId2.T3.significant, false);
  return 'TVD=0.2, Holm step-down + monotonicity exact';
});

// ============================================================================
// TEST 7: Tapes (hex, sha256, balanced tape final row)
// ============================================================================
runTest(7, 'Tapes hex, sha256, and balanced tape final row', () => {
  assert.strictEqual(pipeline.base4ToHex('0123'), '1b');
  assert.strictEqual(pipeline.base4ToHex('123'), '1b');
  assert.strictEqual(
    pipeline.sha256('0123'),
    '1be2e452b46d7a0d9656bbb1f768e8248eba1b75baed65f5d99eafa948899a6a'
  );

  const gen = synth.generatePhase2bData({
    episodes: 24,
    episodesPerSeason: 12,
    challengesPerEpisode: 4,
    missingRate: 0.08,
    seed: 701,
  });
  const exp = pipeline.runExploreMode(
    gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
  );
  const tapes = pipeline.runTapesMode(
    gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats,
    exp.report, pipeline.sha256(exp.reportJson)
  );

  const b = exp.report.balance_point;
  for (const seat of gen.seats.seats) {
    const info = tapes.report.tapes[seat];
    assert.strictEqual(info.digit_string_sha256, pipeline.sha256(info.digit_string));
    assert.strictEqual(info.hex, pipeline.base4ToHex(info.digit_string));
    const lines = tapes.balancedTapeJsonlBySeat[seat].content.trim().split('\n');
    assert.strictEqual(lines.length, info.length);
    const finalRow = JSON.parse(lines[lines.length - 1]);
    assert.strictEqual(finalRow.k, info.length);
    for (const d of pipeline.CONSTANTS.DIGITS) {
      const expectedC = info.final_counts[d] - info.length * b[d];
      assert.ok(
        Math.abs(finalRow.c[d] - expectedC) < 1e-12,
        `Final balanced tape mismatch for seat ${seat} digit ${d}: ${finalRow.c[d]} vs ${expectedC}`
      );
    }
  }
  return 'hex("0123")="1b", hex("123")="1b", sha256 verified, final row == counts - n*b';
});

// ============================================================================
// TEST 8: Half blindness (clean passes + deliberately broken build caught)
// ============================================================================
runTest(8, 'Half blindness (explore byte-identical, confirm T1-T3 identical, leak caught)', () => {
  const gen = synth.generatePhase2bData({
    episodes: 40,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    seed: 801,
  });
  const expSet = new Set(gen.halves.exploration);
  const confSet = new Set(gen.halves.confirmation);

  function verifyExploreBlindness(exploreRunner) {
    const orig = exploreRunner(
      gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
    );
    const scrambledConf = scrambleEpisodes(gen.collection.episodes, confSet, 8881);
    const scr = exploreRunner(
      scrambledConf, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
    );
    return (
      Buffer.compare(Buffer.from(orig.reportJson, 'utf8'), Buffer.from(scr.reportJson, 'utf8')) === 0 &&
      Buffer.compare(Buffer.from(orig.reportMarkdown, 'utf8'), Buffer.from(scr.reportMarkdown, 'utf8')) === 0
    );
  }

  function verifyConfirmBlindness(confirmRunner) {
    const expOrig = pipeline.runExploreMode(
      gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
    );
    const confOrig = confirmRunner(
      gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats,
      gen.flagged, expOrig.report, pipeline.sha256(expOrig.reportJson)
    );

    const scrambledExp = scrambleEpisodes(gen.collection.episodes, expSet, 8882);
    const expScr = pipeline.runExploreMode(
      scrambledExp, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
    );
    const confScr = confirmRunner(
      scrambledExp, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats,
      gen.flagged, expScr.report, pipeline.sha256(expScr.reportJson)
    );

    const a = confOrig.report.tests;
    const b = confScr.report.tests;
    return (
      a.T1.observed === b.T1.observed &&
      a.T1.p_value === b.T1.p_value &&
      a.T2.observed === b.T2.observed &&
      a.T2.p_value === b.T2.p_value &&
      a.T2.ci_95[0] === b.T2.ci_95[0] &&
      a.T2.ci_95[1] === b.T2.ci_95[1] &&
      a.T3.observed === b.T3.observed &&
      a.T3.p_value === b.T3.p_value
    );
  }

  assert.strictEqual(verifyExploreBlindness(pipeline.runExploreMode), true, 'Clean explore failed blindness');
  assert.strictEqual(verifyConfirmBlindness(pipeline.runConfirmMode), true, 'Clean confirm failed blindness');

  // Deliberately broken explore that leaks confirmation episode digit counts
  const brokenExplore = (rawEps, halves, shaE, shaC, seats) => {
    const res = pipeline.runExploreMode(rawEps, halves, shaE, shaC, seats);
    // Leak: mutate report based on a confirmation episode's first challenge result
    const leaked = JSON.parse(res.reportJson);
    const confEp = rawEps.find((ep) => confSet.has(pipeline.getEpisodeKey(ep)));
    leaked._leaked_conf_first_result = JSON.stringify(confEp.challenges[0].results);
    return { ...res, reportJson: JSON.stringify(leaked, null, 2) + '\n' };
  };
  assert.strictEqual(verifyExploreBlindness(brokenExplore), false, 'Broken explore leak was NOT caught');

  // Deliberately broken confirm that leaks exploration digits into T1
  const brokenConfirm = (rawEps, halves, shaE, shaC, seats, flagged, expRep, expSha) => {
    const res = pipeline.runConfirmMode(rawEps, halves, shaE, shaC, seats, flagged, expRep, expSha);
    // Leak: perturb T1 observed with exploration balance point
    res.report.tests.T1.observed += expRep.balance_point.L * 0.01;
    return res;
  };
  assert.strictEqual(verifyConfirmBlindness(brokenConfirm), false, 'Broken confirm leak was NOT caught');

  return 'clean explore/confirm pass, broken explore/confirm leaks caught';
});

// ============================================================================
// TEST 9: Halves checks & Duplicate episode validation
// ============================================================================
runTest(9, 'Halves validation (wrong hash, overlap, missing) & duplicate episodes', () => {
  const gen = synth.generatePhase2bData({ episodes: 10, episodesPerSeason: 10, seed: 901 });

  // Wrong exploration hash
  assert.throws(() => {
    pipeline.validateHalves(gen.halves, gen.collection.episodes, '0'.repeat(64), gen.shaConfirmation);
  }, /mismatch/i);

  // Wrong confirmation hash
  assert.throws(() => {
    pipeline.validateHalves(gen.halves, gen.collection.episodes, gen.shaExploration, '0'.repeat(64));
  }, /mismatch/i);

  // Overlapping lists
  const overlapHalves = {
    exploration: [...gen.halves.exploration, gen.halves.confirmation[0]],
    confirmation: [...gen.halves.confirmation],
  };
  assert.throws(() => {
    pipeline.validateHalves(
      overlapHalves,
      gen.collection.episodes,
      pipeline.sha256(overlapHalves.exploration.join('\n')),
      pipeline.sha256(overlapHalves.confirmation.join('\n'))
    );
  }, /disjoint/i);

  // Missing an episode
  const missingHalves = {
    exploration: gen.halves.exploration.slice(0, -1),
    confirmation: [...gen.halves.confirmation],
  };
  assert.throws(() => {
    pipeline.validateHalves(
      missingHalves,
      gen.collection.episodes,
      pipeline.sha256(missingHalves.exploration.join('\n')),
      pipeline.sha256(missingHalves.confirmation.join('\n'))
    );
  }, /cover/i);

  // Identical duplicate episode accepted once; conflicting duplicate refused
  const dupIdentical = pipeline.mergeCollections([
    gen.collection,
    { episodes: [JSON.parse(JSON.stringify(gen.collection.episodes[0]))] },
  ]);
  assert.strictEqual(dupIdentical.episodes.length, gen.collection.episodes.length);
  assert.strictEqual(dupIdentical.duplicateIdenticalCount, 1);

  const modifiedEp = JSON.parse(JSON.stringify(gen.collection.episodes[0]));
  modifiedEp.note = 'conflicting edit';
  assert.throws(() => {
    pipeline.mergeCollections([gen.collection, { episodes: [modifiedEp] }]);
  }, /Conflicting duplicate/i);

  return 'all halves & duplicate episode guards enforced';
});

// ============================================================================
// TEST 10: Seat eligibility (5 hand-built cases)
// ============================================================================
runTest(10, 'Seat eligibility (regular in G, 1 guest, 2 guests, absent regular, 3 Jokers)', () => {
  const cfg = synth.DEFAULT_SEATS_CONFIG; // G:Alvarez, B:Benson, C:Castillo, D:Donovan

  // 1. Regular in seat G
  const c1 = pipeline.evaluateSeatEligibility({ jokers: ['Alvarez', 'Benson', 'Castillo', 'Donovan'] }, cfg);
  assert.strictEqual(c1.eligible, true);
  assert.strictEqual(c1.hasGuest, false);
  assert.deepStrictEqual(c1.seatMap, { G: 'Alvarez', B: 'Benson', C: 'Castillo', D: 'Donovan' });

  // 2. One guest in seat G
  const c2 = pipeline.evaluateSeatEligibility({ jokers: ['GuestOne', 'Benson', 'Castillo', 'Donovan'] }, cfg);
  assert.strictEqual(c2.eligible, true);
  assert.strictEqual(c2.hasGuest, true);
  assert.deepStrictEqual(c2.seatMap, { G: 'GuestOne', B: 'Benson', C: 'Castillo', D: 'Donovan' });

  // 3. Two guests
  const c3 = pipeline.evaluateSeatEligibility({ jokers: ['GuestOne', 'GuestTwo', 'Castillo', 'Donovan'] }, cfg);
  assert.strictEqual(c3.eligible, false);
  assert.ok(c3.reason.includes('absent_non_guest_regular') && c3.reason.includes('multiple_guests'));

  // 4. Absent non-guest regular (Alvarez present, Benson absent, replaced by GuestOne)
  const c4 = pipeline.evaluateSeatEligibility({ jokers: ['Alvarez', 'GuestOne', 'Castillo', 'Donovan'] }, cfg);
  assert.strictEqual(c4.eligible, false);
  assert.ok(c4.reason.includes('absent_non_guest_regular'));

  // 5. Three Jokers
  const c5 = pipeline.evaluateSeatEligibility({ jokers: ['Benson', 'Castillo', 'Donovan'] }, cfg);
  assert.strictEqual(c5.eligible, false);
  assert.ok(c5.reason.includes('joker_count_not_4'));

  return 'all 5 seat eligibility cases verified';
});

// ============================================================================
// TEST 11: Blind recompute exact agreement & independence check
// ============================================================================
runTest(11, 'Blind recompute exact agreement & mechanical independence check', () => {
  const gen = synth.generatePhase2bData({
    episodes: 60,
    episodesPerSeason: 20,
    challengesPerEpisode: 4,
    includeBritishInvasion: true,
    ineligibleCount: 4,
    derivedSafeRate: 0.4,
    missingRate: 0.06,
    punishmentRule: 'argmax',
    seed: 1101,
  });

  const exp = pipeline.runExploreMode(
    gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
  );
  const conf = pipeline.runConfirmMode(
    gen.collection.episodes, gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats,
    gen.flagged, exp.report, pipeline.sha256(exp.reportJson)
  );
  const blind = recompute.executeBlindRecompute(
    [gen.collection], gen.halves, gen.shaExploration, gen.shaConfirmation, gen.seats
  );

  // Exact equality on T1 and T2
  assert.strictEqual(blind.T1.observed, conf.report.tests.T1.observed);
  assert.strictEqual(blind.T1.p_value, conf.report.tests.T1.p_value);
  assert.strictEqual(blind.T2.observed, conf.report.tests.T2.observed);
  assert.strictEqual(blind.T2.p_value, conf.report.tests.T2.p_value);
  assert.strictEqual(blind.T2.ci_95[0], conf.report.tests.T2.ci_95[0]);
  assert.strictEqual(blind.T2.ci_95[1], conf.report.tests.T2.ci_95[1]);

  // Mechanical independence check passes on real recompute.js
  const pipelinePath = path.join(__dirname, 'pipeline.js');
  const recomputePath = path.join(__dirname, 'recompute.js');
  const cleanCheck = checkIndependence(pipelinePath, recomputePath);
  assert.strictEqual(
    cleanCheck.passed,
    true,
    `Independence check failed: forbiddenRequire=${cleanCheck.forbiddenRequire}, shared=${cleanCheck.disallowedShared.join(',')}`
  );

  // Copy of pipeline.js renamed to recompute.js MUST fail independence check
  const tmpDir = makeTempDir('phase2b-indep-');
  const fakeRecompute = path.join(tmpDir, 'recompute.js');
  fs.copyFileSync(pipelinePath, fakeRecompute);
  const fakeCheck = checkIndependence(pipelinePath, fakeRecompute);
  assert.strictEqual(fakeCheck.passed, false, 'Copied pipeline.js must fail independence check');
  fs.rmSync(tmpDir, { recursive: true, force: true });

  return `exact T1/T2 match, independence pass (0 disallowed shared), fake copy rejected (${fakeCheck.disallowedShared.length} shared fns)`;
});

// ============================================================================
// TEST 12: Determinism across all 3 CLI modes
// ============================================================================
runTest(12, 'Determinism across all 3 CLI modes (byte-identical outputs)', () => {
  const tmpRoot = makeTempDir('phase2b-det-');
  const inDir = path.join(tmpRoot, 'in');
  const out1 = path.join(tmpRoot, 'out1');
  const out2 = path.join(tmpRoot, 'out2');
  fs.mkdirSync(inDir, { recursive: true });

  const gen = synth.generatePhase2bData({
    episodes: 30,
    episodesPerSeason: 15,
    challengesPerEpisode: 4,
    includeBritishInvasion: true,
    ineligibleCount: 2,
    seed: 1201,
  });
  const paths = writeInputsToDir(inDir, gen);
  const pipelineScript = path.join(__dirname, 'pipeline.js');

  function runAllModes(outDir) {
    execFileSync(process.execPath, [
      pipelineScript, '--mode', 'explore',
      '--collection', paths.colPath,
      '--halves', paths.halvesPath,
      '--sha-exploration', gen.shaExploration,
      '--sha-confirmation', gen.shaConfirmation,
      '--seats', paths.seatsPath,
      '--out', outDir,
    ]);
    execFileSync(process.execPath, [
      pipelineScript, '--mode', 'confirm',
      '--collection', paths.colPath,
      '--halves', paths.halvesPath,
      '--sha-exploration', gen.shaExploration,
      '--sha-confirmation', gen.shaConfirmation,
      '--seats', paths.seatsPath,
      '--flagged', paths.flaggedPath,
      '--explore-report', path.join(outDir, 'explore-report.json'),
      '--out', outDir,
    ]);
    execFileSync(process.execPath, [
      pipelineScript, '--mode', 'tapes',
      '--collection', paths.colPath,
      '--halves', paths.halvesPath,
      '--sha-exploration', gen.shaExploration,
      '--sha-confirmation', gen.shaConfirmation,
      '--seats', paths.seatsPath,
      '--explore-report', path.join(outDir, 'explore-report.json'),
      '--out', outDir,
    ]);
  }

  runAllModes(out1);
  runAllModes(out2);

  const files1 = fs.readdirSync(out1).sort();
  const files2 = fs.readdirSync(out2).sort();
  assert.deepStrictEqual(files1, files2);
  for (const f of files1) {
    const b1 = fs.readFileSync(path.join(out1, f));
    const b2 = fs.readFileSync(path.join(out2, f));
    assert.strictEqual(Buffer.compare(b1, b2), 0, `File ${f} is not byte-identical across runs`);
  }

  // Verify results.jsonl has 3 lines (one per mode)
  const jsonlLines = fs.readFileSync(path.join(out1, 'results.jsonl'), 'utf8').trim().split('\n');
  assert.strictEqual(jsonlLines.length, 3);
  const modes = jsonlLines.map((l) => JSON.parse(l).mode);
  assert.deepStrictEqual(modes, ['explore', 'confirm', 'tapes']);

  fs.rmSync(tmpRoot, { recursive: true, force: true });
  return `${files1.length} output files byte-identical across 2 full runs`;
});

// ============================================================================
// TEST 13: Codebook match & failed/other stop-on-error
// ============================================================================
runTest(13, 'Codebook outcome match & failed/other stop-on-error', () => {
  const cbText = fs.readFileSync(CODEBOOK_PATH, 'utf8');
  const rowRe = /^\|\s*\d+\s*\|\s*`([^`]+)`\s*\|/gm;
  const codebookOutcomes = [];
  let m;
  while ((m = rowRe.exec(cbText)) !== null) {
    codebookOutcomes.push(m[1]);
  }
  assert.strictEqual(codebookOutcomes.length, 10, `Expected 10 outcomes in CODEBOOK.md, found ${codebookOutcomes.length}`);

  const pipelineCovered = new Set([
    ...Object.keys(pipeline.CONSTANTS.OUTCOME_TO_DIGIT),
    ...pipeline.CONSTANTS.STOPPING_OUTCOMES,
  ]);
  assert.deepStrictEqual(
    Array.from(pipelineCovered).sort(),
    codebookOutcomes.slice().sort(),
    'Pipeline outcome set must match CODEBOOK.md exactly'
  );

  // Verify failed stops the run naming the row
  assert.throws(() => {
    pipeline.mapOutcomeToDigit('failed', 'S1E1#C1:Alvarez');
  }, /failed.*S1E1#C1:Alvarez/);

  // Verify other stops the run naming the row
  assert.throws(() => {
    pipeline.mapOutcomeToDigit('other', 'S2E3#C2:Benson');
  }, /other.*S2E3#C2:Benson/);

  return '10/10 CODEBOOK.md outcomes matched; failed and other throw with row label';
});

console.log(`\nAll ${resultsSummary.length} tests passed.`);