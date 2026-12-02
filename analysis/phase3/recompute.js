#!/usr/bin/env node
'use strict';

/**
 * Phase 3 — Independent Blind Recompute (recompute.js)
 *
 * Independently implements Steps 3 and 4 of the Phase 3 tape runner from a
 * base-4 digit string ('0'-'3') and a shapes list [n_1, n_2, ...].
 *
 * Zero dependencies, no require of runner.js, no shared helper code, and no
 * shared function names with runner.js.
 */

const crypto = require('crypto');
const fs = require('fs');

const BIT_WEIGHTS = Object.freeze([8, 4, 2, 1]);

function digestHex(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function leftPadToQuad(digits) {
  if (typeof digits !== 'string' || !/^[0-3]*$/.test(digits)) {
    throw new Error('Tape must be a string of base-4 digits 0-3.');
  }
  const remainder = digits.length % 4;
  const padCount = remainder === 0 ? 0 : 4 - remainder;
  return {
    padCount,
    aligned: '0'.repeat(padCount) + digits,
  };
}

function chunkQuads(aligned) {
  const quads = [];
  for (let offset = 0; offset < aligned.length; offset += 4) {
    quads.push([
      aligned.charCodeAt(offset) - 48,
      aligned.charCodeAt(offset + 1) - 48,
      aligned.charCodeAt(offset + 2) - 48,
      aligned.charCodeAt(offset + 3) - 48,
    ]);
  }
  return quads;
}

function sliceRegisters(quads, shapeList) {
  if (!Array.isArray(shapeList)) {
    throw new Error('Shapes must be an array of non-negative integers.');
  }
  const regs = [];
  let pos = 0;
  for (let idx = 0; idx < shapeList.length && pos < quads.length; idx++) {
    const capacity = shapeList[idx];
    if (!Number.isInteger(capacity) || capacity < 0) {
      throw new Error(`Invalid shape at index ${idx}: ${capacity}`);
    }
    const end = Math.min(pos + capacity, quads.length);
    const body = quads.slice(pos, end);
    regs.push({
      expected: capacity,
      actual: body.length,
      isPartial: body.length < capacity,
      body,
    });
    pos = end;
  }
  return {
    regs,
    leftover: quads.length - pos,
  };
}

function tallyMask(registerQuads) {
  const hits = [0, 0, 0, 0];
  for (let r = 0; r < registerQuads.length; r++) {
    const q = registerQuads[r];
    for (let slot = 0; slot < 4; slot++) {
      const val = q[slot];
      if (val === 0 || val === 3) {
        hits[slot] += 1;
      }
    }
  }
  let top = hits[0];
  if (hits[1] > top) top = hits[1];
  if (hits[2] > top) top = hits[2];
  if (hits[3] > top) top = hits[3];

  let bitmask = 0;
  for (let slot = 0; slot < 4; slot++) {
    if (hits[slot] === top) {
      bitmask |= BIT_WEIGHTS[slot];
    }
  }
  return bitmask;
}

function encodeMaskBase4(bitmask) {
  if (!Number.isInteger(bitmask) || bitmask < 0 || bitmask > 15) {
    throw new Error(`Mask out of range [0, 15]: ${bitmask}`);
  }
  const hi = (bitmask >> 2) & 3;
  const lo = bitmask & 3;
  return `${hi}${lo}`;
}

function evaluateTape(tapeString, shapeList) {
  const { padCount, aligned } = leftPadToQuad(tapeString);
  const quads = chunkQuads(aligned);
  const { regs, leftover } = sliceRegisters(quads, shapeList);

  const masks = [];
  const maskDigits = [];
  const posTotals = [0, 0, 0, 0];
  let multiBitCount = 0;

  for (let r = 0; r < regs.length; r++) {
    const m = tallyMask(regs[r].body);
    masks.push(m);
    maskDigits.push(encodeMaskBase4(m));
    let bitsSet = 0;
    for (let slot = 0; slot < 4; slot++) {
      if ((m & BIT_WEIGHTS[slot]) !== 0) {
        posTotals[slot] += 1;
        bitsSet += 1;
      }
    }
    if (bitsSet > 1) {
      multiBitCount += 1;
    }
  }

  const outStr = maskDigits.join('');
  return {
    original_length: tapeString.length,
    pad_zeros: padCount,
    padded_length: aligned.length,
    word_count: quads.length,
    registers_run: regs.length,
    partial_last_register: regs.length > 0 ? regs[regs.length - 1].isPartial : false,
    unused_words: leftover,
    masks,
    mask_digits: maskDigits,
    position_counts: posTotals,
    multi_bit_mask_count: multiBitCount,
    output_digit_string: outStr,
    output_digit_string_sha256: digestHex(outStr),
  };
}

function runCliEntry() {
  const argv = process.argv.slice(2);
  if (argv.length < 2) {
    console.error('Usage: node recompute.js <tape_string_or_@file> <shapes_json_or_@file>');
    process.exit(1);
  }
  const tapeArg = argv[0].startsWith('@')
    ? fs.readFileSync(argv[0].slice(1), 'utf8').trim()
    : argv[0];
  const shapesRaw = argv[1].startsWith('@')
    ? fs.readFileSync(argv[1].slice(1), 'utf8')
    : argv[1];
  const shapes = JSON.parse(shapesRaw);
  const res = evaluateTape(tapeArg, shapes);
  process.stdout.write(JSON.stringify(res, null, 2) + '\n');
}

if (require.main === module) {
  runCliEntry();
}

module.exports = {
  digestHex,
  leftPadToQuad,
  chunkQuads,
  sliceRegisters,
  tallyMask,
  encodeMaskBase4,
  evaluateTape,
};
