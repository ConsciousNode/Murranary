#!/usr/bin/env node
'use strict';

// ============================================================================
// test.js — Zero-Dependency Node Test Suite for Murranary (loads murranary.html)
// ============================================================================

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const HTML_PATH = path.join(__dirname, 'murranary.html');
const htmlRaw = fs.readFileSync(HTML_PATH, 'utf8');

// Extract inline <script> directly from murranary.html (never from a copy)
const scriptMatch = htmlRaw.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) {
  throw new Error('Could not extract inline <script> from murranary.html');
}
const extractedScript = scriptMatch[1];

// Evaluate extracted script in same realm (no DOM => skips GUI init, exports Murranary)
const M = (new Function(extractedScript + '\nreturn Murranary;'))();

let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  const t0 = Date.now();
  try {
    fn();
    const dt = Date.now() - t0;
    console.log(`[PASS] ${name} (${dt} ms)`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    if (err.stack) console.error(err.stack.split('\n').slice(1, 4).join('\n'));
    failedTests++;
  }
}

// ============================================================================
// Test 1: REDUCE oracle (10,000 random registers len 1..6 + hand cases)
// ============================================================================
function oracleTallyMask(registerQuads) {
  const weights = [8, 4, 2, 1];
  const hits = [0, 0, 0, 0];
  for (let r = 0; r < registerQuads.length; r++) {
    const q = registerQuads[r];
    for (let s = 0; s < 4; s++) {
      if (q[s] === 0 || q[s] === 3) hits[s]++;
    }
  }
  const top = Math.max(hits[0], hits[1], hits[2], hits[3]);
  let mask = 0;
  for (let s = 0; s < 4; s++) {
    if (hits[s] === top) mask |= weights[s];
  }
  return mask;
}

runTest('1. REDUCE oracle (10,000 random registers + hand cases)', () => {
  // Hand cases
  const handCases = [
    [[1, 1, 1, 1]],                         // all N -> 0 hits -> 15
    [[2, 2, 2, 2], [1, 2, 1, 2]],           // all N/S -> 0 hits -> 15
    [[0, 1, 2, 3]],                         // pos1 & pos4 hit -> 8|1 = 9
    [[3, 3, 3, 3]],                         // all L -> 15
    [[0, 0, 0, 0]],                         // all R -> 15
    [[3, 1, 1, 3], [3, 1, 1, 1]],           // NAND(1,1) -> 8
    [[1, 1, 1, 3], [1, 1, 1, 1]],           // NAND(0,0) -> 1
    [[3, 1, 1, 3], [1, 1, 1, 1]],           // NAND(1,0) -> 9
    [[1, 3, 2, 1], [1, 0, 2, 1], [2, 2, 3, 1]] // pos2 has 2 hits -> 4
  ];
  for (const reg of handCases) {
    assert.strictEqual(M.REDUCE(reg), oracleTallyMask(reg));
  }

  // Deterministic PRNG for 10,000 random registers (lengths 1..6)
  let rng = 0xCAFEBABE >>> 0;
  function nextRand() {
    rng ^= (rng << 13) >>> 0;
    rng ^= (rng >>> 17) >>> 0;
    rng ^= (rng << 5) >>> 0;
    return rng >>> 0;
  }
  for (let i = 0; i < 10000; i++) {
    const len = 1 + (nextRand() % 6);
    const reg = [];
    for (let r = 0; r < len; r++) {
      const v = nextRand();
      reg.push([v & 3, (v >> 2) & 3, (v >> 4) & 3, (v >> 6) & 3]);
    }
    const got = M.REDUCE(reg);
    const exp = oracleTallyMask(reg);
    if (got !== exp) {
      throw new Error(`REDUCE mismatch on reg ${JSON.stringify(reg)}: got ${got}, expected ${exp}`);
    }
  }
});

// ============================================================================
// Test 2: Gates (exhaustive truth tables, 1 REDUCE per gate)
// ============================================================================
runTest('2. Gates (exhaustive truth tables through REDUCE)', () => {
  const truth = {
    NOT:    (a) => a ^ 1,
    NAND:   (a, b) => (a & b) ^ 1,
    AND:    (a, b) => a & b,
    OR:     (a, b) => a | b,
    NOR:    (a, b) => (a | b) ^ 1,
    NIMPLY: (a, b) => a & (b ^ 1),
    MAJ:    (a, b, c) => (a + b + c) >= 2 ? 1 : 0
  };
  for (const g of M.GATE_TYPES) {
    if (g === 'NOT') {
      for (let a = 0; a < 2; a++) {
        const before = M.getReduceCount();
        assert.strictEqual(M.evalGate(g, a), truth[g](a));
        assert.strictEqual(M.getReduceCount() - before, 1);
      }
    } else if (g === 'MAJ') {
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < 2; b++)
          for (let c = 0; c < 2; c++) {
            const before = M.getReduceCount();
            assert.strictEqual(M.evalGate(g, a, b, c), truth[g](a, b, c));
            assert.strictEqual(M.getReduceCount() - before, 1);
          }
    } else {
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < 2; b++) {
          const before = M.getReduceCount();
          assert.strictEqual(M.evalGate(g, a, b), truth[g](a, b));
          assert.strictEqual(M.getReduceCount() - before, 1);
        }
    }
  }
});

