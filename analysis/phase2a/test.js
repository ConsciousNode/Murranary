#!/usr/bin/env node
'use strict';

/**
 * Phase 2a Radix Pipeline Test Suite & Controls Runner (test.js)
 *
 * Runs:
 * - Synthetic tests S1–S4 (known truth)
 * - Five preregistered controls (on synthetic data; functions accept any input)
 * - Pipeline checks (CODEBOOK.md parity, duplicate episode refusal, hand-computed 2x2 SA/kappa,
 *   British Invasion keying, derived safe, unmatched episodes/rows, CLI outputs)
 *
 * Zero dependencies. Deterministic.
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const radix = require('./radix');
const { generateSyntheticData } = require('./synth');

function resolveCodebookPath() {
  const candidates = [
    process.env.CODEBOOK_PATH,
    path.join(__dirname, 'CODEBOOK.md'),
    path.join(__dirname, '..', 'CODEBOOK.md'),
    '/working_dir/c_44d9ef024d937cb1/user_uploaded_files/ttl=63d/user_uploaded/CODEBOOK.md',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate CODEBOOK.md. Set CODEBOOK_PATH env var or place CODEBOOK.md nearby.');
}

function parseCodebookMarkdown(mdText) {
  const lines = mdText.split(/\r?\n/);
  const rows = [];
  let inTable = false;
  for (const line of lines) {
    if (line.trim().startsWith('| # | Outcome | Definition | Fold target |')) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (line.trim().startsWith('|---')) continue;
    if (!line.trim().startsWith('|')) {
      if (rows.length > 0) break;
      continue;
    }
    const parts = line.split('|').slice(1, -1).map((s) => s.trim());
    if (parts.length < 4) continue;
    const order = parseInt(parts[0], 10);
    const name = parts[1].replace(/`/g, '').trim();
    const rawTarget = parts[3].replace(/`/g, '').trim();
    const neverDigit = rawTarget.toLowerCase() === 'never a digit';
    const isRoot = rawTarget.toLowerCase() === 'none';
    const foldTarget = neverDigit || isRoot ? null : rawTarget;
    rows.push({ order, name, foldTarget, isRoot, neverDigit });
  }
  return rows;
}

const results = [];

function runTest(id, name, fn) {
  const t0 = Date.now();
  try {
    const details = fn() || {};
    const ms = Date.now() - t0;
    results.push({ id, name, passed: true, durationMs: ms, details });
    console.log(`[PASS] ${id}: ${name} (${ms}ms)`);
  } catch (err) {
    const ms = Date.now() - t0;
    results.push({ id, name, passed: false, durationMs: ms, error: err.message });
    console.error(`[FAIL] ${id}: ${name} (${ms}ms) -> ${err.message}`);
  }
}

// ============================================================================
// Synthetic Tests S1–S4 (Known Truth)
// ============================================================================

runTest('S1', 'Recovery (4 well-separated outcomes + 5th at 0.3% of challenges with fold target)', () => {
  // 1000 episodes x 4 challenges = 4000 challenges.
  // Inject `refused` (fold target: `failed`) into exactly 12 challenges (12 / 4000 = 0.30% < 1.0%).
  // Because 12 >= 10 matched rows with SA=1.0, `refused` is testable and stays unmerged in Step 2,
  // then folds into `failed` in Step 3.
  const data = generateSyntheticData({
    episodes: 1000,
    challengesPerEpisode: 4,
    outcomeFrequencies: { passed: 0.30, failed: 0.25, safe: 0.25, lost: 0.20 },
    blurredPairs: [],
    missingRate: 0,
    recollectionFraction: 1.0,
    seed: 1001,
  });

  const rareChallenges = 12; // 12 / 4000 = 0.003 = 0.3%
  for (let e = 0; e < rareChallenges; e++) {
    const pName = data.firstCollection.episodes[e].jokers[0];
    data.firstCollection.episodes[e].challenges[0].results[pName].result = 'refused';
    data.recollection.episodes[e].challenges[0].results[pName].result = 'refused';
  }

  const out = radix.runRadixPipeline(data.firstCollection, data.recollection, {
    bootstrapResamples: 200,
    skipStability: true,
  });
  const r = out.report;

  assert.strictEqual(r.step4.radix, 4, `Expected radix 4, got ${r.step4.radix}`);
  const refusedPair = r.step2.mergeLog.find(
    (m) => m.pair.includes('refused') && m.pair.includes('failed')
  );
  assert.ok(refusedPair && refusedPair.testable && !refusedPair.merged, 'refused/failed should be testable and unmerged in Step 2');

  const foldEntry = r.step3.foldLog.find(
    (f) => f.action === 'fold' && f.sourceGroup === 'refused' && f.targetGroup === 'failed'
  );
  assert.ok(foldEntry, 'Fold log must show refused folding into failed');
  assert.ok(
    Math.abs(foldEntry.sourceShare - 0.003) < 1e-9,
    `Expected refused share 0.003, got ${foldEntry.sourceShare}`
  );

  return {
    radix: r.step4.radix,
    denominatorChallenges: r.step3.denominatorChallenges,
    refusedShare: foldEntry.sourceShare,
    foldStep: `${foldEntry.sourceGroup} -> ${foldEntry.targetGroup} => ${foldEntry.newTargetGroup}`,
  };
});

runTest('S2', 'A blurred pair merges (40% random label swap between collections)', () => {
  const data = generateSyntheticData({
    episodes: 150,
    challengesPerEpisode: 4,
    outcomeFrequencies: { passed: 0.30, failed: 0.25, refused: 0.20, lost: 0.25 },
    blurredPairs: [{ pair: ['failed', 'refused'], rate: 0.40 }],
    missingRate: 0,
    recollectionFraction: 1.0,
    seed: 2002,
  });

  const out = radix.runRadixPipeline(data.firstCollection, data.recollection, {
    bootstrapResamples: 200,
    skipStability: true,
  });
  const r = out.report;
  const pairEntry = r.step2.mergeLog.find(
    (m) => m.pair.includes('failed') && m.pair.includes('refused')
  );

  assert.ok(pairEntry, 'Expected failed/refused pair in mergeLog');
  assert.strictEqual(pairEntry.testable, true, 'Pair must be testable');
  assert.ok(pairEntry.saI < 0.80 || pairEntry.saJ < 0.80, 'At least one SA must be < 0.80');
  assert.strictEqual(pairEntry.merged, true, 'Blurred pair must merge');
  assert.strictEqual(r.step4.radix, 3, `Expected radix 3 after merge, got ${r.step4.radix}`);
  assert.ok(
    r.step4.digits.some((d) => d.members.includes('failed') && d.members.includes('refused')),
    'failed and refused must be in the same surviving digit'
  );

  return {
    saI: Number(pairEntry.saI.toFixed(4)),
    saJ: Number(pairEntry.saJ.toFixed(4)),
    kappa: Number(pairEntry.kappa.toFixed(4)),
    merged: pairEntry.merged,
    radix: r.step4.radix,
  };
});

runTest('S3', 'A sharp pair stays apart (identical recording in both collections)', () => {
  const data = generateSyntheticData({
    episodes: 150,
    challengesPerEpisode: 4,
    outcomeFrequencies: { passed: 0.35, lost: 0.35, safe: 0.30 },
    blurredPairs: [],
    missingRate: 0,
    recollectionFraction: 1.0,
    seed: 3003,
  });

  const out = radix.runRadixPipeline(data.firstCollection, data.recollection, {
    bootstrapResamples: 200,
    skipStability: true,
  });
  const r = out.report;
  const pairEntry = r.step2.mergeLog.find(
    (m) => m.pair.includes('passed') && m.pair.includes('lost')
  );

  assert.ok(pairEntry, 'Expected passed/lost pair in mergeLog');
  assert.strictEqual(pairEntry.testable, true, 'Pair must be testable');
  assert.strictEqual(pairEntry.saI, 1, 'SA_i must be 1');
  assert.strictEqual(pairEntry.saJ, 1, 'SA_j must be 1');
  assert.strictEqual(pairEntry.merged, false, 'Sharp pair must not merge');
  assert.strictEqual(r.step4.radix, 3, `Expected radix 3, got ${r.step4.radix}`);

  return {
    saI: pairEntry.saI,
    saJ: pairEntry.saJ,
    kappa: Number(pairEntry.kappa.toFixed(4)),
    merged: pairEntry.merged,
    radix: r.step4.radix,
  };
});

runTest('S4', 'Untestable (5 matched rows: merges with fold target; stays unmerged without fold target)', () => {
  // Base dataset: 100 episodes x 4 challenges = 400 challenges.
  // Re-collection covers first 20 episodes.
  // 1) `refused` (fold target: `failed`) appears in 5 matched rows (episodes 0..4).
  // 2) `sat_out` (root, fold target: null) appears in 5 matched rows (episodes 0..4),
  //    plus 15 more rows in non-recollected episodes (20..34) so it clears 1% bar if unmerged.
  const data = generateSyntheticData({
    episodes: 100,
    challengesPerEpisode: 4,
    outcomeFrequencies: { passed: 0.35, failed: 0.35, lost: 0.30 },
    blurredPairs: [],
    missingRate: 0,
    recollectionFraction: 0.20,
    seed: 4004,
  });

  // Plant 5 matched rows of `refused` and 5 matched rows of `sat_out` in re-collected episodes
  for (let e = 0; e < 5; e++) {
    const p0 = data.firstCollection.episodes[e].jokers[0];
    const p1 = data.firstCollection.episodes[e].jokers[1];
    data.firstCollection.episodes[e].challenges[0].results[p0].result = 'refused';
    data.recollection.episodes[e].challenges[0].results[p0].result = 'refused';
    data.firstCollection.episodes[e].challenges[1].results[p1].result = 'sat_out';
    data.recollection.episodes[e].challenges[1].results[p1].result = 'sat_out';
  }
  // Give `sat_out` additional rows in non-recollected episodes so its challenge share is 20/400 = 5% >= 1%
  for (let e = 20; e < 35; e++) {
    const p1 = data.firstCollection.episodes[e].jokers[1];
    data.firstCollection.episodes[e].challenges[0].results[p1].result = 'sat_out';
  }

  const out = radix.runRadixPipeline(data.firstCollection, data.recollection, {
    bootstrapResamples: 200,
    skipStability: true,
  });
  const r = out.report;

  // Check `refused` vs `failed` (untestable + fold target => MUST merge)
  const refusedFailed = r.step2.mergeLog.find(
    (m) => m.pair.includes('refused') && m.pair.includes('failed')
  );
  assert.ok(refusedFailed, 'refused/failed pair must be in mergeLog');
  assert.strictEqual(refusedFailed.testable, false, 'refused/failed must be untestable (5 < 10)');
  assert.strictEqual(refusedFailed.countIEither, 5, 'refused matched count must be 5');
  assert.strictEqual(refusedFailed.merged, true, 'untestable outcome with fold target must merge into target');
  assert.strictEqual(refusedFailed.reason, 'untestable_fold_target_merge');

  // Check `sat_out` vs all others (untestable + no fold target => MUST NOT merge)
  const satOutPairs = r.step2.mergeLog.filter((m) => m.pair.includes('sat_out'));
  assert.ok(satOutPairs.length > 0, 'sat_out pairs must appear in mergeLog');
  for (const sp of satOutPairs) {
    assert.strictEqual(sp.testable, false, `sat_out pair ${sp.pair.join('/')} must be untestable`);
    assert.strictEqual(sp.merged, false, `sat_out pair ${sp.pair.join('/')} must stay unmerged`);
    assert.strictEqual(sp.reason, 'untestable_no_merge');
  }
  assert.ok(
    r.step4.digits.some((d) => d.name === 'sat_out' && d.members.length === 1),
    'sat_out must survive unmerged as its own digit'
  );

  return {
    refusedFailed: {
      countIEither: refusedFailed.countIEither,
      testable: refusedFailed.testable,
      merged: refusedFailed.merged,
      reason: refusedFailed.reason,
    },
    satOutPairsCount: satOutPairs.length,
    satOutAllUntestableUnmerged: satOutPairs.every((p) => !p.testable && !p.merged),
    radix: r.step4.radix,
  };
});

// ============================================================================
// Five Preregistered Controls
// ============================================================================

const controlDataset = generateSyntheticData({
  episodes: 150,
  challengesPerEpisode: 4,
  outcomeFrequencies: { passed: 0.35, failed: 0.30, safe: 0.20, lost: 0.15 },
  blurredPairs: [],
  missingRate: 0.02,
  recollectionFraction: 0.50,
  seed: 5005,
});

runTest('C1', 'Control 1: The bizarre episode (radix unchanged; small-N detection verified)', () => {
  const res = radix.runControlBizarreEpisode(controlDataset.firstCollection, controlDataset.recollection);
  assert.strictEqual(res.passed, true, `Control 1 failed: ${res.note}`);
  assert.strictEqual(res.singleEpisodeCanClearBar, false, 'At 600 challenges, 1 episode (4 challenges) should be < 1%');
  assert.strictEqual(res.modifiedRadix, res.baselineRadix, 'Radix must not change');

  // Also test tiny dataset where 1 episode DOES clear the 1% bar
  const tiny = generateSyntheticData({
    episodes: 10,
    challengesPerEpisode: 4,
    outcomeFrequencies: { passed: 0.5, failed: 0.5 },
    recollectionFraction: 1.0,
    seed: 5006,
  });
  const tinyRes = radix.runControlBizarreEpisode(tiny.firstCollection, tiny.recollection);
  assert.strictEqual(tinyRes.singleEpisodeCanClearBar, true, 'At 40 challenges, 1 episode (4 challenges = 10%) must flag singleEpisodeCanClearBar');

  return {
    chosenEpisodeKey: res.chosenEpisodeKey,
    chosenEpisodeShare: Number(res.chosenEpisodeShare.toFixed(4)),
    baselineRadix: res.baselineRadix,
    modifiedRadix: res.modifiedRadix,
    smallNFlagged: tinyRes.singleEpisodeCanClearBar,
  };
});

runTest('C2', 'Control 2: The planted blur (split merges back, radix unchanged)', () => {
  const res = radix.runControlPlantedBlur(controlDataset.firstCollection, controlDataset.recollection);
  assert.strictEqual(res.passed, true, 'Control 2 failed');
  assert.strictEqual(res.mergedBack, true, 'planted_a and planted_b must merge back');
  assert.strictEqual(res.modifiedRadix, res.baselineRadix, 'Radix must remain unchanged');
  return {
    targetX: res.targetX,
    saA: Number(res.pairStats.saI.toFixed(4)),
    saB: Number(res.pairStats.saJ.toFixed(4)),
    baselineRadix: res.baselineRadix,
    modifiedRadix: res.modifiedRadix,
  };
});

runTest('C3', 'Control 3: The planted sharp split (SA=1, stays apart, radix + 1)', () => {
  const res = radix.runControlPlantedSharpSplit(controlDataset.firstCollection, controlDataset.recollection);
  assert.strictEqual(res.passed, true, 'Control 3 failed');
  assert.strictEqual(res.stayedApart, true, 'planted_a and planted_b must stay apart with SA=1');
  assert.strictEqual(res.modifiedRadix, res.baselineRadix + 1, 'Radix must increase by 1');
  return {
    targetX: res.targetX,
    saA: res.pairStats.saI,
    saB: res.pairStats.saJ,
    baselineRadix: res.baselineRadix,
    modifiedRadix: res.modifiedRadix,
  };
});

runTest('C4', 'Control 4: Determinism (two full 2,000-resample runs give byte-identical reports)', () => {
  // Run with full 2,000 bootstrap resamples and stability enabled!
  const res = radix.runControlDeterminism(controlDataset.firstCollection, controlDataset.recollection);
  assert.strictEqual(res.passed, true, 'Determinism control failed');
  assert.strictEqual(res.jsonIdentical, true);
  assert.strictEqual(res.mdIdentical, true);
  assert.strictEqual(res.jsonlIdentical, true);
  return {
    reportJsonSha256: res.reportJsonSha256,
    reportMarkdownSha256: res.reportMarkdownSha256,
    resultsJsonlSha256: res.resultsJsonlSha256,
  };
});

runTest('C5', 'Control 5: Blindness (static scan passes clean radix.js and catches deliberately broken build)', () => {
  const res = radix.runControlBlindness(path.join(__dirname, 'radix.js'));
  assert.strictEqual(res.cleanPassed, true, `Clean radix.js had violations: ${JSON.stringify(res.cleanViolations)}`);
  assert.strictEqual(res.brokenCaught, true, 'Deliberately broken build was NOT caught');
  assert.strictEqual(res.passed, true);
  return {
    cleanViolationsCount: res.cleanViolations.length,
    brokenViolationsCaught: res.brokenViolationsCount,
  };
});

// ============================================================================
// Pipeline Checks
// ============================================================================

runTest('P1', 'Embedded codebook matches CODEBOOK.md table (names, order, fold targets)', () => {
  const cbPath = resolveCodebookPath();
  const md = fs.readFileSync(cbPath, 'utf8');
  const parsed = parseCodebookMarkdown(md);
  assert.strictEqual(parsed.length, 10, `Expected 10 codebook entries in CODEBOOK.md, found ${parsed.length}`);
  assert.strictEqual(radix.CODEBOOK.length, parsed.length, 'Codebook length mismatch');

  for (let i = 0; i < parsed.length; i++) {
    const p = parsed[i];
    const e = radix.CODEBOOK[i];
    assert.strictEqual(e.order, p.order, `Order mismatch at index ${i}`);
    assert.strictEqual(e.name, p.name, `Name mismatch at index ${i}: ${e.name} vs ${p.name}`);
    assert.strictEqual(e.foldTarget, p.foldTarget, `Fold target mismatch for ${e.name}: ${e.foldTarget} vs ${p.foldTarget}`);
    assert.strictEqual(e.isRoot, p.isRoot, `isRoot mismatch for ${e.name}`);
    assert.strictEqual(e.neverDigit, p.neverDigit, `neverDigit mismatch for ${e.name}`);
  }
  return {
    entriesChecked: parsed.length,
    outcomesOrder: parsed.map((p) => p.name),
  };
});

runTest('P2', 'Duplicate episodes: identical copies deduplicated; non-identical copies refused', () => {
  const base = generateSyntheticData({
    episodes: 5,
    challengesPerEpisode: 2,
    seed: 6001,
  });

  // Identical duplicate across two files -> accepted and deduplicated
  const dupIdentical = {
    series: base.firstCollection.series,
    episodes: [JSON.parse(JSON.stringify(base.firstCollection.episodes[0]))],
  };
  const merged = radix.mergeCollections([base.firstCollection, dupIdentical]);
  assert.strictEqual(merged.episodes.length, 5, 'Identical duplicate must be used once');
  assert.strictEqual(merged.duplicateIdenticalCount, 1);

  // Non-identical duplicate -> MUST throw
  const dupModified = JSON.parse(JSON.stringify(dupIdentical));
  const firstJoker = dupModified.episodes[0].jokers[0];
  const origVal = dupModified.episodes[0].challenges[0].results[firstJoker].result;
  dupModified.episodes[0].challenges[0].results[firstJoker].result = origVal === 'lost' ? 'safe' : 'lost';

  let refused = false;
  try {
    radix.mergeCollections([base.firstCollection, dupModified]);
  } catch (e) {
    refused = /Conflicting duplicate episode/i.test(e.message);
  }
  assert.strictEqual(refused, true, 'Non-identical duplicate episode must be refused');

  return {
    identicalDeduplicatedCount: merged.episodes.length,
    conflictingDuplicateRefused: refused,
  };
});

runTest('P3', 'Specific agreement & unweighted kappa checked against hand-computed 2x2 tables', () => {
  // Table A: n_ii=40, n_jj=40, n_ij=10, n_ji=10
  // SA_i = 80/100 = 0.80, SA_j = 80/100 = 0.80, po = 0.80, pe = 0.50, kappa = 0.60
  const tA = radix.computeSpecificAgreementAndKappa(40, 40, 10, 10);
  assert.ok(Math.abs(tA.saI - 0.8) < 1e-12);
  assert.ok(Math.abs(tA.saJ - 0.8) < 1e-12);
  assert.ok(Math.abs(tA.kappa - 0.6) < 1e-12);

  // Table B (prevalence paradox): n_ii=10, n_jj=988, n_ij=1, n_ji=1
  // SA_i = 20/22 = 10/11, SA_j = 1976/1978 = 988/989
  const tB = radix.computeSpecificAgreementAndKappa(10, 988, 1, 1);
  assert.ok(Math.abs(tB.saI - 20 / 22) < 1e-12);
  assert.ok(Math.abs(tB.saJ - 1976 / 1978) < 1e-12);
  assert.strictEqual(tB.countIEither, 12);
  assert.strictEqual(tB.countJEither, 990);

  // Table C (asymmetric blur): n_ii=30, n_jj=5, n_ij=5, n_ji=5
  // SA_i = 60/70 = 6/7, SA_j = 10/20 = 0.5
  const tC = radix.computeSpecificAgreementAndKappa(30, 5, 5, 5);
  assert.ok(Math.abs(tC.saI - 60 / 70) < 1e-12);
  assert.ok(Math.abs(tC.saJ - 0.5) < 1e-12);

  // Table D (perfect agreement): n_ii=25, n_jj=25, n_ij=0, n_ji=0
  const tD = radix.computeSpecificAgreementAndKappa(25, 25, 0, 0);
  assert.strictEqual(tD.saI, 1);
  assert.strictEqual(tD.saJ, 1);
  assert.strictEqual(tD.kappa, 1);

  return {
    tableA: { saI: tA.saI, saJ: tA.saJ, kappa: Number(tA.kappa.toFixed(6)) },
    tableB: { saI: Number(tB.saI.toFixed(6)), saJ: Number(tB.saJ.toFixed(6)), kappa: Number(tB.kappa.toFixed(6)) },
    tableC: { saI: Number(tC.saI.toFixed(6)), saJ: tC.saJ },
    tableD: { saI: tD.saI, saJ: tD.saJ, kappa: tD.kappa },
  };
});

runTest('P4', 'Derived safe, British Invasion keying, unmatched episodes & unmatched rows', () => {
  const data = generateSyntheticData({
    episodes: 20,
    challengesPerEpisode: 3,
    outcomeFrequencies: { lost: 0.4, safe: 0.6 },
    defaultFormat: 'single_loser',
    recollectionFraction: 1.0,
    unmatchedEpisodes: 2,
    mismatchedNameRows: 3,
    seed: 7007,
  });

  // Set episode 0 title to British Invasion with null season/episode
  data.firstCollection.episodes[0].season = null;
  data.firstCollection.episodes[0].episode = null;
  data.firstCollection.episodes[0].title = 'British Invasion';
  data.recollection.episodes[0].season = null;
  data.recollection.episodes[0].episode = null;
  data.recollection.episodes[0].title = 'British Invasion';

  assert.strictEqual(radix.getEpisodeKey(data.firstCollection.episodes[0]), 'title:British Invasion');

  // In episode 1, challenge 1 (`single_loser`): set Joker 0 = lost, Joker 1 = not_stated -> must derive `safe` in BOTH collections
  const j0 = data.firstCollection.episodes[1].jokers[0];
  const j1 = data.firstCollection.episodes[1].jokers[1];
  data.firstCollection.episodes[1].challenges[0].results[j0].result = 'lost';
  data.firstCollection.episodes[1].challenges[0].results[j1].result = 'not_stated';
  data.recollection.episodes[1].challenges[0].results[j0].result = 'lost';
  data.recollection.episodes[1].challenges[0].results[j1].result = 'not_stated';

  const out = radix.runRadixPipeline(data.firstCollection, data.recollection, {
    bootstrapResamples: 50,
    skipStability: true,
  });
  const r = out.report;

  assert.strictEqual(r.step1.firstCollection.derivedSafeRows, 1, 'Expected 1 derived safe row in first collection');
  assert.strictEqual(r.step1.recollection.derivedSafeRows, 1, 'Expected 1 derived safe row in re-collection');
  assert.strictEqual(r.step2.matching.unmatchedEpisodeCount, 2, 'Expected 2 unmatched episodes');
  assert.strictEqual(r.step2.matching.unmatchedRowsFirstInMatchedEps, 3, 'Expected 3 unmatched rows in first collection');
  assert.strictEqual(r.step2.matching.unmatchedRowsRecolInMatchedEps, 3, 'Expected 3 unmatched rows in re-collection');

  return {
    britishInvasionKey: radix.getEpisodeKey(data.firstCollection.episodes[0]),
    derivedSafeFirst: r.step1.firstCollection.derivedSafeRows,
    derivedSafeRecol: r.step1.recollection.derivedSafeRows,
    unmatchedEpisodes: r.step2.matching.unmatchedEpisodeCount,
    unmatchedRowsKeyMismatchTotal: r.step2.matching.unmatchedRowsKeyMismatchTotal,
  };
});

runTest('P5', 'CLI end-to-end produces radix-report.json, radix-report.md, and results.jsonl with hashes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'radix-cli-test-'));
  const firstPath = path.join(tmpDir, 'first.json');
  const recolPath = path.join(tmpDir, 'recol.json');
  const outDir = path.join(tmpDir, 'out');

  const data = generateSyntheticData({
    episodes: 30,
    challengesPerEpisode: 3,
    outcomeFrequencies: { passed: 0.4, failed: 0.3, lost: 0.3 },
    recollectionFraction: 0.5,
    seed: 8008,
  });
  fs.writeFileSync(firstPath, JSON.stringify(data.firstCollection, null, 2), 'utf8');
  fs.writeFileSync(recolPath, JSON.stringify(data.recollection, null, 2), 'utf8');

  execFileSync(process.execPath, [
    path.join(__dirname, 'radix.js'),
    '--first', firstPath,
    '--recol', recolPath,
    '--out', outDir,
  ], { encoding: 'utf8' });

  const jsonPath = path.join(outDir, 'radix-report.json');
  const mdPath = path.join(outDir, 'radix-report.md');
  const jsonlPath = path.join(outDir, 'results.jsonl');

  assert.ok(fs.existsSync(jsonPath), 'radix-report.json missing');
  assert.ok(fs.existsSync(mdPath), 'radix-report.md missing');
  assert.ok(fs.existsSync(jsonlPath), 'results.jsonl missing');

  const parsedJson = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const parsedJsonl = JSON.parse(fs.readFileSync(jsonlPath, 'utf8').trim());
  const mdText = fs.readFileSync(mdPath, 'utf8');

  assert.strictEqual(parsedJsonl.code_sha256, parsedJson.provenance.codeSha256);
  assert.strictEqual(parsedJsonl.radix, parsedJson.step4.radix);
  assert.ok(mdText.includes(parsedJson.provenance.codeSha256), 'Markdown must contain code SHA-256');
  assert.ok(mdText.includes(`**Radix:** ${parsedJson.step4.radix}`), 'Markdown must contain radix');

  fs.rmSync(tmpDir, { recursive: true, force: true });

  return {
    radix: parsedJson.step4.radix,
    codeSha256Prefix: parsedJsonl.code_sha256.slice(0, 12),
    filesVerified: ['radix-report.json', 'radix-report.md', 'results.jsonl'],
  };
});

// ============================================================================
// Summary
// ============================================================================

const passedCount = results.filter((r) => r.passed).length;
const failedCount = results.length - passedCount;
console.log(`\nSummary: ${passedCount}/${results.length} passed, ${failedCount} failed.`);

const jsonOutFlagIdx = process.argv.indexOf('--json-out');
if (jsonOutFlagIdx !== -1 && process.argv[jsonOutFlagIdx + 1]) {
  fs.writeFileSync(
    process.argv[jsonOutFlagIdx + 1],
    JSON.stringify({ passedCount, failedCount, totalCount: results.length, results }, null, 2) + '\n',
    'utf8'
  );
}

if (failedCount > 0) {
  process.exit(1);
}
