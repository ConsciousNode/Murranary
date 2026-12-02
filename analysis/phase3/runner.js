#!/usr/bin/env node
'use strict';

/**
 * Phase 3 — Tape Runner (runner.js)
 *
 * Zero-dependency deterministic Node tool that verifies base-4 digit tapes
 * against the episode collection (Step 1), extracts episode challenge-count
 * shapes (Step 2), reads tapes into padded 4-digit words and registers
 * (Step 3), runs the mark-count argmax reduction (Step 4), and evaluates
 * every seat tape plus Shuffled and Random controls (seed 20261129).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ============================================================================
// Fixed Binding Constants (DO NOT TUNE)
// ============================================================================

const CONSTANTS = Object.freeze({
  SEED: 20261129,
  DIGIT_VALUES: Object.freeze({ R: 0, N: 1, S: 2, L: 3 }),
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
  MARK_DIGITS: Object.freeze([0, 3]),
  MASK_BITS: Object.freeze([8, 4, 2, 1]),
});

// ============================================================================
// Lifted Functions (from analysis/phase2b/pipeline.js, sha256 99ec7039...)
// ============================================================================

// LIFT: pipeline.js createRng, unchanged
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// LIFT: pipeline.js sha256, unchanged
function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

// LIFT: pipeline.js canonicalStringify, unchanged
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

// LIFT: pipeline.js getEpisodeKey, unchanged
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

// LIFT: pipeline.js mergeCollections, unchanged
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

// LIFT: pipeline.js applyDerivedSafe, unchanged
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

// LIFT: pipeline.js compareCodePoint, unchanged
function compareCodePoint(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

// LIFT: pipeline.js fisherYatesShuffle, unchanged
function fisherYatesShuffle(arr, rng) {
  for (let i = arr.length - 1; i >= 1; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

// LIFT: pipeline.js compareEpisodesAirOrder, unchanged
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

// LIFT: pipeline.js getSeasonLabel, unchanged
function getSeasonLabel(ep) {
  if (getEpisodeKey(ep) === 'BritishInvasion') return 'BritishInvasion';
  return String(ep.season);
}

// LIFT: pipeline.js mapOutcomeToDigit, unchanged
function mapOutcomeToDigit(outcome, rowLabel) {
  if (outcome === CONSTANTS.MISSING_OUTCOME) {
    return null;
  }
  if (Object.prototype.hasOwnProperty.call(CONSTANTS.OUTCOME_TO_DIGIT, outcome)) {
    return CONSTANTS.OUTCOME_TO_DIGIT[outcome];
  }
  throw new Error(`Disallowed or unknown outcome "${outcome}" at row ${rowLabel}.`);
}

// LIFT: pipeline.js validateSeatsConfig, unchanged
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

// LIFT: pipeline.js evaluateSeatEligibility, unchanged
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

// LIFT: pipeline.js codeEpisode, unchanged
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
// Step 1: Verify Tapes Against Collection
// ============================================================================

function verifyTapesAgainstCollection(rawEpisodes, seatsCfg, tapesReport) {
  validateSeatsConfig(seatsCfg);
  if (!tapesReport || !tapesReport.tapes || typeof tapesReport.tapes !== 'object') {
    throw new Error('tapes-report.json is missing a valid "tapes" object.');
  }

  const keptRaw = rawEpisodes.slice().sort(compareEpisodesAirOrder);
  const codedEpisodes = keptRaw.map((ep) => codeEpisode(ep, seatsCfg));
  const eligibleEpisodes = codedEpisodes.filter((e) => e.eligibility.eligible);

  const verifiedTapes = {};
  for (let sIdx = 0; sIdx < seatsCfg.seats.length; sIdx++) {
    const seat = seatsCfg.seats[sIdx];
    const digitChars = [];
    for (const ep of eligibleEpisodes) {
      for (const ch of ep.challenges) {
        const d = ch.word[sIdx];
        if (d !== null) {
          digitChars.push(String(CONSTANTS.DIGIT_VALUES[d]));
        }
      }
    }
    const expectedDigitString = digitChars.join('');
    const expectedSha256 = sha256(expectedDigitString);

    const entry = tapesReport.tapes[seat];
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Tape verification failed for seat "${seat}": missing entry in tapes-report.json.`);
    }
    if (entry.digit_string !== expectedDigitString) {
      throw new Error(
        `Tape verification failed for seat "${seat}": digit_string mismatch ` +
          `(report length ${typeof entry.digit_string === 'string' ? entry.digit_string.length : 'invalid'}, ` +
          `recomputed length ${expectedDigitString.length}).`
      );
    }
    if (entry.digit_string_sha256 !== expectedSha256) {
      throw new Error(
        `Tape verification failed for seat "${seat}": digit_string_sha256 mismatch ` +
          `(report ${entry.digit_string_sha256}, recomputed ${expectedSha256}).`
      );
    }

    verifiedTapes[seat] = {
      digit_string: expectedDigitString,
      digit_string_sha256: expectedSha256,
      length: expectedDigitString.length,
    };
  }

  return {
    eligibleEpisodes,
    verifiedTapes,
  };
}

// ============================================================================
// Step 2: Shapes
// ============================================================================

function extractShapes(eligibleEpisodes) {
  const shapes = [];
  const shapeEpisodes = [];
  let totalWords = 0;
  for (const ep of eligibleEpisodes) {
    const n = ep.challenges.length;
    shapes.push(n);
    shapeEpisodes.push({
      episodeKey: ep.episodeKey,
      challenges: n,
    });
    totalWords += n;
  }
  return {
    shapes,
    shapeEpisodes,
    totalWords,
  };
}

// ============================================================================
// Step 3: Read a Tape
// ============================================================================

function padTape(tapeString) {
  if (typeof tapeString !== 'string' || !/^[0-3]*$/.test(tapeString)) {
    throw new Error('Tape string must contain only characters 0-3.');
  }
  const rem = tapeString.length % 4;
  const padZeros = rem === 0 ? 0 : 4 - rem;
  const padded = '0'.repeat(padZeros) + tapeString;
  return {
    padZeros,
    padded,
  };
}

function splitIntoWords(paddedTape) {
  if (paddedTape.length % 4 !== 0) {
    throw new Error(`Padded tape length (${paddedTape.length}) is not a multiple of 4.`);
  }
  const words = [];
  for (let i = 0; i < paddedTape.length; i += 4) {
    words.push([
      paddedTape.charCodeAt(i) - 48,
      paddedTape.charCodeAt(i + 1) - 48,
      paddedTape.charCodeAt(i + 2) - 48,
      paddedTape.charCodeAt(i + 3) - 48,
    ]);
  }
  return words;
}

function partitionIntoRegisters(words, shapes) {
  const registers = [];
  let cursor = 0;
  for (let k = 0; k < shapes.length && cursor < words.length; k++) {
    const expected = shapes[k];
    if (!Number.isInteger(expected) || expected < 0) {
      throw new Error(`Invalid shape value at index ${k}: ${expected}`);
    }
    const slice = words.slice(cursor, cursor + expected);
    registers.push({
      index: k,
      expected_words: expected,
      actual_words: slice.length,
      partial: slice.length < expected,
      words: slice,
    });
    cursor += slice.length;
  }
  const unusedWords = words.length - cursor;
  return {
    registers,
    unusedWords,
  };
}

// ============================================================================
// Step 4: Run (REDUCE)
// ============================================================================

function reduceRegister(words) {
  const counts = [0, 0, 0, 0];
  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    for (let p = 0; p < 4; p++) {
      const d = word[p];
      if (d === 0 || d === 3) {
        counts[p]++;
      }
    }
  }

  let maxCount = 0;
  for (let p = 0; p < 4; p++) {
    if (counts[p] > maxCount) maxCount = counts[p];
  }

  let mask = 0;
  for (let p = 0; p < 4; p++) {
    if (counts[p] === maxCount) {
      mask |= CONSTANTS.MASK_BITS[p];
    }
  }
  return mask;
}

function maskToBase4(mask) {
  if (!Number.isInteger(mask) || mask < 0 || mask > 15) {
    throw new Error(`Mask must be an integer in [0, 15], got ${mask}.`);
  }
  const high = Math.floor(mask / 4);
  const low = mask % 4;
  return String(high) + String(low);
}

function runTape(tapeString, shapes, seatOrder) {
  const { padZeros, padded } = padTape(tapeString);
  const words = splitIntoWords(padded);
  const { registers, unusedWords } = partitionIntoRegisters(words, shapes);

  const masks = [];
  const maskDigits = [];
  const positionCounts = [0, 0, 0, 0];
  let multiBitMaskCount = 0;

  for (let r = 0; r < registers.length; r++) {
    const mask = reduceRegister(registers[r].words);
    masks.push(mask);
    maskDigits.push(maskToBase4(mask));

    let bits = 0;
    for (let p = 0; p < 4; p++) {
      if ((mask & CONSTANTS.MASK_BITS[p]) !== 0) {
        positionCounts[p]++;
        bits++;
      }
    }
    if (bits > 1) {
      multiBitMaskCount++;
    }
  }

  const outputDigitString = maskDigits.join('');
  const result = {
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
    output_digit_string: outputDigitString,
    output_digit_string_sha256: sha256(outputDigitString),
  };

  if (Array.isArray(seatOrder) && seatOrder.length === 4) {
    const bySeat = {};
    for (let p = 0; p < 4; p++) {
      bySeat[seatOrder[p]] = positionCounts[p];
    }
    result.position_counts_by_seat = bySeat;
  }

  return result;
}

// ============================================================================
// Controls (Fresh Seed 20261129 Each)
// ============================================================================

function buildShuffledControl(focalTape) {
  const rng = createRng(CONSTANTS.SEED);
  const chars = focalTape.split('');
  fisherYatesShuffle(chars, rng);
  return chars.join('');
}

function buildRandomControl(length) {
  const rng = createRng(CONSTANTS.SEED);
  const chars = new Array(length);
  for (let i = 0; i < length; i++) {
    chars[i] = String(Math.floor(rng() * 4));
  }
  return chars.join('');
}

// ============================================================================
// Full Runner & Markdown Renderer
// ============================================================================

function runAll(rawEpisodes, seatsCfg, tapesReport) {
  const { eligibleEpisodes, verifiedTapes } = verifyTapesAgainstCollection(
    rawEpisodes,
    seatsCfg,
    tapesReport
  );
  const shapeInfo = extractShapes(eligibleEpisodes);

  const seatResults = {};
  for (const seat of seatsCfg.seats) {
    const v = verifiedTapes[seat];
    const run = runTape(v.digit_string, shapeInfo.shapes, seatsCfg.seats);
    seatResults[seat] = {
      input_length: v.length,
      input_digit_string_sha256: v.digit_string_sha256,
      ...run,
    };
  }

  const focalTape = verifiedTapes[seatsCfg.focal].digit_string;
  const shuffledTape = buildShuffledControl(focalTape);
  const randomTape = buildRandomControl(focalTape.length);

  const controls = {
    shuffled: {
      source_seat: seatsCfg.focal,
      seed: CONSTANTS.SEED,
      input_length: shuffledTape.length,
      input_digit_string_sha256: sha256(shuffledTape),
      ...runTape(shuffledTape, shapeInfo.shapes, seatsCfg.seats),
    },
    random: {
      length_source_seat: seatsCfg.focal,
      seed: CONSTANTS.SEED,
      input_length: randomTape.length,
      input_digit_string_sha256: sha256(randomTape),
      ...runTape(randomTape, shapeInfo.shapes, seatsCfg.seats),
    },
  };

  const report = {
    schemaVersion: 'phase3-tape-runner-v1',
    seed: CONSTANTS.SEED,
    seats_config: seatsCfg,
    verification: {
      passed: true,
      eligible_episodes: eligibleEpisodes.length,
      verified_seats: seatsCfg.seats.slice(),
    },
    shapes_count: shapeInfo.shapes.length,
    total_shape_words: shapeInfo.totalWords,
    shapes: shapeInfo.shapes,
    shape_episodes: shapeInfo.shapeEpisodes,
    seat_tapes: seatResults,
    controls,
  };

  const reportJson = JSON.stringify(report, null, 2) + '\n';
  const reportMarkdown = renderRunMarkdown(report);
  return {
    report,
    reportJson,
    reportMarkdown,
  };
}

function renderRunMarkdown(report) {
  const seats = report.seats_config.seats;
  const lines = [];
  lines.push('# Phase 3 Tape Runner Report');
  lines.push('');
  lines.push(`- **Schema version:** \`${report.schemaVersion}\``);
  lines.push(`- **Verification passed:** ${report.verification.passed ? 'yes' : 'no'}`);
  lines.push(`- **Seat-eligible episodes (shapes count):** ${report.shapes_count}`);
  lines.push(`- **Total shape words (sum of n_k):** ${report.total_shape_words}`);
  lines.push(`- **Seats order (positions 1–4):** ${seats.map((s, idx) => `${idx + 1}=\`${s}\``).join(', ')}`);
  lines.push(`- **Focal seat (controls source):** \`${report.seats_config.focal}\``);
  lines.push(`- **Control RNG seed:** ${report.seed}`);
  lines.push('');

  lines.push('## Shapes');
  lines.push('');
  lines.push(`\`[${report.shapes.join(', ')}]\``);
  lines.push('');

  lines.push('## Tape Run Summary');
  lines.push('');
  const posHeaders = seats.map((s, idx) => `Pos ${idx + 1} (${s})`).join(' | ');
  lines.push(
    `| Tape | Input Len | Pad 0s | Words | Registers | Partial Last | Unused Words | ${posHeaders} | Multi-Bit Masks | Output SHA-256 |`
  );
  lines.push(
    `|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---|`
  );

  const rows = [];
  for (const seat of seats) {
    rows.push({ label: `Seat \`${seat}\``, data: report.seat_tapes[seat] });
  }
  rows.push({ label: 'Control: Shuffled', data: report.controls.shuffled });
  rows.push({ label: 'Control: Random', data: report.controls.random });

  for (const row of rows) {
    const d = row.data;
    const posCells = d.position_counts.join(' | ');
    lines.push(
      `| ${row.label} | ${d.original_length} | ${d.pad_zeros} | ${d.word_count} | ${d.registers_run} | ${d.partial_last_register ? 'yes' : 'no'} | ${d.unused_words} | ${posCells} | ${d.multi_bit_mask_count} | \`${d.output_digit_string_sha256}\` |`
    );
  }
  lines.push('');

  lines.push('## Output Digit Strings');
  lines.push('');
  for (const row of rows) {
    const d = row.data;
    lines.push(`- **${row.label}** (length ${d.output_digit_string.length}, sha256 \`${d.output_digit_string_sha256}\`): \`${d.output_digit_string}\``);
  }
  lines.push('');

  return lines.join('\n');
}

// ============================================================================
// CLI Entrypoint
// ============================================================================

function parseCliArgs(argv) {
  const args = {
    collections: [],
    seats: null,
    tapesReport: null,
    outDir: '.',
    help: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--collection' || a === '--input') && i + 1 < argv.length) {
      args.collections.push(argv[++i]);
    } else if (a === '--seats' && i + 1 < argv.length) {
      args.seats = argv[++i];
    } else if ((a === '--tapes-report' || a === '--tapes') && i + 1 < argv.length) {
      args.tapesReport = argv[++i];
    } else if (a === '--out' && i + 1 < argv.length) {
      args.outDir = argv[++i];
    } else if (a === '--help' || a === '-h') {
      args.help = true;
    } else {
      throw new Error(`Unknown or incomplete CLI argument: ${a}`);
    }
  }
  return args;
}

function main() {
  const args = parseCliArgs(process.argv);
  if (args.help || args.collections.length === 0 || !args.seats || !args.tapesReport) {
    console.log(
      'Usage: node runner.js --collection <results.json> [--collection ...] ' +
        '--seats <seats.json> --tapes-report <tapes-report.json> [--out <dir>]'
    );
    process.exit(args.help ? 0 : 1);
  }

  const inputSha256s = {};
  const collections = [];
  for (const fp of args.collections) {
    const raw = fs.readFileSync(fp, 'utf8');
    const base = path.basename(fp);
    const key = Object.prototype.hasOwnProperty.call(inputSha256s, base) ? fp : base;
    inputSha256s[key] = sha256(raw);
    collections.push(JSON.parse(raw));
  }
  const merged = mergeCollections(collections);

  const seatsRaw = fs.readFileSync(args.seats, 'utf8');
  inputSha256s[path.basename(args.seats)] = sha256(seatsRaw);
  const seatsCfg = JSON.parse(seatsRaw);

  const tapesRaw = fs.readFileSync(args.tapesReport, 'utf8');
  inputSha256s[path.basename(args.tapesReport)] = sha256(tapesRaw);
  const tapesReport = JSON.parse(tapesRaw);

  const codeSha256 = sha256(fs.readFileSync(__filename, 'utf8'));
  const result = runAll(merged.episodes, seatsCfg, tapesReport);

  fs.mkdirSync(args.outDir, { recursive: true });
  fs.writeFileSync(path.join(args.outDir, 'run-report.json'), result.reportJson, 'utf8');
  fs.writeFileSync(path.join(args.outDir, 'run-report.md'), result.reportMarkdown, 'utf8');

  const outputSha256s = {};
  for (const seat of seatsCfg.seats) {
    outputSha256s[seat] = result.report.seat_tapes[seat].output_digit_string_sha256;
  }
  outputSha256s.control_shuffled = result.report.controls.shuffled.output_digit_string_sha256;
  outputSha256s.control_random = result.report.controls.random.output_digit_string_sha256;

  const jsonlRecord = {
    schemaVersion: result.report.schemaVersion,
    code_sha256: codeSha256,
    input_sha256s: inputSha256s,
    run_report_sha256: sha256(result.reportJson),
    focal_seat: seatsCfg.focal,
    shapes_count: result.report.shapes_count,
    total_shape_words: result.report.total_shape_words,
    output_sha256s: outputSha256s,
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
  compareCodePoint,
  fisherYatesShuffle,
  compareEpisodesAirOrder,
  getSeasonLabel,
  mapOutcomeToDigit,
  validateSeatsConfig,
  evaluateSeatEligibility,
  codeEpisode,
  verifyTapesAgainstCollection,
  extractShapes,
  padTape,
  splitIntoWords,
  partitionIntoRegisters,
  reduceRegister,
  maskToBase4,
  runTape,
  buildShuffledControl,
  buildRandomControl,
  runAll,
  renderRunMarkdown,
  parseCliArgs,
};