// ============================================================================
// Test 3: ALU (exhaustive over all 8-bit operands & carry-in + flags)
// ============================================================================
function verifyAllALU(earlyExit) {
  for (let a = 0; a < 256; a++) {
    // NOT
    const nr = M.aluBitwise8('NOT', a, 0);
    const expNot = (~a) & 255;
    if (nr.result !== expNot || nr.Z !== (expNot === 0 ? 1 : 0) || nr.N !== ((expNot >> 7) & 1)) {
      if (earlyExit) return false;
      throw new Error(`NOT(${a}) mismatch`);
    }
    // SHL/ROL & SHR/ROR
    for (let cin = 0; cin < 2; cin++) {
      const sl = M.aluShift8('SHL', a, cin);
      const expSL = ((a << 1) | cin) & 255;
      if (sl.result !== expSL || sl.C !== ((a >> 7) & 1) || sl.Z !== (expSL === 0 ? 1 : 0) || sl.N !== ((expSL >> 7) & 1)) {
        if (earlyExit) return false;
        throw new Error(`SHL(${a},${cin}) mismatch`);
      }
      const sr = M.aluShift8('SHR', a, cin);
      const expSR = ((a >> 1) | (cin << 7)) & 255;
      if (sr.result !== expSR || sr.C !== (a & 1) || sr.Z !== (expSR === 0 ? 1 : 0) || sr.N !== ((expSR >> 7) & 1)) {
        if (earlyExit) return false;
        throw new Error(`SHR(${a},${cin}) mismatch`);
      }
    }
    for (let b = 0; b < 256; b++) {
      const ar = M.aluBitwise8('AND', a, b);
      const expA = a & b;
      if (ar.result !== expA || ar.Z !== (expA === 0 ? 1 : 0) || ar.N !== ((expA >> 7) & 1)) {
        if (earlyExit) return false;
        throw new Error(`AND(${a},${b}) mismatch`);
      }
      const or = M.aluBitwise8('OR', a, b);
      const expO = a | b;
      if (or.result !== expO || or.Z !== (expO === 0 ? 1 : 0) || or.N !== ((expO >> 7) & 1)) {
        if (earlyExit) return false;
        throw new Error(`OR(${a},${b}) mismatch`);
      }
      const xr = M.aluBitwise8('XOR', a, b);
      const expX = a ^ b;
      if (xr.result !== expX || xr.Z !== (expX === 0 ? 1 : 0) || xr.N !== ((expX >> 7) & 1)) {
        if (earlyExit) return false;
        throw new Error(`XOR(${a},${b}) mismatch`);
      }
      for (let cin = 0; cin < 2; cin++) {
        const add = M.aluAdd8(a, b, cin);
        const sum = a + b + cin;
        const r = sum & 255;
        const expC = sum > 255 ? 1 : 0;
        const expV = (((a ^ r) & (b ^ r) & 128) !== 0) ? 1 : 0;
        if (add.result !== r || add.C !== expC || add.Z !== (r === 0 ? 1 : 0) || add.N !== ((r >> 7) & 1) || add.V !== expV) {
          if (earlyExit) return false;
          throw new Error(`ADD(${a},${b},${cin}) mismatch`);
        }
        const sub = M.aluSub8(a, b, cin);
        const diff = a - b - cin;
        const sr = diff & 255;
        const expB = diff < 0 ? 1 : 0;
        const expSV = (((a ^ b) & (a ^ sr) & 128) !== 0) ? 1 : 0;
        if (sub.result !== sr || sub.C !== expB || sub.Z !== (sr === 0 ? 1 : 0) || sub.N !== ((sr >> 7) & 1) || sub.V !== expSV) {
          if (earlyExit) return false;
          throw new Error(`SUB(${a},${b},${cin}) mismatch`);
        }
      }
    }
  }
  return true;
}

runTest('3. ALU exhaustive (all 8-bit ops, carry-in, flags, plus 16-bit addr ops)', () => {
  verifyAllALU(false);
  // 16-bit address arithmetic boundary cases
  const pairs = [
    [0x0000, 1], [0x00FF, 1], [0xFFFF, 1], [0x1234, 0xABCD], [0xB000, 19199], [0x8000, 0x8000]
  ];
  for (const [a, b] of pairs) {
    assert.strictEqual(M.aluAdd16(a, b), (a + b) & 0xFFFF);
    assert.strictEqual(M.aluSub16(a, b), (a - b) & 0xFFFF);
  }
});

