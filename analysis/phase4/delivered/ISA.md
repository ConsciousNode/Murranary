# Murranary ISA & Hardware Reference (`ISA.md`)

## 1. Units & Representation

- **Quait:** One base-4 digit, written `R` (0), `N` (1), `S` (2), `L` (3).
- **Quyte:** Four quaits in positions 1–4, worth $64 q_1 + 16 q_2 + 4 q_3 + q_4 \in [0, 255]$. Displayed on the front panel as 4 letters (e.g., `NNSN` = `0x59` = 89) alongside hex.
- **16-bit Addresses:** Little-endian two-quyte values (`lo`, `hi`) addressing 64 Ki quytes (`0x0000`–`0xFFFF`).

## 2. The REDUCE Primitive & Single-REDUCE Gate Library

Every logic gate in the Murranary CPU is a single evaluation of `REDUCE(register)`, which implements `recompute.js` `tallyMask` identically:
- For each position $p \in \{1, 2, 3, 4\}$, count the quaits equal to `R` (0) or `L` (3).
- Output the 4-bit mask of positions attaining the maximum count, with weights position 1 = `8`, position 2 = `4`, position 3 = `2`, position 4 = `1` (all-zero counts give `15`).

Binary inputs encode `1` as `L` (3) and `0` as `N` (1). All 7 gate types below are evaluated in **1 REDUCE** each and verified exhaustively in `test.js`:

| Gate | Inputs | Register Layout (quytes of `[pos1, pos2, pos3, pos4]`) | Output Bit | Boolean Function |
|---|---|---|---|---|
| `NOT` | `a` | `[[a, N, N, N]]` | pos 4 (weight 1) | `~a` |
| `NAND` | `a, b` | `[[a, N, N, L], [b, N, N, N]]` | pos 4 (weight 1) | `~(a & b)` |
| `AND` | `a, b` | `[[a, N, N, L], [b, N, N, L]]` | pos 1 (weight 8) | `a & b` |
| `OR` | `a, b` | `[[a, N, N, L], [b, N, N, N]]` | pos 1 (weight 8) | `a \| b` |
| `NOR` | `a, b` | `[[a, N, N, N], [b, N, N, N]]` | pos 4 (weight 1) | `~(a \| b)` |
| `NIMPLY` | `a, b` | `[[a, b, N, L], [a, b, N, N], [N, b, N, N]]` | pos 1 (weight 8) | `a & ~b` |
| `MAJ` | `a, b, c` | `[[a, N, N, L], [b, N, N, L], [c, N, N, N]]` | pos 1 (weight 8) | `(a&b)\|(a&c)\|(b&c)` |

## 3. ALU & Address Netlists

All arithmetic, bitwise logic, flag generation (`Z`, `C`, `N`, `V`), PC increment, branch target addition, and 16-bit address arithmetic are evaluated by explicit netlists of the single-REDUCE gates above:

| Netlist | Construction | REDUCE Gates | Flags Produced |
|---|---|---|---|
| `ADD8` | 8 ripple full adders (`XOR` = `AND(OR, NAND)` + `MAJ`) + 7-gate `Z` tree + 5-gate `V` | 68 | `Z, C, N, V` |
| `SUB8` | Invert `B` (8 `NOT`) + invert `bin` (1 `NOT`) + 8 full adders + invert `cout` (1 `NOT`) + `Z` (7) + `V` (5) | 78 | `Z, C (borrow), N, V` |
| `AND8` | 8 `AND` + 7-gate `Z` tree | 15 | `Z, N` (`C=0, V=0`) |
| `OR8` | 8 `OR` + 7-gate `Z` tree | 15 | `Z, N` (`C=0, V=0`) |
| `XOR8` | 8 `XOR` (`OR, NAND, AND` = 24) + 7-gate `Z` tree | 31 | `Z, N` (`C=0, V=0`) |
| `NOT8` | 8 `NOT` + 7-gate `Z` tree | 15 | `Z, N` (`C=0, V=0`) |
| `SHL8` / `SHR8` | Wired 1-bit shift/rotate with `cin` + 7-gate `Z` tree | 7 | `Z, C (shifted out), N` (`V=0`) |
| `ADD16` | 16 ripple full adders (PC increment, branch targets, indexed addresses, `SP+1`) | 112 | — |
| `SUB16` | Invert `B` (16 `NOT`) + `NOT(0)` + 16 full adders + `NOT(cout)` (`SP-1`) | 130 | — |

