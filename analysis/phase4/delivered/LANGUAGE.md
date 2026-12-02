# SafePass Language Reference (`LANGUAGE.md`)

**SafePass** is a structured, C-like 8-bit language that compiles in-page to Murranary assembly. Both the language name (`safe` + `passed`) and every reserved keyword and built-in intrinsic are derived exclusively from the outcome labels in `CODEBOOK.md`.

## 1. Keywords & Codebook Mapping

| Keyword | Meaning | Codebook Label |
|---|---|---|
| `passed` | Declare 8-bit mutable variable or 1D RAM array | `passed` |
| `tied` | Declare compile-time constant or ROM byte array | `tied` |
| `won` | Declare a function | `won` |
| `sat_out` | Return from a function (`sat_out expr;` or `sat_out;`) | `sat_out` |
| `safe` | Conditional branch (`if`) | `safe` |
| `other` | Alternate branch (`else` / `other safe`) | `other` |
| `no_decision` | Loop (`while`) | `no_decision` |
| `refused` | Exit innermost loop (`break`) | `refused` |
| `failed` | Jump to loop condition (`continue`) | `failed` |

## 2. Built-in Intrinsics

| Intrinsic | Signature | Behavior |
|---|---|---|
| `not_stated` | `not_stated(addr16)` or `not_stated(hi, lo)` | Read 1 quyte from 16-bit memory / MMIO address |
| `lost` | `lost(addr16, val)` or `lost(hi, lo, val)` | Write 1 quyte to 16-bit memory / MMIO address |
| `lost_off` | `lost_off(hi, lo, off8, val)` | Write `val` to `ADD16((hi<<8)\|lo, off8)` via `PASS.STO` |
| `passed_out` | `passed_out(val)` | Write `val` to `MMIO_CONSOLE` (`0xAF0C`) |
| `sat_out_frame` | `sat_out_frame()` | Emit `SAT_OUT.F` (yield CPU until next host frame) |
| `sat_out_halt` | `sat_out_halt()` | Emit `SAT_OUT` (halt CPU) |

## 3. Literals & Types

- All runtime values are unsigned 8-bit **quytes** (`0`–`255`).
- **Numeric literals:** decimal (`42`), hexadecimal (`0x2A`), 4-letter quait literals (`0qNNSN`), and character literals (`'A'`, `'\n'`, `'\0'`).
- **Comments:** `// line comment` and `/* block comment */`.

## 4. Declarations & Memory Layout

- **Constants:** `tied NAME = 160;` (substituted at compile time; 16-bit constants permitted for MMIO addresses).
- **ROM Byte Arrays:** `tied table[] = { 1, 2, 3 };` (emitted as `.byte` data in program ROM `0x0000`–`0x7FFF`; read-only).
- **Global Variables & RAM Arrays:** `passed x = 5;` and `passed board[220];` (allocated sequentially in RAM starting at `0x8000`).
- **Functions & Locals:** `won add(a, b) { passed t = a + b; sat_out t; }`.
  - Every program must define `won main()`.
  - Parameters and local variables are allocated static per-function RAM slots for compact, low-REDUCE direct addressing (`PASS.LD` / `PASS.ST`). Call return addresses and expression temporaries use the hardware stack (`SAFE.CALL` / `SAFE.RET`, `PASS.PUSH` / `PASS.POP`). Consequently, SafePass functions are non-recursive (recursive algorithms can use explicit arrays or Murranary assembly).

## 5. Operators & Precedence (lowest to highest)

1. `|` (bitwise OR)
2. `^` (bitwise XOR)
3. `&` (bitwise AND)
4. `==`, `!=` (equality, yields `1` or `0`)
5. `<`, `>`, `<=`, `>=` (unsigned 8-bit comparison, yields `1` or `0`)
6. `<<`, `>>` (logical bit shift; constant shift counts unroll to `NO_DEC.L`/`NO_DEC.R`)
7. `+`, `-` (8-bit wrapping addition / subtraction)
8. Unary `~` (bitwise NOT), `-` (two's-complement negate), `!` (logical NOT)
9. Primary: literals, variables, `arr[idx]`, `fn(args...)`, `(expr)`

## 6. Error Reporting

The tokenizer, parser, and code generator report syntax and semantic errors (unexpected token, unclosed block, undeclared identifier/function, wrong argument count, write to constant/ROM array, `refused`/`failed` outside a loop) prefixed with the exact 1-based source line number (`Line N: ...`).

## 7. Example

```
tied LIMIT = 8;
passed vals[8];

won mix(a, b) {
  sat_out ((a + b) ^ 1) >> 1;
}

won main() {
  passed i = 0;
  no_decision (i < LIMIT) {
    vals[i] = mix(i << 1, 3);
    passed_out(vals[i]);
    i = i + 1;
  }
  sat_out_halt();
}
```