// ============================================================================
// Test 4: Perturbation (netlist is really in the loop)
// ============================================================================
function quickCheckOp(opName) {
  // Fast targeted vectors that exercise every bit, carry, zero, and overflow path
  const vecs = [
    [0, 0], [0, 1], [1, 0], [1, 1], [0xFF, 0], [0, 0xFF], [0xFF, 1], [0xFF, 0xFF],
    [0x55, 0xAA], [0xAA, 0x55], [0x7F, 1], [0x80, 0x80], [0x80, 1], [0x7F, 0x80],
    [0x0F, 0xF0], [0x12, 0x34], [0x81, 0x42], [0xFE, 0x02]
  ];
  for (let bit = 0; bit < 8; bit++) {
    vecs.push([1 << bit, 0], [0, 1 << bit], [1 << bit, 1 << bit], [(~(1 << bit)) & 255, 1 << bit]);
  }
  for (const [a, b] of vecs) {
    if (opName === 'NOT') {
      const r = M.aluBitwise8('NOT', a, 0);
      const e = (~a) & 255;
      if (r.result !== e || r.Z !== (e === 0 ? 1 : 0) || r.N !== ((e >> 7) & 1)) return false;
    } else if (opName === 'SHL' || opName === 'SHR') {
      for (let cin = 0; cin < 2; cin++) {
        const r = M.aluShift8(opName, a, cin);
        const e = opName === 'SHL' ? (((a << 1) | cin) & 255) : (((a >> 1) | (cin << 7)) & 255);
        const ec = opName === 'SHL' ? ((a >> 7) & 1) : (a & 1);
        if (r.result !== e || r.C !== ec || r.Z !== (e === 0 ? 1 : 0) || r.N !== ((e >> 7) & 1)) return false;
      }
    } else if (opName === 'AND' || opName === 'OR' || opName === 'XOR') {
      const r = M.aluBitwise8(opName, a, b);
      const e = opName === 'AND' ? (a & b) : opName === 'OR' ? (a | b) : (a ^ b);
      if (r.result !== e || r.Z !== (e === 0 ? 1 : 0) || r.N !== ((e >> 7) & 1)) return false;
    } else if (opName === 'ADD') {
      for (let cin = 0; cin < 2; cin++) {
        const r = M.aluAdd8(a, b, cin);
        const s = a + b + cin, rv = s & 255;
        const ec = s > 255 ? 1 : 0, ev = (((a ^ rv) & (b ^ rv) & 128) !== 0) ? 1 : 0;
        if (r.result !== rv || r.C !== ec || r.Z !== (rv === 0 ? 1 : 0) || r.N !== ((rv >> 7) & 1) || r.V !== ev) return false;
      }
    } else if (opName === 'SUB') {
      for (let cin = 0; cin < 2; cin++) {
        const r = M.aluSub8(a, b, cin);
        const d = a - b - cin, rv = d & 255;
        const eb = d < 0 ? 1 : 0, ev = (((a ^ b) & (a ^ rv) & 128) !== 0) ? 1 : 0;
        if (r.result !== rv || r.C !== eb || r.Z !== (rv === 0 ? 1 : 0) || r.N !== ((rv >> 7) & 1) || r.V !== ev) return false;
      }
    }
  }
  return true;
}

