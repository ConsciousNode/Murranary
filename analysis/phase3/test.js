#!/usr/bin/env node
'use strict';

/**
 * Phase 3 — Synthetic Test Suite (test.js)
 *
 * Zero-dependency test suite exercising all 10 binding requirements on
 * synthetic data only.
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const EXPECTED_PIPELINE_SHA256 =
  '99ec7039d55521b614a1f8cfa1498300f3446a425323e667a973aef9c8f79aff';

function sha256File(fp) {
  return crypto.createHash('sha256').update(fs.readFileSync(fp, 'utf8'), 'utf8').digest('hex');
}

function sha256Str(s) {
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex');
}

function resolveAttachment(cliFlag, envVar, filename) {
  const idx = process.argv.indexOf(cliFlag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return path.resolve(process.argv[idx + 1]);
  }
  if (process.env[envVar]) {
    return path.resolve(process.env[envVar]);
  }
  const candidates = [
    path.resolve(__dirname, '..', 'workspace_src', filename),
    path.resolve(__dirname, '..', 'phase2b', filename),
    path.resolve(__dirname, '..', 'analysis', 'phase2b', filename),
    path.resolve(__dirname, filename),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(`Could not locate ${filename}. Pass ${cliFlag} <path> or set ${envVar}.`);
}

function extractFunctionBody(source, name) {
  const regex = new RegExp(`^function\\s+${name}\\s*\\(`, 'm');
  const match = regex.exec(source);
  if (!match) {
    throw new Error(`Function "${name}" not found in source.`);
  }
  const start = match.index;
  let i = source.indexOf('{', start);
  if (i === -1) throw new Error(`Opening brace not found for "${name}".`);
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  for (; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '`') inTemplate = false;
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function "${name}".`);
}

function stripCommentsAndStrings(source) {
  let out = '';
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += '\n';
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '`') inTemplate = false;
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      out += "''";
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += '""';
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      out += '``';
      continue;
    }
    out += ch;
  }
  return out;
}

function extractDeclaredFunctionNames(source) {
  const cleaned = stripCommentsAndStrings(source);
  const names = new Set();
  let m;
  const fnDecl = /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
  while ((m = fnDecl.exec(cleaned)) !== null) {
    names.add(m[1]);
  }
  const arrowOrExpr =
    /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][A-Za-z0-9_$]*\s*=>)/g;
  while ((m = arrowOrExpr.exec(cleaned)) !== null) {
    names.add(m[1]);
  }
  return names;
}

function extractRequireTargets(source) {
  const targets = [];
  const reqRe = /\brequire\s*\(\s*(['"`])([^'"`]+)\1\s*\)/g;
  let m;
  while ((m = reqRe.exec(source)) !== null) {
    targets.push(m[2]);
  }
  return targets;
}

function checkIndependence(mainPath, recomputePath) {
  const mainSrc = fs.readFileSync(mainPath, 'utf8');
  const recompSrc = fs.readFileSync(recomputePath, 'utf8');

  const mainReqs = extractRequireTargets(mainSrc);
  const recompReqs = extractRequireTargets(recompSrc);

  const mainBase = path.basename(mainPath, '.js');
  const recompBase = path.basename(recomputePath, '.js');

  const forbiddenMainReqs = mainReqs.filter(
    (t) => t.includes(recompBase) || t.startsWith('.') || t.startsWith('/')
  );
  const forbiddenRecompReqs = recompReqs.filter(
    (t) => t.includes(mainBase) || t.startsWith('.') || t.startsWith('/')
  );

  const mainFns = extractDeclaredFunctionNames(mainSrc);
  const recompFns = extractDeclaredFunctionNames(recompSrc);

  const disallowedShared = [];
  for (const fn of recompFns) {
    if (mainFns.has(fn) && fn !== 'createRng') {
      disallowedShared.push(fn);
    }
  }
  disallowedShared.sort();

  const ok =
    forbiddenMainReqs.length === 0 &&
    forbiddenRecompReqs.length === 0 &&
    disallowedShared.length === 0;

  return {
    ok,
    forbiddenMainReqs,
    forbiddenRecompReqs,
    disallowedShared,
    mainFunctionCount: mainFns.size,
    recomputeFunctionCount: recompFns.size,
  };
}

/**
 * Shared Step 3 & Step 4 test assertions used by Tests 4, 5, 6 and by Test 8
 * (positive controls / mutants) so every mutant is caught by the exact same checks.
 */