## 4. Registers & Flags

- **General-Purpose 8-bit Registers:** `R0`–`R7`.
- **16-bit Register Pairs (little-endian):** `P0 = R0:R1`, `P1 = R2:R3`, `P2 = R4:R5`, `P3 = R6:R7` (low quyte in even register, high quyte in odd register).
- **Program Counter (`PC`):** 16-bit, initialized to program origin (`0x0000`). Advanced once per instruction by `ADD16(PC, instrLen)`.
- **Stack Pointer (`SP`):** 16-bit, initialized to `0xAEFF`, grows downward.
- **Flags (`F`):**
  - `Z` (bit 0): Zero (`result == 0`)
  - `C` (bit 1): Unsigned carry-out on `WON`/`WON.C`; unsigned **borrow** (`a < b`) on `LOST`/`LOST.C`/`FAILED`; shifted-out bit on `NO_DEC.*`
  - `N` (bit 2): Negative (bit 7 of result)
  - `V` (bit 3): Signed 8-bit two's-complement overflow

## 5. Codebook Mnemonic Mapping

Every instruction mnemonic is derived exclusively from the 11 outcome labels in `CODEBOOK.md`:

| Codebook Label | Mnemonic Family | Role |
|---|---|---|
| `passed` | `PASS`, `PASS.*` | Data movement, loads, stores, stack push/pop |
| `won` | `WON`, `WON.*` | Addition (`ADD`, `ADC`, `ADDI`, 16-bit pair add) |
| `lost` | `LOST`, `LOST.*` | Subtraction (`SUB`, `SBC`, `SUBI`) |
| `tied` | `TIED`, `TIED.I` | Bitwise AND |
| `other` | `OTHER`, `OTHER.I` | Bitwise OR |
| `refused` | `REFUSED`, `REFUSED.I` | Bitwise XOR |
| `not_stated` | `NOT_STATED` | Bitwise NOT |
| `no_decision` | `NO_DEC.L/R/LC/RC` | 1-bit shifts & rotates through carry |
| `failed` | `FAILED`, `FAILED.I` | Compare (`SUB8` flags only) |
| `safe` | `SAFE`, `SAFE.*` | Unconditional/conditional relative branches, `SAFE.CALL`, `SAFE.RET` |
| `sat_out` | `SAT_OUT`, `SAT_OUT.N`, `SAT_OUT.F` | Halt, NOP, Wait-for-Next-Frame |

## 6. Complete Instruction Set Table

Every instruction pays `112` REDUCEs for its 16-bit `PC = ADD16(PC, size)` increment (except `SAFE.RET` which pops `PC` from the stack). Total gate cost below includes PC increment plus any ALU/address/branch netlist evaluations.