runTest('4. Perturbation (every gate mutation fails ALU, changes program output, REDUCE rises)', () => {
  const flipType = {
    NOT: 'OR', NAND: 'NOR', AND: 'OR', OR: 'AND', NOR: 'NAND', NIMPLY: 'AND', MAJ: 'NAND'
  };
  const ops = ['ADD', 'SUB', 'AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR'];
  let totalGatesTested = 0;

  // 4a. Flip EVERY single gate's type across all 8-bit ALU netlists
  for (const opName of ops) {
    const net = M.ALU_NETLISTS[opName];
    for (let i = 0; i < net.gates.length; i++) {
      const orig = net.gates[i].op;
      net.gates[i].op = flipType[orig];
      const stillPasses = quickCheckOp(opName);
      net.gates[i].op = orig;
      if (stillPasses) {
        // Fallback to exhaustive check before declaring dead gate
        net.gates[i].op = flipType[orig];
        const exhPasses = verifyAllALU(true);
        net.gates[i].op = orig;
        if (exhPasses) {
          throw new Error(`Dead gate detected! Flipping ${opName}.gates[${i}] (${orig} -> ${flipType[orig]}) did not break ALU`);
        }
      }
      totalGatesTested++;
    }
  }
  assert(totalGatesTested === 236, `Expected 236 ALU gates tested, got ${totalGatesTested}`);

  // 4b. Swapping inputs of asymmetric NIMPLY gates and cross-swapping inputs breaks ALU
  const addNet = M.ALU_NETLISTS.ADD;
  const nimplyGate = addNet.gates.find(g => g.op === 'NIMPLY');
  assert(nimplyGate, 'Expected NIMPLY gate in ADD netlist');
  const [i0, i1] = nimplyGate.inputs;
  nimplyGate.inputs = [i1, i0];
  assert.strictEqual(quickCheckOp('ADD'), false, 'Swapping NIMPLY inputs must break ADD');
  nimplyGate.inputs = [i0, i1];

  // Cross-swap two gate inputs in ADD
  const gA = addNet.gates[0], gB = addNet.gates[7];
  const origA = gA.inputs[0], origB = gB.inputs[0];
  gA.inputs[0] = origB; gB.inputs[0] = origA;
  assert.strictEqual(quickCheckOp('ADD'), false, 'Swapping inputs between two gates must break ADD');
  gA.inputs[0] = origA; gB.inputs[0] = origB;

  // 4c. Short program's output changes under gate mutation
  const progAsm = `
    PASS.I R0, 17
    PASS.I R1, 24
    WON R0, R1
    PASS.ST 0xAF0C, R0
    SAT_OUT
  `;
  const bin = M.assemble(progAsm);
  const cpu = new M.MurranaryCPU({ disableStorage: true });
  cpu.loadProgram(bin.bytes);
  cpu.runUntilFrameOrHalt(1000);
  const normalOut = cpu.consoleBuf[0];
  assert.strictEqual(normalOut, 41);

  // Mutate gate 0 of ADD netlist and re-run
  const origOp0 = addNet.gates[0].op;
  addNet.gates[0].op = flipType[origOp0];
  cpu.loadProgram(bin.bytes);
  cpu.runUntilFrameOrHalt(1000);
  const mutatedOut = cpu.consoleBuf[0];
  addNet.gates[0].op = origOp0;
  assert.notStrictEqual(mutatedOut, normalOut, 'Mutating ADD gate must change program output');

  // 4d. REDUCE count rises when a program does more arithmetic
  const shortAsm = `PASS.I R0, 1\nWON.I R0, 2\nSAT_OUT`;
  const longAsm  = `PASS.I R0, 1\nWON.I R0, 2\nWON.I R0, 3\nWON.I R0, 4\nWON.I R0, 5\nSAT_OUT`;
  M.resetReduceCount();
  cpu.loadProgram(M.assemble(shortAsm).bytes);
  cpu.runUntilFrameOrHalt(1000);
  const rcShort = M.getReduceCount();

  M.resetReduceCount();
  cpu.loadProgram(M.assemble(longAsm).bytes);
  cpu.runUntilFrameOrHalt(1000);
  const rcLong = M.getReduceCount();
  assert(rcLong > rcShort, `Expected more arithmetic to increase REDUCE count (${rcLong} > ${rcShort})`);
});

// ============================================================================
// Test 5: Boot ROM (matches expected output + refuses mutated tape/shapes)
// ============================================================================
runTest('5. Boot ROM (matches Phase 3 output & refuses 1-quait mutation)', () => {
  const expectedOut = '02201123101010210202132022113301210112023321103233103013';
  const expectedSha = '424d6960ebc4c76782ac1700d72ce46040b940d4e2a97761b034ddf9b493fc57';

  const cpu = new M.MurranaryCPU({ disableStorage: true });
  const res = M.runBootROM(cpu);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.registersRun, 28);
  assert.strictEqual(res.outputDigitString, expectedOut);
  assert.strictEqual(res.outputSha256, expectedSha);

  // Mutate 1 quait in tape -> refused at SHA-256 check
  const badDigit = M.BOOT_TAPE_B[10] === '3' ? '2' : '3';
  const badTape = M.BOOT_TAPE_B.slice(0, 10) + badDigit + M.BOOT_TAPE_B.slice(11);
  const badRes = M.runBootROM(cpu, badTape);
  assert.strictEqual(badRes.ok, false);
  assert.strictEqual(badRes.reason, 'tape_sha256_mismatch');

  // Mutate 1 shape -> refused at SHA-256 check
  const badShapes = M.BOOT_SHAPES.slice();
  badShapes[0] = badShapes[0] + 1;
  const badShapeRes = M.runBootROM(cpu, M.BOOT_TAPE_B, badShapes);
  assert.strictEqual(badShapeRes.ok, false);
  assert.strictEqual(badShapeRes.reason, 'shapes_sha256_mismatch');
});