function assertStep3And4Suite(engineFn) {
  // From Test 4: Padding and words
  // "123" -> "0123" -> 1 word (0,1,2,3): pos 1 has 0 (mark), pos 4 has 3 (mark) -> mask 8|1 = 9 -> "21"
  const r1 = engineFn('123', [1]);
  assert.strictEqual(r1.pad_zeros, 1, 'len 3 should pad 1 zero');
  assert.strictEqual(r1.padded_length, 4, 'len 3 padded length should be 4');
  assert.strictEqual(r1.word_count, 1, 'len 3 should produce 1 word');
  assert.deepStrictEqual(r1.masks, [9], '"123" front-padded to "0123" must yield mask 9 (pos 1 and 4)');
  assert.strictEqual(r1.output_digit_string, '21');

  // "01230123" -> 2 words, no padding
  const r2 = engineFn('01230123', [2]);
  assert.strictEqual(r2.pad_zeros, 0, 'len 8 should pad 0 zeros');
  assert.strictEqual(r2.padded_length, 8);
  assert.strictEqual(r2.word_count, 2);
  assert.deepStrictEqual(r2.masks, [9]);

  // Length-5 tape "12312" -> front-padded to "00012312" -> words [0,0,0,1] and [2,3,1,2]
  // Counts: pos1=1(0), pos2=2(0,3), pos3=1(0), pos4=0 -> sole winner pos 2 -> mask 4 -> "10"
  const r3 = engineFn('12312', [2]);
  assert.strictEqual(r3.pad_zeros, 3, 'len 5 should pad 3 leading zeros');
  assert.strictEqual(r3.padded_length, 8);
  assert.strictEqual(r3.word_count, 2);
  assert.deepStrictEqual(r3.masks, [4], 'len 5 "12312" front-padded to "00012312" must give mask 4');

  // From Test 5: REDUCE by hand
  // 5a. Single winner (pos 1 = 2 marks from 0 and 3, others = 0) -> mask 8 ("20")
  const hSingle = engineFn('01113222', [2]);
  assert.deepStrictEqual(hSingle.masks, [8], 'single winner pos 1 must yield mask 8');
  assert.deepStrictEqual(hSingle.mask_digits, ['20']);
  assert.strictEqual(hSingle.multi_bit_mask_count, 0);
  assert.deepStrictEqual(hSingle.position_counts, [1, 0, 0, 0]);

  // 5b. Two-way tie (pos 2 = 0, pos 4 = 3) -> mask 5 ("11")
  const hTie = engineFn('1013', [1]);
  assert.deepStrictEqual(hTie.masks, [5], 'two-way tie pos 2 & 4 must yield mask 5');
  assert.deepStrictEqual(hTie.mask_digits, ['11']);
  assert.strictEqual(hTie.multi_bit_mask_count, 1);
  assert.deepStrictEqual(hTie.position_counts, [0, 1, 0, 1]);

  // 5c. All four tied at zero marks -> mask 15 ("33")
  const hZero = engineFn('12122121', [2]);
  assert.deepStrictEqual(hZero.masks, [15], 'all zero marks must yield mask 15');
  assert.deepStrictEqual(hZero.mask_digits, ['33']);
  assert.strictEqual(hZero.multi_bit_mask_count, 1);
  assert.deepStrictEqual(hZero.position_counts, [1, 1, 1, 1]);

  // 5d. 0 and 3 both counting (pos 1 has 0, pos 3 has 3 -> tie mask 10 -> "22")
  const hBoth = engineFn('0132', [1]);
  assert.deepStrictEqual(hBoth.masks, [10], '0 and 3 must both count as marks (mask 10)');
  assert.deepStrictEqual(hBoth.mask_digits, ['22']);

  // 5e. 1 and 2 not counting (pos 1 has 0; pos 2,3,4 have only 1 and 2 -> pos 1 wins, mask 8)
  const hNo12 = engineFn('01211212', [2]);
  assert.deepStrictEqual(hNo12.masks, [8], '1 and 2 must not count as marks');

  // 5f. Partial last register: 5 words with shapes [3, 4] -> 2 registers, last has 2 words and still runs
  // Reg 0 (3 words): "0111", "0111", "1110" -> counts [2,0,0,1] -> mask 8 ("20")
  // Reg 1 (2 words, partial): "1311", "1011" -> counts [0,2,0,0] -> mask 4 ("10")
  const hPartial = engineFn('01110111111013111011', [3, 4]);
  assert.strictEqual(hPartial.registers_run, 2, 'partial last register must still run');
  assert.strictEqual(hPartial.partial_last_register, true);
  assert.strictEqual(hPartial.unused_words, 0);
  assert.deepStrictEqual(hPartial.masks, [8, 4]);
  assert.strictEqual(hPartial.output_digit_string, '2010');

  // 5g. Shapes run out first: 5 words with shapes [2, 1] -> 2 unused words
  const hUnused = engineFn('01110111111013111011', [2, 1]);
  assert.strictEqual(hUnused.registers_run, 2);
  assert.strictEqual(hUnused.unused_words, 2);
}