| Opcode | Mnemonic | Operands | Encoding (Bytes) | Size | Flags | REDUCE Cost |
|---|---|---|---|---|---|---|
| `0x00` | `SAT_OUT` | — | `op` | 1 | — | 112 |
| `0x01` | `SAT_OUT.N` | — | `op` | 1 | — | 112 |
| `0x02` | `SAT_OUT.F` | — | `op` | 1 | — | 112 |
| `0x10` | `PASS` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | — | 112 |
| `0x11` | `PASS.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | — | 112 |
| `0x12` | `PASS.LD` | `rd, addr16` | `op`, `rd`, `lo`, `hi` | 4 | — | 112 |
| `0x13` | `PASS.ST` | `addr16, rs` | `op`, `rs`, `lo`, `hi` | 4 | — | 112 |
| `0x14` | `PASS.PI` | `p, imm16` | `op`, `p`, `lo`, `hi` | 4 | — | 112 |
| `0x15` | `PASS.LDP` | `rd, p` | `op`, `(rd<<4)\|p` | 2 | — | 112 |
| `0x16` | `PASS.STP` | `p, rs` | `op`, `(p<<4)\|rs` | 2 | — | 112 |
| `0x17` | `PASS.LDO` | `rd, p, rs` | `op`, `(rd<<4)\|p`, `rs` | 3 | — | 224 (`PC`+`ADD16`) |
| `0x18` | `PASS.STO` | `p, rs, rv` | `op`, `(p<<4)\|rs`, `rv` | 3 | — | 224 (`PC`+`ADD16`) |
| `0x19` | `PASS.LDI` | `rd, p, imm8` | `op`, `(rd<<4)\|p`, `imm8` | 3 | — | 224 (`PC`+`ADD16`) |
| `0x1A` | `PASS.STI` | `p, imm8, rs` | `op`, `(p<<4)\|rs`, `imm8` | 3 | — | 224 (`PC`+`ADD16`) |
| `0x1B` | `PASS.PUSH` | `rs` | `op`, `rs` | 2 | — | 242 (`PC`+`SUB16`) |
| `0x1C` | `PASS.POP` | `rd` | `op`, `rd` | 2 | — | 224 (`PC`+`ADD16`) |
| `0x20` | `WON` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,C,N,V | 180 (`PC`+`ADD8`) |
| `0x21` | `WON.C` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,C,N,V | 180 (`PC`+`ADD8`) |
| `0x22` | `WON.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | Z,C,N,V | 180 (`PC`+`ADD8`) |
| `0x23` | `WON.P` | `p, rs` | `op`, `(p<<4)\|rs` | 2 | — | 224 (`PC`+`ADD16`) |
| `0x24` | `WON.PI` | `p, imm8` | `op`, `p`, `imm8` | 3 | — | 224 (`PC`+`ADD16`) |
| `0x30` | `LOST` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,C,N,V | 190 (`PC`+`SUB8`) |
| `0x31` | `LOST.C` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,C,N,V | 190 (`PC`+`SUB8`) |
| `0x32` | `LOST.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | Z,C,N,V | 190 (`PC`+`SUB8`) |
| `0x40` | `TIED` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,N | 127 (`PC`+`AND8`) |
| `0x41` | `TIED.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | Z,N | 127 (`PC`+`AND8`) |
| `0x42` | `OTHER` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,N | 127 (`PC`+`OR8`) |
| `0x43` | `OTHER.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | Z,N | 127 (`PC`+`OR8`) |
| `0x44` | `REFUSED` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,N | 143 (`PC`+`XOR8`) |
| `0x45` | `REFUSED.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | Z,N | 143 (`PC`+`XOR8`) |
| `0x46` | `NOT_STATED` | `rd` | `op`, `rd` | 2 | Z,N | 127 (`PC`+`NOT8`) |
| `0x50` | `NO_DEC.L` | `rd` | `op`, `rd` | 2 | Z,C,N | 119 (`PC`+`SHL8`) |
| `0x51` | `NO_DEC.R` | `rd` | `op`, `rd` | 2 | Z,C,N | 119 (`PC`+`SHR8`) |
| `0x52` | `NO_DEC.LC` | `rd` | `op`, `rd` | 2 | Z,C,N | 119 (`PC`+`SHL8`) |
| `0x53` | `NO_DEC.RC` | `rd` | `op`, `rd` | 2 | Z,C,N | 119 (`PC`+`SHR8`) |
| `0x60` | `FAILED` | `rd, rs` | `op`, `(rd<<4)\|rs` | 2 | Z,C,N,V | 190 (`PC`+`SUB8`) |
| `0x61` | `FAILED.I` | `rd, imm8` | `op`, `rd`, `imm8` | 3 | Z,C,N,V | 190 (`PC`+`SUB8`) |
| `0x70` | `SAFE` | `rel16` | `op`, `lo`, `hi` | 3 | — | 224 (`PC`+branch `ADD16`) |
| `0x71`–`0x78` | `SAFE.Z/NZ/C/NC/N/NN/GT/LE` | `rel16` | `op`, `lo`, `hi` | 3 | — | 112 (not taken) / 224 (taken) |
| `0x79` | `SAFE.CALL` | `rel16` | `op`, `lo`, `hi` | 3 | — | 484 (`PC`+2×`SUB16`+branch `ADD16`) |
| `0x7A` | `SAFE.RET` | — | `op` | 1 | — | 224 (2×`ADD16` for `SP`) |