// ============================================================================
// Test 6: Assembler, SafePass Language, Errors with Line Numbers & 3 Examples
// ============================================================================
runTest('6. Assembler, SafePass language, line-numbered errors & 3 examples', () => {
  // 6a. Assembler round-trip (quait literal 0qNNSN = 0x59 = 89, call/ret, branch)
  const asmSrc = `
    .const OUT = 0xAF0C
    PASS.I R0, 0qNNSN
    SAFE.CALL add_ten
    PASS.ST OUT, R0
    SAT_OUT
  add_ten:
    WON.I R0, 10
    SAFE.RET
  `;
  const cpu = new M.MurranaryCPU({ disableStorage: true });
  cpu.loadProgram(M.assemble(asmSrc).bytes);
  cpu.runUntilFrameOrHalt(1000);
  assert.deepStrictEqual(cpu.consoleBuf, [99]);

  // 6b. Assembler error with line number
  assert.throws(() => M.assemble('PASS.I R0, 1\n\nBAD_MNEMONIC R0\n'), /Line 3:/);

  // 6c. SafePass language round-trip (vars, arrays, if/else, while, break, continue, functions, all ops)
  const spSrc = `
    tied MAGIC = 7;
    passed arr[4];
    won calc(a, b) {
      passed r = ((a + b) - 2) & 0x3F;
      r = (r | 1) ^ MAGIC;
      sat_out (r << 1) >> 1;
    }
    won main() {
      passed i = 0;
      no_decision (i < 4) {
        arr[i] = calc(i + 5, 3);
        i = i + 1;
      }
      passed sum = 0;
      i = 0;
      no_decision (i < 10) {
        safe (i == 1) { i = i + 1; failed; }
        safe (i >= 4) { refused; }
        safe (arr[i] > 0) { sum = sum + arr[i]; }
        other { sum = sum + 1; }
        i = i + 1;
      }
      passed_out(sum);
      passed_out((5 == 5) + (5 != 3) + (2 < 4) + (4 > 2));
      sat_out_halt();
    }
  `;
  cpu.loadProgram(M.assemble(M.compileSafePass(spSrc)).bytes);
  cpu.runUntilFrameOrHalt(50000);
  // calc(5,3) = (((8-2)&63)|1)^7 = (6|1)^7 = 7^7 = 0 -> else branch adds 1!
  // i=1 skipped via continue (failed)
  // calc(7,3) = (8|1)^7 = 9^7 = 14
  // calc(8,3) = (9|1)^7 = 9^7 = 14
  // sum = 1 + 14 + 14 = 29; comparison sum = 1+1+1+1 = 4
  assert.deepStrictEqual(cpu.consoleBuf, [29, 4]);

  // 6d. SafePass error with line number
  assert.throws(() => M.compileSafePass('won main() {\n  passed x = 1;\n  unknown_var = 2;\n}\n'), /Line 3:/);

  // 6e. Example 1: Quait Pattern & Math (SafePass)
  cpu.loadProgram(M.assemble(M.compileSafePass(M.EXAMPLE_QUAICHECK_SRC)).bytes);
  cpu.runUntilFrameOrHalt(100000);
  assert.deepStrictEqual(cpu.consoleBuf, [3, 4, 13, 14, 23, 28, 25, 30]);
  assert.strictEqual(cpu.mem[M.SCREEN_BASE + 8], 1); // checker pixel

  // 6f. Example 2: Fibonacci Bars (Assembly)
  cpu.loadProgram(M.assemble(M.EXAMPLE_FIB_ASM).bytes);
  cpu.runUntilFrameOrHalt(100000);
  assert.deepStrictEqual(cpu.consoleBuf, [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89]);
  assert.strictEqual(cpu.mem[M.SCREEN_BASE + 160 * 11 + 88], 3); // 12th bar (len 89)

  // 6g. Example 3: Interactive Quait Painter (SafePass)
  cpu.loadProgram(M.assemble(M.compileSafePass(M.EXAMPLE_PAINTER_SRC)).bytes);
  cpu.runUntilFrameOrHalt(10000); // init frame
  assert.deepStrictEqual(cpu.consoleBuf, [3]);
  cpu.setKeyDown('ArrowRight');
  cpu.setKeyDown('Space');
  cpu.advanceFrame();
  cpu.runUntilFrameOrHalt(10000);
  cpu.setKeyUp('ArrowRight');
  cpu.setKeyUp('Space');
  // Cursor moved from (40,30) to (41,30) and painted color 3
  assert.strictEqual(cpu.mem[M.SCREEN_BASE + 30 * 160 + 41], 3);
});

// ============================================================================
// Test 7: SafeFall Game Headless on CPU (purely via MMIO & screen buffer!)
// ============================================================================
const safeFallBytes = M.assemble(M.compileSafePass(M.GAME_SAFEFALL_SRC)).bytes;

// Screen-buffer helpers (ONLY reads MMIO screen buffer 0xB000..0xFAFF!)
function getWellCellMode(cpu, col, visRow) {
  const px = 55 + col * 5;
  const py = 10 + visRow * 5;
  const corner = cpu.mem[M.SCREEN_BASE + py * 160 + px];
  const center = cpu.mem[M.SCREEN_BASE + (py + 1) * 160 + (px + 1)];
  if (center === 3) return 3; // locked (L)
  if (center === 2) return 2; // active (S)
  if (corner === 1 && center === 0) return 1; // ghost (N outline)
  return 0; // empty (R)
}

function findWellCells(cpu, targetMode) {
  const cells = [];
  for (let r = 0; r < 20; r++) {
    for (let c = 0; c < 10; c++) {
      if (getWellCellMode(cpu, c, r) === targetMode) cells.push([c, r]);
    }
  }
  return cells;
}