function makeMutantOnly3(runner) {
  return function runTapeMutantOnly3(tapeString, shapes) {
    const { padZeros, padded } = runner.padTape(tapeString);
    const words = runner.splitIntoWords(padded);
    const { registers, unusedWords } = runner.partitionIntoRegisters(words, shapes);
    const masks = [];
    const maskDigits = [];
    const positionCounts = [0, 0, 0, 0];
    let multiBitMaskCount = 0;
    for (const reg of registers) {
      const counts = [0, 0, 0, 0];
      for (const w of reg.words) {
        for (let p = 0; p < 4; p++) {
          if (w[p] === 3) counts[p]++; // MUTANT: only 3 counts, 0 ignored
        }
      }
      const maxC = Math.max(...counts);
      let mask = 0;
      for (let p = 0; p < 4; p++) {
        if (counts[p] === maxC) mask |= runner.CONSTANTS.MASK_BITS[p];
      }
      masks.push(mask);
      maskDigits.push(runner.maskToBase4(mask));
      let bits = 0;
      for (let p = 0; p < 4; p++) {
        if ((mask & runner.CONSTANTS.MASK_BITS[p]) !== 0) {
          positionCounts[p]++;
          bits++;
        }
      }
      if (bits > 1) multiBitMaskCount++;
    }
    const out = maskDigits.join('');
    return {
      original_length: tapeString.length,
      pad_zeros: padZeros,
      padded_length: padded.length,
      word_count: words.length,
      registers_run: registers.length,
      partial_last_register: registers.length > 0 ? registers[registers.length - 1].partial : false,
      unused_words: unusedWords,
      masks,
      mask_digits: maskDigits,
      position_counts: positionCounts,
      multi_bit_mask_count: multiBitMaskCount,
      output_digit_string: out,
      output_digit_string_sha256: runner.sha256(out),
    };
  };
}

function makeMutantPadEnd(runner) {
  return function runTapeMutantPadEnd(tapeString, shapes) {
    const rem = tapeString.length % 4;
    const padZeros = rem === 0 ? 0 : 4 - rem;
    const padded = tapeString + '0'.repeat(padZeros); // MUTANT: pads at the end
    const words = runner.splitIntoWords(padded);
    const { registers, unusedWords } = runner.partitionIntoRegisters(words, shapes);
    const masks = [];
    const maskDigits = [];
    const positionCounts = [0, 0, 0, 0];
    let multiBitMaskCount = 0;
    for (const reg of registers) {
      const mask = runner.reduceRegister(reg.words);
      masks.push(mask);
      maskDigits.push(runner.maskToBase4(mask));
      let bits = 0;
      for (let p = 0; p < 4; p++) {
        if ((mask & runner.CONSTANTS.MASK_BITS[p]) !== 0) {
          positionCounts[p]++;
          bits++;
        }
      }
      if (bits > 1) multiBitMaskCount++;
    }
    const out = maskDigits.join('');
    return {
      original_length: tapeString.length,
      pad_zeros: padZeros,
      padded_length: padded.length,
      word_count: words.length,
      registers_run: registers.length,
      partial_last_register: registers.length > 0 ? registers[registers.length - 1].partial : false,
      unused_words: unusedWords,
      masks,
      mask_digits: maskDigits,
      position_counts: positionCounts,
      multi_bit_mask_count: multiBitMaskCount,
      output_digit_string: out,
      output_digit_string_sha256: runner.sha256(out),
    };
  };
}

