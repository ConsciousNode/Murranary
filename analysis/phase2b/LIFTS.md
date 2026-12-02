# Phase 2b Lifted Code Inventory (`LIFTS.md`)

Every function lifted from an attached Phase 2a file is inlined with a `// LIFT:` provenance comment and catalogued below.

## `pipeline.js`

| Function | Source File | Source Symbol | Status | Notes |
|---|---|---|---|---|
| `createRng` | `radix.js` | `createRng` | Unchanged | Mulberry32 deterministic PRNG |
| `sha256` | `radix.js` | `sha256` | Unchanged | UTF-8 SHA-256 hex digest via Node `crypto` |
| `canonicalStringify` | `radix.js` | `canonicalStringify` | Unchanged | Key-sorted canonical JSON serialization for duplicate-episode checks |
| `getEpisodeKey` | `radix.js` | `getEpisodeKey` | Changed | Maps `title:British Invasion` to `BritishInvasion` per Phase 2b binding spec |
| `mergeCollections` | `radix.js` | `mergeCollections` | Unchanged | Deduplicates identical episodes and refuses conflicting duplicates |
| `applyDerivedSafe` | `radix.js` | `step1IngestCollection` (derived-safe logic) | Changed | Extracted per-challenge helper returning `{ outcome, derived }` without blinding |
| `quantile` | `radix.js` | `quantile` | Unchanged | Linear-interpolation quantile for 95% bootstrap percentile CI |

## `recompute.js`

Only the two lifts permitted by the binding prompt (each lifted independently from `radix.js`, with zero shared code or `require` between `pipeline.js` and `recompute.js`):

| Function | Source File | Source Symbol | Status | Notes |
|---|---|---|---|---|
| `createRng` | `radix.js` | `createRng` | Unchanged | Mulberry32 deterministic PRNG |
| `applyDerivedSafe` | `radix.js` | `step1IngestCollection` (derived-safe logic) | Changed | Standalone per-challenge derived-safe coding for blind recompute |

## `synth.js`

| Function | Source File | Source Symbol | Status | Notes |
|---|---|---|---|---|
| `createRng` | `radix.js` | `createRng` | Unchanged | Mulberry32 deterministic PRNG |
| `sha256` | `radix.js` | `sha256` | Unchanged | UTF-8 SHA-256 hex digest for `halves.json` hashes |
| `sampleFromDistribution` | `synth.js` (Phase 2a) | `sampleFromDistribution` | Unchanged | Categorical sampler from normalized probabilities |
| `normalizeFrequencies` | `synth.js` (Phase 2a) | `normalizeFrequencies` | Unchanged | Normalizes positive frequency weights to sum to 1 |