// Identify piece 0..6 from a 4x4 mini-box in the screen buffer (Hold or Next[0..2])
const PIECE_SIGNATURES = [
  '0,1;1,1;2,1;3,1', // 0: I
  '1,0;2,0;1,1;2,1', // 1: O
  '1,0;0,1;1,1;2,1', // 2: T
  '1,0;2,0;0,1;1,1', // 3: S
  '0,0;1,0;1,1;2,1', // 4: Z
  '0,0;0,1;1,1;2,1', // 5: J
  '2,0;0,1;1,1;2,1'  // 6: L
];

function decodeMiniBox(cpu, bx, by) {
  const pts = [];
  for (let cy = 0; cy < 4; cy++) {
    for (let cx = 0; cx < 4; cx++) {
      const v = cpu.mem[M.SCREEN_BASE + (by + cy * 3) * 160 + (bx + cx * 3)];
      if (v !== 0) pts.push(`${cx},${cy}`);
    }
  }
  if (pts.length === 0) return -1;
  // Sort to match canonical signature order? Our PIECE_SIGNATURES are in (row,col) except J/L/T/S/Z
  const key = pts.sort().join(';');
  for (let p = 0; p < 7; p++) {
    const sig = PIECE_SIGNATURES[p].split(';').sort().join(';');
    if (key === sig) return p;
  }
  return -2;
}

function decodeActivePieceAtSpawn(cpu) {
  const cells = findWellCells(cpu, 2);
  if (cells.length !== 4) return -1;
  // Spawn is at col=3, visRow=0 => offsets (c-3, r)
  const key = cells.map(([c, r]) => `${c - 3},${r}`).sort().join(';');
  for (let p = 0; p < 7; p++) {
    const sig = PIECE_SIGNATURES[p].split(';').sort().join(';');
    if (key === sig) return p;
  }
  return -2;
}

function stepGameFrame(cpu, keysDown) {
  const ks = keysDown || [];
  for (const k of ks) cpu.setKeyDown(k);
  cpu.advanceFrame();
  cpu.runUntilFrameOrHalt(200000);
  for (const k of ks) cpu.setKeyUp(k);
}

function startSafeFall(seed) {
  const cpu = new M.MurranaryCPU({ disableStorage: true });
  cpu.refreshEntropy(seed);
  cpu.loadProgram(safeFallBytes);
  cpu.runUntilFrameOrHalt(500000);
  return cpu;
}

function readRegionHash(cpu, x0, y0, w, h) {
  let out = '';
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      out += cpu.mem[M.SCREEN_BASE + y * 160 + x];
    }
  }
  return out;
}