function makeMutantDropPartial(runner) {
  return function runTapeMutantDropPartial(tapeString, shapes) {
    const { padZeros, padded } = runner.padTape(tapeString);
    const words = runner.splitIntoWords(padded);
    const registers = [];
    let cursor = 0;
    for (let k = 0; k < shapes.length && cursor < words.length; k++) {
      const expected = shapes[k];
      const slice = words.slice(cursor, cursor + expected);
      if (slice.length < expected) break; // MUTANT: drops partial last register
      registers.push({ index: k, expected_words: expected, actual_words: slice.length, partial: false, words: slice });
      cursor += slice.length;
    }
    const unusedWords = words.length - cursor;
    const masks = [];
    const maskDigits = [];
    const positionCounts = [0, 0, 0, 0];
    let multiBitMaskCount = 0;
    for (const reg of registers) {
      const mask = runner.reduceRegister(reg.words);
      masks.push(mask);
      maskDigits.push(runner.maskToBase4(mask));
      let bits = 0;
      for (let p = 0; p < 4; p++) {
        if ((mask & runner.CONSTANTS.MASK_BITS[p]) !== 0) {
          positionCounts[p]++;
          bits++;
        }
      }
      if (bits > 1) multiBitMaskCount++;
    }
    const out = maskDigits.join('');
    return {
      original_length: tapeString.length,
      pad_zeros: padZeros,
      padded_length: padded.length,
      word_count: words.length,
      registers_run: registers.length,
      partial_last_register: false,
      unused_words: unusedWords,
      masks,
      mask_digits: maskDigits,
      position_counts: positionCounts,
      multi_bit_mask_count: multiBitMaskCount,
      output_digit_string: out,
      output_digit_string_sha256: runner.sha256(out),
    };
  };
}

