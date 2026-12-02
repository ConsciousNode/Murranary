# Phase 3 Lifts Provenance

- **Lift source:** `analysis/phase2b/pipeline.js` (sha256 `99ec7039d55521b614a1f8cfa1498300f3446a425323e667a973aef9c8f79aff`)
- **Total lifted functions:** 14 (14 in `runner.js`, 0 in `recompute.js`)
- **Unchanged (byte-identical, verified by Test 1):** 14
- **Changed:** 0

| Target File | Line | Source File | Function | Status |
|---|---:|---|---|---|
| `runner.js` | 45 | `pipeline.js` | `createRng` | unchanged |
| `runner.js` | 56 | `pipeline.js` | `sha256` | unchanged |
| `runner.js` | 61 | `pipeline.js` | `canonicalStringify` | unchanged |
| `runner.js` | 73 | `pipeline.js` | `getEpisodeKey` | unchanged |
| `runner.js` | 87 | `pipeline.js` | `mergeCollections` | unchanged |
| `runner.js` | 120 | `pipeline.js` | `applyDerivedSafe` | unchanged |
| `runner.js` | 149 | `pipeline.js` | `compareCodePoint` | unchanged |
| `runner.js` | 156 | `pipeline.js` | `fisherYatesShuffle` | unchanged |
| `runner.js` | 167 | `pipeline.js` | `compareEpisodesAirOrder` | unchanged |
| `runner.js` | 181 | `pipeline.js` | `getSeasonLabel` | unchanged |
| `runner.js` | 187 | `pipeline.js` | `mapOutcomeToDigit` | unchanged |
| `runner.js` | 198 | `pipeline.js` | `validateSeatsConfig` | unchanged |
| `runner.js` | 224 | `pipeline.js` | `evaluateSeatEligibility` | unchanged |
| `runner.js` | 288 | `pipeline.js` | `codeEpisode` | unchanged |

Note: `recompute.js` contains 0 lifted functions and shares 0 function names with `runner.js`.