runTest('7. SafeFall headless on CPU (seeds, 7-bag, hold, ghost/hard-drop, wall-kick, line-clear, game-over)', () => {
  // 7a. Same seed => same piece sequence; different seed => different piece sequence
  function collectSequence(seed, count) {
    const cpu = startSafeFall(seed);
    const seq = [];
    for (let i = 0; i < count; i++) {
      const p = decodeActivePieceAtSpawn(cpu);
      assert(p >= 0 && p < 7, `Failed to decode spawned piece #${i} (got ${p})`);
      seq.push(p);
      // Verify Next[0..2] boxes are valid pieces too
      assert(decodeMiniBox(cpu, 114, 18) >= 0);
      assert(decodeMiniBox(cpu, 114, 34) >= 0);
      assert(decodeMiniBox(cpu, 114, 50) >= 0);
      // Move left/right alternating so we don't hit game over in center during 14 drops
      const shift = (i % 3 === 0) ? ['ArrowLeft', 'ArrowLeft', 'ArrowLeft'] :
                    (i % 3 === 1) ? ['ArrowRight', 'ArrowRight', 'ArrowRight'] : [];
      for (const k of shift) stepGameFrame(cpu, [k]);
      stepGameFrame(cpu, ['Space']);
    }
    return seq;
  }

  const seqA1 = collectSequence(0x13572468, 14);
  const seqA2 = collectSequence(0x13572468, 14);
  const seqB  = collectSequence(0x9ABCDEF0, 14);
  assert.deepStrictEqual(seqA1, seqA2, 'Same seed must produce identical piece sequence');
  assert.notDeepStrictEqual(seqA1, seqB, 'Different seeds must produce different piece sequences');

  // 7b. Every 7 pieces from a bag is a permutation of 0..6
  const bag1 = seqA1.slice(0, 7).sort((a, b) => a - b);
  const bag2 = seqA1.slice(7, 14).sort((a, b) => a - b);
  assert.deepStrictEqual(bag1, [0, 1, 2, 3, 4, 5, 6], 'Bag 1 must be a 7-bag permutation');
  assert.deepStrictEqual(bag2, [0, 1, 2, 3, 4, 5, 6], 'Bag 2 must be a 7-bag permutation');

  // 7c. Hold works once per piece
  const cpuHold = startSafeFall(0x22334455);
  const firstP = decodeActivePieceAtSpawn(cpuHold);
  const next0 = decodeMiniBox(cpuHold, 114, 18);
  assert.strictEqual(decodeMiniBox(cpuHold, 8, 18), -1, 'Hold box starts empty');
  stepGameFrame(cpuHold, ['KeyC']);
  assert.strictEqual(decodeMiniBox(cpuHold, 8, 18), firstP, 'Hold box should contain first piece');
  assert.strictEqual(decodeActivePieceAtSpawn(cpuHold), next0, 'Active piece should now be next0');
  // Second hold before locking must be ignored!
  stepGameFrame(cpuHold, ['KeyC']);
  assert.strictEqual(decodeMiniBox(cpuHold, 8, 18), firstP, 'Second hold before lock must be ignored');
  assert.strictEqual(decodeActivePieceAtSpawn(cpuHold), next0);
  // Hard drop, then hold should work again!
  stepGameFrame(cpuHold, ['Space']);
  const afterDropP = decodeActivePieceAtSpawn(cpuHold);
  stepGameFrame(cpuHold, ['KeyC']);
  assert.strictEqual(decodeMiniBox(cpuHold, 8, 18), afterDropP, 'Hold must work again after locking');
  assert.strictEqual(decodeActivePieceAtSpawn(cpuHold), firstP, 'Swapped back held piece');

  // 7d. Hard drop lands exactly where the ghost shows
  const cpuGhost = startSafeFall(0x55667788);
  const ghostCells = findWellCells(cpuGhost, 1);
  assert.strictEqual(ghostCells.length, 4, 'Ghost piece must have 4 cells');
  stepGameFrame(cpuGhost, ['Space']);
  const lockedCells = findWellCells(cpuGhost, 3);
  assert.deepStrictEqual(lockedCells, ghostCells, 'Hard drop must lock at exact ghost coordinates');

  // 7e. Wall kick succeeds next to a wall
  // Find a seed whose first piece is I (0), T (2), J (5), or L (6) — let's use seed 0x13572468 or scan until non-O
  const cpuKick = startSafeFall(0x13572468);
  // Rotate CW once to make it vertical, move all the way to left wall, then rotate CW again (requires wall kick!)
  let kickP = decodeActivePieceAtSpawn(cpuKick);
  if (kickP === 1) { // if O-piece, drop it and use next
    stepGameFrame(cpuKick, ['Space']);
  }
  stepGameFrame(cpuKick, ['KeyX']); // vertical
  for (let m = 0; m < 6; m++) stepGameFrame(cpuKick, ['ArrowLeft']); // flush against left wall (col 0)
  const beforeKick = findWellCells(cpuKick, 2);
  const minColBefore = Math.min(...beforeKick.map(c => c[0]));
  assert.strictEqual(minColBefore, 0, 'Piece must be flush against left wall before kick');
  stepGameFrame(cpuKick, ['KeyX']); // rotate CW -> kicks off left wall!
  const afterKick = findWellCells(cpuKick, 2);
  assert.strictEqual(afterKick.length, 4);
  assert.notDeepStrictEqual(afterKick, beforeKick, 'Wall kick rotation must succeed next to left wall');

  // 7f. Scripted line clear removes the line and scores!
  // Play deterministically with a simple greedy bot on the CPU: for each piece, try rotations/columns
  // to fill row 19 (bottom row) cleanly!
  const cpuClear = startSafeFall(0x42424242);
  const scoreBefore = readRegionHash(cpuClear, 8, 70, 20, 5);
  const linesBefore = readRegionHash(cpuClear, 114, 78, 12, 5);
  let clearedLine = false;
  // Use a simple greedy placement heuristic reading ONLY the screen buffer's well cells!
  for (let turn = 0; turn < 15 && !clearedLine; turn++) {
    // Check current locked cells on row 19
    const locked19 = [];
    for (let c = 0; c < 10; c++) if (getWellCellMode(cpuClear, c, 19) === 3) locked19.push(c);

    // Find best (rot, targetMinCol) that puts the most cells on row 19 without holes
    let bestScore = -9999;
    let bestRot = 0;
    let bestShifts = 0; // negative = left, positive = right
    for (let rot = 0; rot < 4; rot++) {
      const cells = findWellCells(cpuClear, 2);
      // Test shifting left 5..right 5 by simulating on screen-read board
      const boardSnap = Array.from({ length: 20 }, (_, r) =>
        Array.from({ length: 10 }, (_, c) => getWellCellMode(cpuClear, c, r) === 3 ? 1 : 0)
      );
      for (let sh = -5; sh <= 5; sh++) {
        const shifted = cells.map(([c, r]) => [c + sh, r]);
        if (shifted.some(([c]) => c < 0 || c >= 10)) continue;
        // Drop to bottom
        let dy = 0;
        while (shifted.every(([c, r]) => r + dy + 1 < 20 && boardSnap[r + dy + 1][c] === 0)) dy++;
        const landed = shifted.map(([c, r]) => [c, r + dy]);
        const onRow19 = landed.filter(([, r]) => r === 19).length;
        // Penalize cells above empty space
        let holes = 0;
        const tmp = boardSnap.map(row => row.slice());
        for (const [c, r] of landed) tmp[r][c] = 1;
        for (let c = 0; c < 10; c++) {
          let seen = false;
          for (let r = 0; r < 20; r++) {
            if (tmp[r][c]) seen = true;
            else if (seen) holes++;
          }
        }
        const row19Full = tmp[19].every(v => v === 1) ? 500 : 0;
        const sc = row19Full + onRow19 * 20 - holes * 30 - landed.reduce((a, [, r]) => a + (19 - r), 0);
        if (sc > bestScore) { bestScore = sc; bestRot = rot; bestShifts = sh; }
      }
      stepGameFrame(cpuClear, ['KeyX']);
    }
    // Apply bestRot rotations + bestShifts moves + Space hard drop
    for (let r = 0; r < bestRot; r++) stepGameFrame(cpuClear, ['KeyX']);
    const moveKey = bestShifts < 0 ? 'ArrowLeft' : 'ArrowRight';
    for (let s = 0; s < Math.abs(bestShifts); s++) stepGameFrame(cpuClear, [moveKey]);
    stepGameFrame(cpuClear, ['Space']);

    const linesNow = readRegionHash(cpuClear, 114, 78, 12, 5);
    if (linesNow !== linesBefore) {
      clearedLine = true;
      const scoreNow = readRegionHash(cpuClear, 8, 70, 20, 5);
      assert.notStrictEqual(scoreNow, scoreBefore, 'Score must increase on line clear');
    }
  }
  assert.strictEqual(clearedLine, true, 'Scripted play must clear at least one line and update HUD');

  // 7g. Game over triggers on a blocked spawn
  const cpuOver = startSafeFall(0x77777777);
  const bannerBefore = readRegionHash(cpuOver, 60, 113, 36, 5);
  assert(!bannerBefore.includes('3'), 'GAME OVER banner must be blank initially');
  for (let i = 0; i < 24; i++) {
    stepGameFrame(cpuOver, ['Space']);
  }
  const bannerAfter = readRegionHash(cpuOver, 60, 113, 36, 5);
  assert(bannerAfter.includes('3'), 'GAME OVER banner must appear when spawn is blocked');
});

