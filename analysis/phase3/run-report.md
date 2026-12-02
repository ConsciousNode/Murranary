# Phase 3 Tape Runner Report

- **Schema version:** `phase3-tape-runner-v1`
- **Verification passed:** yes
- **Seat-eligible episodes (shapes count):** 77
- **Total shape words (sum of n_k):** 308
- **Seats order (positions 1–4):** 1=`G`, 2=`B`, 3=`C`, 4=`D`
- **Focal seat (controls source):** `B`
- **Control RNG seed:** 20261129

## Shapes

`[4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]`

## Tape Run Summary

| Tape | Input Len | Pad 0s | Words | Registers | Partial Last | Unused Words | Pos 1 (G) | Pos 2 (B) | Pos 3 (C) | Pos 4 (D) | Multi-Bit Masks | Output SHA-256 |
|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---|
| Seat `G` | 297 | 3 | 75 | 19 | yes | 0 | 8 | 6 | 7 | 7 | 7 | `180fd5e36d0a824b62888460b9f704fe35eb3adbf97cfbd7cb94bf043a4b71d6` |
| Seat `B` | 290 | 2 | 73 | 19 | yes | 0 | 4 | 9 | 3 | 11 | 5 | `200fb73fa8a59b921266b4c9b4d54107dee47b24032158823fba8f509ae7bad3` |
| Seat `C` | 294 | 2 | 74 | 19 | yes | 0 | 8 | 11 | 7 | 7 | 10 | `bab4e87265cb2b1c3f6e81e50e85065896f7cf7a44fe4276b09ab2858e314c47` |
| Seat `D` | 295 | 1 | 74 | 19 | yes | 0 | 8 | 7 | 7 | 8 | 8 | `c04d5bf5a1d1b3e28aacba6a0a64f5e51e83b852d68891c590c7b241cb2ac8ea` |
| Control: Shuffled | 290 | 2 | 73 | 19 | yes | 0 | 7 | 8 | 6 | 12 | 12 | `5bab0f5bea5f8400660718b760dbb12eb36b1f5abf4bc5dff5f6dee35292dc9a` |
| Control: Random | 290 | 2 | 73 | 19 | yes | 0 | 8 | 7 | 5 | 7 | 6 | `17c099f8e7aa6676e797671561f6c31e2f7a7c8bf05f2cec32fc3eb20c0d8885` |

## Output Digit Strings

- **Seat `G`** (length 38, sha256 `180fd5e36d0a824b62888460b9f704fe35eb3adbf97cfbd7cb94bf043a4b71d6`): `30012001032020102213113010230220020102`
- **Seat `B`** (length 38, sha256 `200fb73fa8a59b921266b4c9b4d54107dee47b24032158823fba8f509ae7bad3`): `01102010011101010120331101120110013210`
- **Seat `C`** (length 38, sha256 `bab4e87265cb2b1c3f6e81e50e85065896f7cf7a44fe4276b09ab2858e314c47`): `21123002101010201313031023102011203023`
- **Seat `D`** (length 38, sha256 `c04d5bf5a1d1b3e28aacba6a0a64f5e51e83b852d68891c590c7b241cb2ac8ea`): `01101022010131102012202110100222232303`
- **Control: Shuffled** (length 38, sha256 `5bab0f5bea5f8400660718b760dbb12eb36b1f5abf4bc5dff5f6dee35292dc9a`): `30311101012021210302111302031020112112`
- **Control: Random** (length 38, sha256 `17c099f8e7aa6676e797671561f6c31e2f7a7c8bf05f2cec32fc3eb20c0d8885`): `20012010222001130210021020210230113101`
