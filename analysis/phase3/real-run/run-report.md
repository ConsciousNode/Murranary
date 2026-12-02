# Phase 3 Tape Runner Report

- **Schema version:** `phase3-tape-runner-v1`
- **Verification passed:** yes
- **Seat-eligible episodes (shapes count):** 222
- **Total shape words (sum of n_k):** 574
- **Seats order (positions 1–4):** 1=`G`, 2=`B`, 3=`C`, 4=`D`
- **Focal seat (controls source):** `B`
- **Control RNG seed:** 20261129

## Shapes

`[4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 4, 5, 4, 4, 4, 3, 3, 3, 3, 3, 4, 3, 4, 4, 4, 6, 3, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 3, 2, 3, 3, 2, 3, 3, 2, 2, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 2, 2, 2, 3, 2, 3, 2, 3, 2, 2, 2, 3, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 2, 2, 2, 2, 3, 2, 2, 3, 2, 3, 2, 2, 2, 2, 3, 2, 2, 3, 2, 3, 3, 2, 2, 3, 3, 3, 3, 3, 2, 2, 3, 2, 2, 2, 3, 2, 2, 2, 3, 2, 5, 2, 2, 3, 2, 3, 3, 2, 2, 3, 3, 2, 3, 2, 2, 2, 2, 2, 3, 2, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2, 3, 2, 3, 3, 2, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 4]`

## Tape Run Summary

| Tape | Input Len | Pad 0s | Words | Registers | Partial Last | Unused Words | Pos 1 (G) | Pos 2 (B) | Pos 3 (C) | Pos 4 (D) | Multi-Bit Masks | Output SHA-256 |
|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---|
| Seat `G` | 388 | 0 | 97 | 26 | yes | 0 | 9 | 15 | 9 | 12 | 13 | `23837df35be47b2870b486a616f35b9f58415e8569c53f99b45a83e1eddc279c` |
| Seat `B` | 417 | 3 | 105 | 28 | yes | 0 | 12 | 15 | 13 | 13 | 15 | `424d6960ebc4c76782ac1700d72ce46040b940d4e2a97761b034ddf9b493fc57` |
| Seat `C` | 390 | 2 | 98 | 26 | yes | 0 | 11 | 11 | 12 | 8 | 11 | `5bedad405a3f6820e60bfb3fae13ad0b9dc0ecd1f147e27af80af1eb65a57ed7` |
| Seat `D` | 390 | 2 | 98 | 26 | yes | 0 | 12 | 14 | 6 | 13 | 13 | `49c26c96646cce980af12f09df7ba1ef1d2fdcd2aee41666280792c65f5e3330` |
| Control: Shuffled | 417 | 3 | 105 | 28 | yes | 0 | 7 | 14 | 12 | 11 | 12 | `57f47bf6c4257feeb89d76187d91f2492db1ae5eb24e64ba02ed9e3cf9e47e05` |
| Control: Random | 417 | 3 | 105 | 28 | yes | 0 | 14 | 12 | 12 | 8 | 13 | `e323c21f227541619407b0a559b0a93f592b66c1a882ead807d1c1302026f8ad` |

## Output Digit Strings

- **Seat `G`** (length 52, sha256 `23837df35be47b2870b486a616f35b9f58415e8569c53f99b45a83e1eddc279c`): `0112323001010123120210201013011011122020013130133013`
- **Seat `B`** (length 56, sha256 `424d6960ebc4c76782ac1700d72ce46040b940d4e2a97761b034ddf9b493fc57`): `02201123101010210202132022113301210112023321103233103013`
- **Seat `C`** (length 52, sha256 `5bedad405a3f6820e60bfb3fae13ad0b9dc0ecd1f147e27af80af1eb65a57ed7`): `0230202202010120121210210203100132233320203210110210`
- **Seat `D`** (length 52, sha256 `49c26c96646cce980af12f09df7ba1ef1d2fdcd2aee41666280792c65f5e3330`): `2110122020011022302101100210331102131101313120102131`
- **Control: Shuffled** (length 56, sha256 `57f47bf6c4257feeb89d76187d91f2492db1ae5eb24e64ba02ed9e3cf9e47e05`): `02101011112203320120031220201010110101120102130222101033`
- **Control: Random** (length 56, sha256 `e323c21f227541619407b0a559b0a93f592b66c1a882ead807d1c1302026f8ad`): `30321002111022232102010210200122222031120130201202332010`