function runAllTests() {
  const pipelinePath = resolveAttachment('--pipeline', 'PIPELINE_PATH', 'pipeline.js');
  const synthPath = resolveAttachment('--synth', 'SYNTH_PATH', 'synth.js');
  const runnerPath = path.join(__dirname, 'runner.js');
  const recomputePath = path.join(__dirname, 'recompute.js');

  const pipeline = require(pipelinePath);
  const synth = require(synthPath);
  const runner = require(runnerPath);
  const recompute = require(recomputePath);

  const summary = {
    pipeline_path: path.basename(pipelinePath),
    pipeline_sha256: sha256File(pipelinePath),
    runner_sha256: sha256File(runnerPath),
    recompute_sha256: sha256File(recomputePath),
    tests: [],
  };

  function runTest(id, name, fn) {
    const entry = { id, name, passed: false, details: {} };
    try {
      const details = fn() || {};
      entry.passed = true;
      entry.details = details;
      console.log(`PASS [${id}] ${name}`);
    } catch (err) {
      entry.passed = false;
      entry.error = err.message;
      console.error(`FAIL [${id}] ${name}: ${err.message}`);
      throw err;
    } finally {
      summary.tests.push(entry);
    }
  }

  // Generate shared synthetic fixture via synth.js + pipeline.js --mode explore & --mode tapes
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'phase3-test-'));
  try {
    const gen = synth.generatePhase2bData({
      episodes: 24,
      episodesPerSeason: 12,
      challengesPerEpisode: 4,
      includeBritishInvasion: true,
      ineligibleCount: 3,
      missingRate: 0.12,
      seed: 20261129,
    });

    // Vary challenge counts across episodes (2..4) while keeping missing marks and ineligible episodes
    for (let i = 0; i < gen.collection.episodes.length; i++) {
      const targetLen = 2 + (i % 3); // 2, 3, 4
      gen.collection.episodes[i].challenges = gen.collection.episodes[i].challenges.slice(0, targetLen);
    }

    const fixDir = path.join(tmpRoot, 'fixture');
    fs.mkdirSync(fixDir, { recursive: true });
    const colPath = path.join(fixDir, 'results.json');
    const halvesPath = path.join(fixDir, 'halves.json');
    const seatsPath = path.join(fixDir, 'seats.json');
    fs.writeFileSync(colPath, JSON.stringify(gen.collection, null, 2) + '\n', 'utf8');
    fs.writeFileSync(halvesPath, JSON.stringify(gen.halves, null, 2) + '\n', 'utf8');
    fs.writeFileSync(seatsPath, JSON.stringify(gen.seats, null, 2) + '\n', 'utf8');

    const p2Out = path.join(tmpRoot, 'p2out');
    fs.mkdirSync(p2Out, { recursive: true });

    execFileSync(process.execPath, [
      pipelinePath,
      '--mode', 'explore',
      '--collection', colPath,
      '--halves', halvesPath,
      '--sha-exploration', gen.shaExploration,
      '--sha-confirmation', gen.shaConfirmation,
      '--seats', seatsPath,
      '--out', p2Out,
    ]);

    execFileSync(process.execPath, [
      pipelinePath,
      '--mode', 'tapes',
      '--collection', colPath,
      '--halves', halvesPath,
      '--sha-exploration', gen.shaExploration,
      '--sha-confirmation', gen.shaConfirmation,
      '--seats', seatsPath,
      '--explore-report', path.join(p2Out, 'explore-report.json'),
      '--out', p2Out,
    ]);

    const tapesReportPath = path.join(p2Out, 'tapes-report.json');
    const tapesReport = JSON.parse(fs.readFileSync(tapesReportPath, 'utf8'));

    // =========================================================================
    // Test 1: Lifts
    // =========================================================================
    runTest(1, 'Lifts byte-identical to pipeline.js', () => {
      assert.strictEqual(
        sha256File(pipelinePath),
        EXPECTED_PIPELINE_SHA256,
        'Attached pipeline.js sha256 mismatch'
      );
      const pipelineSrc = fs.readFileSync(pipelinePath, 'utf8');
      const runnerSrc = fs.readFileSync(runnerPath, 'utf8');

      const liftRe = /^\/\/ LIFT:\s+(\S+)\s+([A-Za-z_$][A-Za-z0-9_$]*),\s+(unchanged|changed:.*)$/gm;
      const unchangedLifts = [];
      const changedLifts = [];
      let m;
      while ((m = liftRe.exec(runnerSrc)) !== null) {
        const [, sourceFile, fnName, status] = m;
        assert.strictEqual(sourceFile, 'pipeline.js', `Unexpected lift source: ${sourceFile}`);
        if (status === 'unchanged') {
          const runnerBody = extractFunctionBody(runnerSrc, fnName);
          const pipelineBody = extractFunctionBody(pipelineSrc, fnName);
          assert.strictEqual(
            runnerBody,
            pipelineBody,
            `Lifted function "${fnName}" is not byte-identical to pipeline.js`
          );
          unchangedLifts.push(fnName);
        } else {
          changedLifts.push({ fnName, status });
        }
      }
      assert.ok(unchangedLifts.length >= 14, `Expected at least 14 unchanged lifts, found ${unchangedLifts.length}`);
      return {
        unchanged_count: unchangedLifts.length,
        changed_count: changedLifts.length,
        unchanged_functions: unchangedLifts,
      };
    });

    // =========================================================================
    // Test 2: Tape verification
    // =========================================================================
    runTest(2, 'Tape verification (valid passes; changed/removed digit refused)', () => {
      const valid = runner.verifyTapesAgainstCollection(gen.collection.episodes, gen.seats, tapesReport);
      assert.strictEqual(valid.eligibleEpisodes.length, tapesReport.eligible_episodes);

      const seatA = gen.seats.seats[0];
      const seatB = gen.seats.seats[1];
      const seatC = gen.seats.seats[2];

      // 2a. One digit changed (without updating sha)
      const mutChanged1 = JSON.parse(JSON.stringify(tapesReport));
      const origB = mutChanged1.tapes[seatB].digit_string;
      const flippedDigit = origB[0] === '0' ? '1' : '0';
      mutChanged1.tapes[seatB].digit_string = flippedDigit + origB.slice(1);
      assert.throws(
        () => runner.verifyTapesAgainstCollection(gen.collection.episodes, gen.seats, mutChanged1),
        (err) => err.message.includes(seatB),
        'Changed digit must be refused naming the seat'
      );

      // 2b. One digit changed (even with recomputed sha in tampered report)
      const mutChanged2 = JSON.parse(JSON.stringify(mutChanged1));
      mutChanged2.tapes[seatB].digit_string_sha256 = sha256Str(mutChanged2.tapes[seatB].digit_string);
      assert.throws(
        () => runner.verifyTapesAgainstCollection(gen.collection.episodes, gen.seats, mutChanged2),
        (err) => err.message.includes(seatB),
        'Changed digit with matching tampered sha must still be refused naming the seat'
      );

      // 2c. One digit removed (without updating sha)
      const mutRemoved1 = JSON.parse(JSON.stringify(tapesReport));
      mutRemoved1.tapes[seatC].digit_string = mutRemoved1.tapes[seatC].digit_string.slice(0, -1);
      assert.throws(
        () => runner.verifyTapesAgainstCollection(gen.collection.episodes, gen.seats, mutRemoved1),
        (err) => err.message.includes(seatC),
        'Removed digit must be refused naming the seat'
      );

      // 2d. One digit removed (even with recomputed sha in tampered report)
      const mutRemoved2 = JSON.parse(JSON.stringify(mutRemoved1));
      mutRemoved2.tapes[seatC].digit_string_sha256 = sha256Str(mutRemoved2.tapes[seatC].digit_string);
      assert.throws(
        () => runner.verifyTapesAgainstCollection(gen.collection.episodes, gen.seats, mutRemoved2),
        (err) => err.message.includes(seatC),
        'Removed digit with matching tampered sha must still be refused naming the seat'
      );

      // 2e. Only sha256 tampered
      const mutShaOnly = JSON.parse(JSON.stringify(tapesReport));
      mutShaOnly.tapes[seatA].digit_string_sha256 = '0'.repeat(64);
      assert.throws(
        () => runner.verifyTapesAgainstCollection(gen.collection.episodes, gen.seats, mutShaOnly),
        (err) => err.message.includes(seatA),
        'Tampered sha256 must be refused naming the seat'
      );

      return {
        verified_seats: gen.seats.seats.length,
        eligible_episodes: valid.eligibleEpisodes.length,
        rejection_cases_checked: 5,
      };
    });

    // =========================================================================
    // Test 3: Shapes
    // =========================================================================
    runTest(3, 'Shapes match pipeline.js oracle (air order, ineligible excluded, missing counted)', () => {
      const { eligibleEpisodes } = runner.verifyTapesAgainstCollection(
        gen.collection.episodes,
        gen.seats,
        tapesReport
      );
      const { shapes, totalWords } = runner.extractShapes(eligibleEpisodes);

      // Oracle directly from pipeline.js
      const sorted = gen.collection.episodes.slice().sort(pipeline.compareEpisodesAirOrder);
      const oracleShapes = [];
      let ineligibleCount = 0;
      let challengesWithMissing = 0;
      for (const ep of sorted) {
        const elig = pipeline.evaluateSeatEligibility(ep, gen.seats);
        const coded = pipeline.codeEpisode(ep, gen.seats);
        assert.strictEqual(coded.eligibility.eligible, elig.eligible);
        if (!elig.eligible) {
          ineligibleCount++;
          continue;
        }
        oracleShapes.push(coded.challenges.length);
        for (const ch of coded.challenges) {
          if (ch.word.some((d) => d === null)) challengesWithMissing++;
        }
      }

      assert.ok(ineligibleCount >= 3, 'Fixture must include ineligible episodes');
      assert.ok(challengesWithMissing > 0, 'Fixture must include challenges with missing marks');
      assert.deepStrictEqual(shapes, oracleShapes);
      return {
        eligible_episodes: shapes.length,
        ineligible_episodes: ineligibleCount,
        challenges_with_missing_marks: challengesWithMissing,
        total_shape_words: totalWords,
      };
    });

    // =========================================================================
    // Test 4: Padding and words
    // =========================================================================
    runTest(4, 'Padding and words ("123", "01230123", length-5)', () => {
      const p1 = runner.padTape('123');
      assert.strictEqual(p1.padZeros, 1);
      assert.strictEqual(p1.padded, '0123');
      assert.deepStrictEqual(runner.splitIntoWords(p1.padded), [[0, 1, 2, 3]]);

      const p2 = runner.padTape('01230123');
      assert.strictEqual(p2.padZeros, 0);
      assert.strictEqual(p2.padded, '01230123');
      assert.deepStrictEqual(runner.splitIntoWords(p2.padded), [
        [0, 1, 2, 3],
        [0, 1, 2, 3],
      ]);

      const p3 = runner.padTape('12301');
      assert.strictEqual(p3.padZeros, 3);
      assert.strictEqual(p3.padded, '00012301');
      assert.deepStrictEqual(runner.splitIntoWords(p3.padded), [
        [0, 0, 0, 1],
        [2, 3, 0, 1],
      ]);

      return { cases_checked: 3 };
    });

    // =========================================================================
    // Test 5: REDUCE by hand
    // =========================================================================
    runTest(5, 'REDUCE by hand (single, 2-way tie, zero tie=15, 0&3 count, 1&2 ignored, partial last)', () => {
      assertStep3And4Suite((t, s) => runner.runTape(t, s));
      return { hand_cases_checked: 10 };
    });

    // =========================================================================
    // Test 6: Masks
    // =========================================================================
    runTest(6, 'Masks base-4 encoding (8->"20", 15->"33", 5->"11")', () => {
      assert.strictEqual(runner.maskToBase4(8), '20');
      assert.strictEqual(runner.maskToBase4(15), '33');
      assert.strictEqual(runner.maskToBase4(5), '11');

      assert.strictEqual(recompute.encodeMaskBase4(8), '20');
      assert.strictEqual(recompute.encodeMaskBase4(15), '33');
      assert.strictEqual(recompute.encodeMaskBase4(5), '11');
      return { checked: ['8->20', '15->33', '5->11'] };
    });

    // =========================================================================
    // Test 7: Controls
    // =========================================================================
    runTest(7, 'Controls (digit counts preserved, seed 20261129 reproducible, wrong seed caught)', () => {
      const focalSeat = gen.seats.focal;
      const focalTape = tapesReport.tapes[focalSeat].digit_string;
      assert.ok(focalTape.length > 20, 'Focal tape should be non-trivial length');

      const shuf1 = runner.buildShuffledControl(focalTape);
      const shuf2 = runner.buildShuffledControl(focalTape);
      assert.strictEqual(shuf1, shuf2, 'Shuffled control must be reproducible');
      assert.strictEqual(shuf1.length, focalTape.length);

      const countDigits = (s) => {
        const c = { '0': 0, '1': 0, '2': 0, '3': 0 };
        for (const ch of s) c[ch]++;
        return c;
      };
      assert.deepStrictEqual(
        countDigits(shuf1),
        countDigits(focalTape),
        'Shuffled tape must preserve exact focal digit counts'
      );

      // Verify against independent pipeline.createRng(20261129) + pipeline.fisherYatesShuffle
      const refShuf = pipeline.fisherYatesShuffle(focalTape.split(''), pipeline.createRng(20261129)).join('');
      assert.strictEqual(shuf1, refShuf, 'Shuffled control must match pipeline.js shuffle with seed 20261129');

      const rand1 = runner.buildRandomControl(focalTape.length);
      const rand2 = runner.buildRandomControl(focalTape.length);
      assert.strictEqual(rand1, rand2, 'Random control must be reproducible');
      assert.strictEqual(rand1.length, focalTape.length);

      const rngRef = pipeline.createRng(20261129);
      let refRand = '';
      for (let i = 0; i < focalTape.length; i++) refRand += String(Math.floor(rngRef() * 4));
      assert.strictEqual(rand1, refRand, 'Random control must match floor(rng()*4) with seed 20261129');

      // Wrong seed must be caught
      const wrongSeedShuf = pipeline
        .fisherYatesShuffle(focalTape.split(''), pipeline.createRng(20261130))
        .join('');
      assert.notStrictEqual(wrongSeedShuf, shuf1, 'Shuffle with wrong seed must differ and be caught');

      return {
        focal_tape_length: focalTape.length,
        seed: 20261129,
        wrong_seed_tested: 20261130,
      };
    });

    // =========================================================================
    // Test 8: Positive controls that must fail (mutants)
    // =========================================================================
    runTest(8, 'Positive controls (3 mutants caught by Tests 4-6)', () => {
      const mutants = [
        { name: 'only_3_counts', fn: makeMutantOnly3(runner) },
        { name: 'pad_at_end', fn: makeMutantPadEnd(runner) },
        { name: 'drop_partial_last', fn: makeMutantDropPartial(runner) },
      ];
      const caught = [];
      for (const mut of mutants) {
        let failedAsExpected = false;
        let reason = null;
        try {
          assertStep3And4Suite(mut.fn);
        } catch (err) {
          failedAsExpected = true;
          reason = err.message;
        }
        assert.strictEqual(
          failedAsExpected,
          true,
          `Mutant "${mut.name}" was NOT caught by the test suite!`
        );
        caught.push({ mutant: mut.name, caught_by: reason });
      }
      return { mutants_caught: caught.length, details: caught };
    });

    // =========================================================================
    // Test 9: Blind recompute & independence check
    // =========================================================================
    runTest(9, 'Blind recompute matches main tool exactly & independence check passes/catches copy', () => {
      const full = runner.runAll(gen.collection.episodes, gen.seats, tapesReport);
      const shapes = full.report.shapes;
      const fieldsToMatch = [
        'original_length',
        'pad_zeros',
        'padded_length',
        'word_count',
        'registers_run',
        'partial_last_register',
        'unused_words',
        'masks',
        'mask_digits',
        'position_counts',
        'multi_bit_mask_count',
        'output_digit_string',
        'output_digit_string_sha256',
      ];

      let tapesChecked = 0;
      for (const seat of gen.seats.seats) {
        const tapeStr = tapesReport.tapes[seat].digit_string;
        const mainRes = full.report.seat_tapes[seat];
        const blindRes = recompute.evaluateTape(tapeStr, shapes);
        for (const f of fieldsToMatch) {
          assert.deepStrictEqual(
            blindRes[f],
            mainRes[f],
            `Blind recompute mismatch on seat "${seat}" field "${f}"`
          );
        }
        tapesChecked++;
      }

      const focalTape = tapesReport.tapes[gen.seats.focal].digit_string;
      const controlPairs = [
        ['shuffled', runner.buildShuffledControl(focalTape), full.report.controls.shuffled],
        ['random', runner.buildRandomControl(focalTape.length), full.report.controls.random],
      ];
      for (const [label, tapeStr, mainRes] of controlPairs) {
        const blindRes = recompute.evaluateTape(tapeStr, shapes);
        for (const f of fieldsToMatch) {
          assert.deepStrictEqual(
            blindRes[f],
            mainRes[f],
            `Blind recompute mismatch on control "${label}" field "${f}"`
          );
        }
        tapesChecked++;
      }

      // Also verify recompute passes Step 3 & 4 unit suite
      assertStep3And4Suite(recompute.evaluateTape);

      // Mechanical independence check on real recompute.js
      const indep = checkIndependence(runnerPath, recomputePath);
      assert.strictEqual(
        indep.ok,
        true,
        `Independence check failed: shared=${indep.disallowedShared.join(',')}`
      );

      // Negative control: copy runner.js renamed to recompute.js MUST FAIL check
      const fakeRecompPath = path.join(tmpRoot, 'recompute.js');
      fs.copyFileSync(runnerPath, fakeRecompPath);
      const fakeIndep = checkIndependence(runnerPath, fakeRecompPath);
      assert.strictEqual(
        fakeIndep.ok,
        false,
        'Copy of runner.js renamed to recompute.js MUST fail independence check'
      );
      assert.ok(fakeIndep.disallowedShared.length > 0);

      return {
        tapes_checked: tapesChecked,
        runner_functions: indep.mainFunctionCount,
        recompute_functions: indep.recomputeFunctionCount,
        shared_disallowed_real: indep.disallowedShared.length,
        shared_disallowed_copy: fakeIndep.disallowedShared.length,
      };
    });

    // =========================================================================
    // Test 10: Determinism (including multi-file mergeCollections via CLI)
    // =========================================================================
    runTest(10, 'Determinism (two full CLI runs give byte-identical outputs)', () => {
      const mid = Math.floor(gen.collection.episodes.length / 2);
      const part1Path = path.join(fixDir, 'part1.json');
      const part2Path = path.join(fixDir, 'part2.json');
      fs.writeFileSync(
        part1Path,
        JSON.stringify({ series: gen.collection.series, episodes: gen.collection.episodes.slice(0, mid) }, null, 2) + '\n',
        'utf8'
      );
      fs.writeFileSync(
        part2Path,
        JSON.stringify({ series: gen.collection.series, episodes: gen.collection.episodes.slice(mid) }, null, 2) + '\n',
        'utf8'
      );

      const run1Dir = path.join(tmpRoot, 'run1');
      const run2Dir = path.join(tmpRoot, 'run2');

      for (const outDir of [run1Dir, run2Dir]) {
        execFileSync(process.execPath, [
          runnerPath,
          '--collection', part1Path,
          '--collection', part2Path,
          '--seats', seatsPath,
          '--tapes-report', tapesReportPath,
          '--out', outDir,
        ]);
      }

      const files = ['run-report.json', 'run-report.md', 'results.jsonl'];
      const hashes = {};
      for (const f of files) {
        const b1 = fs.readFileSync(path.join(run1Dir, f));
        const b2 = fs.readFileSync(path.join(run2Dir, f));
        assert.strictEqual(Buffer.compare(b1, b2), 0, `Output "${f}" is not byte-identical across runs`);
        hashes[f] = sha256File(path.join(run1Dir, f));
      }

      return {
        files_verified: files,
        sha256s: hashes,
      };
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  const jsonIdx = process.argv.indexOf('--json');
  if (jsonIdx !== -1 && jsonIdx + 1 < process.argv.length) {
    fs.writeFileSync(process.argv[jsonIdx + 1], JSON.stringify(summary, null, 2) + '\n', 'utf8');
  }

  console.log(`\nAll ${summary.tests.length} tests passed.`);
  return summary;
}

if (require.main === module) {
  runAllTests();
}

module.exports = {
  checkIndependence,
  assertStep3And4Suite,
  runAllTests,
};