## 7. Memory Map & Memory-Mapped I/O

| Address Range | Size | Region |
|---|---|---|
| `0x0000`–`0x7FFF` | 32 KiB | Program code & static ROM tables |
| `0x8000`–`0x9FFF` | 8 KiB | General RAM (variables & arrays) |
| `0xA000`–`0xAEFF` | 3,840 B | Hardware stack (`SP` starts at `0xAEFF`) |
| `0xAF00`–`0xAFFF` | 256 B | Memory-Mapped I/O registers |
| `0xB000`–`0xFAFF` | 19,200 B | Screen buffer (`160 × 120`, 1 quait per pixel at `0xB000 + y*160 + x`) |
| `0xFB00`–`0xFFFF` | 1,280 B | Reserved |

### MMIO Registers (`0xAF00`–`0xAF0C`)

| Address | Name | Access | Description |
|---|---|---|---|
| `0xAF00` | `KEY_STATE_LO` | R | Held keys bitmask: `0`=Left, `1`=Right, `2`=Down, `3`=Up, `4`=Space, `5`=Z, `6`=X, `7`=C |
| `0xAF01` | `KEY_STATE_HI` | R | Held keys bitmask: `0`=Shift, `1`=P, `2`=Esc, `3`=Enter |
| `0xAF02` | `KEY_EVENT_LO` | R/W | Pending key-down edge flags (bits 0–7); write any value to clear |
| `0xAF03` | `KEY_EVENT_HI` | R/W | Pending key-down edge flags (bits 0–3); write any value to clear |
| `0xAF04`–`0xAF05` | `FRAME_LO/HI` | R | 16-bit frame counter incremented once per host frame |
| `0xAF06`–`0xAF09` | `ENTROPY_0..3` | R | 32-bit random seed (`crypto.getRandomValues` in browser; injectable in tests) |
| `0xAF0A`–`0xAF0B` | `HISCORE_LO/HI` | R/W | 16-bit persistent high score (synced with `localStorage` inside `try/catch`) |
| `0xAF0C` | `CONSOLE_OUT` | W | Appends a quyte to the front-panel console buffer |

### Screen Palette (1 Quait per Pixel)

| Quait | Value | RGB Color | Intended Role |
|---|---|---|---|
| `R` | `0` | `#10141F` | Deep midnight background |
| `N` | `1` | `#4E6B8A` | Slate blue (borders, ghost piece, dim labels) |
| `S` | `2` | `#EBA834` | Warm amber (active piece, highlights) |
| `L` | `3` | `#ECF4F8` | Ice white (locked blocks, bright HUD text) |

## 8. Boot ROM Protocol

At power-on (and via **Boot ROM Replay**), the machine:
1. Computes SHA-256 of the embedded verbatim Seat B tape (`tapes.B.digit_string`) and verifies it against `46b55a5972404e6003f2c7f6eb85191e6119b16c8c74c8f9df238d84a2467cba`. Any mismatch halts boot with `TAPE SHA256 REFUSED`.
2. Computes SHA-256 of `JSON.stringify(BOOT_SHAPES)` and verifies it against `576ebccba42407c82ca8f872d2ee71869b23c7582f05f13045229a1cb1443860`.
3. Left-pads the tape with `0`s to a multiple of 4 (`padCount = 3`), chunks it into 105 quytes, slices them into 28 registers according to `BOOT_SHAPES`, and evaluates each register through `REDUCE`.
4. Renders all 28 output masks (4-bit visual bars + base-4 digits) onto the 160×120 screen buffer and checks the SHA-256 of the resulting 56-digit string against `424d6960ebc4c76782ac1700d72ce46040b940d4e2a97761b034ddf9b493fc57`, displaying `ROM OK` or `ROM MISMATCH`.
