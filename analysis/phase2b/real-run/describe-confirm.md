# Phase 2b confirmation-half descriptives

- Eligible confirmation episodes: 109
- Explore report sha256: `c8d9b9ef3911945ec1452f36cc54855d8bef1e97e5703bb3d078899a524d1ce8`

| Seat | Regular | R | N | S | L | Missing | P(L) | TVD from b |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `G` | Gatto | 9 | 82 | 22 | 79 | 89 | 0.411458 | 0.123485 |
| `B` | Murray | 12 | 80 | 21 | 84 | 84 | 0.426396 | 0.097000 |
| `C` | Quinn | 24 | 70 | 21 | 84 | 82 | 0.422111 | 0.058725 |
| `D` | Vulcano | 14 | 64 | 25 | 81 | 97 | 0.440217 | 0.065514 |

- **H-A** (TVD(D,b) < TVD(C,b) and TVD(D,b) < TVD(G,b)): D 0.065514, C 0.058725, G 0.123485 → **fails**
- **H-B** (L share of B and D both above L share of C and G): B 0.426396, D 0.440217, C 0.422111, G 0.411458 → **holds**