// ============================================================================
// Test 8: Xinu Static Scan of murranary.html (+ planted violation self-test)
// ============================================================================
function xinuStaticScan(htmlText) {
  const violations = [];
  const rawForbidden = [
    /<script[^>]+src\s*=/i,
    /<link\b/i,
    /@import\b/i,
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /\bEventSource\b/,
    /\bimport\s*\(/,
    /\bsendBeacon\b/,
    /\b(tailwind|tailwindcss|react|reactdom|vue|jquery|bootstrap|codemirror|monaco|angular|svelte)\b/i
  ];
  for (const re of rawForbidden) {
    if (re.test(htmlText)) violations.push(re.toString());
  }
  // Check http:// and https:// outside comments
  const stripped = htmlText
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  if (/https?:\/\//i.test(stripped)) {
    violations.push('http(s):// URL found outside comments');
  }
  return violations;
}

runTest('8. Xinu static scan of murranary.html (+ planted CDN catch self-test)', () => {
  const violations = xinuStaticScan(htmlRaw);
  assert.deepStrictEqual(violations, [], 'Xinu violations found: ' + violations.join(', '));

  // Self-test: plant <script src="https://cdn.tailwindcss.com"> in a copy and verify scanner catches it
  const poisoned = htmlRaw.replace('</head>', '<script src="https://cdn.tailwindcss.com"></script></head>');
  const caught = xinuStaticScan(poisoned);
  assert(caught.length >= 2, 'Scanner must catch planted CDN script tag and framework/URL');
});

// ============================================================================
// Test 9: Determinism (same program, seed & inputs => byte-identical mem & screen)
// ============================================================================
runTest('9. Determinism (byte-identical 64 KiB memory & screen after scripted frames)', () => {
  function runScripted() {
    const cpu = startSafeFall(0xDEADBEEF);
    const script = [
      ['ArrowLeft'], ['KeyX'], ['ArrowRight'], ['Space'],
      ['KeyC'], ['ArrowDown'], ['ArrowDown'], ['KeyZ'], ['Space'],
      [], [], ['ArrowLeft'], ['Space']
    ];
    for (const keys of script) stepGameFrame(cpu, keys);
    return cpu;
  }
  const c1 = runScripted();
  const c2 = runScripted();
  assert.strictEqual(Buffer.compare(Buffer.from(c1.mem), Buffer.from(c2.mem)), 0, 'Full 64 KiB memory must be byte-identical');
  assert.strictEqual(c1.PC, c2.PC);
  assert.strictEqual(c1.SP, c2.SP);
  assert.deepStrictEqual(Array.from(c1.R), Array.from(c2.R));
});

// ============================================================================
// Summary
// ============================================================================
console.log(`\nResult: ${passedTests} passed, ${failedTests} failed.`);
if (failedTests > 0) process.exit(1);