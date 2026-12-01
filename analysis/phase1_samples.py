"""Phase 1 sampling, as preregistered (PREREGISTRATION.md: re-collection sample, and the
exploration/confirmation halves). Pooled only: outcomes are read by challenge, never by Joker.
Seed 20261129. Deterministic: rerunning gives the same lists."""
import json, glob, random, hashlib, collections as C
SEED = 20261129
files = ['data/delivered/s2 results.json'] + sorted(glob.glob('data/delivered/results_s*.json')) + ['data/delivered/results_british_invasion.json']
eps = {}
for f in files:
    for e in json.load(open(f))['episodes']:
        k = f"S{e['season']}E{e['episode']}" if isinstance(e['season'], int) else 'BritishInvasion'
        eps[k] = e
def order(k): return (1, 0, 0) if k == 'BritishInvasion' else (0, *map(int, k[1:].split('E')))
keys = sorted(eps, key=order)
share = C.Counter(); nch = 0; has = C.defaultdict(set)
for k in keys:
    for c in eps[k]['challenges']:
        outs = {r['result'] for r in c['results'].values() if r['result'] != 'not_stated'}
        if not outs: continue
        nch += 1
        for o in outs: share[o] += 1; has[o].add(k)
base = sorted(random.Random(SEED).sample(keys, round(0.10 * len(keys))), key=order)
rare = sorted(o for o, n in share.items() if n / nch < 0.05)
extra = {}
for o in rare:
    pool = [k for k in keys if k in has[o] and k not in base]
    extra[o] = sorted(random.Random(f"{SEED}-{o}").sample(pool, min(20, len(pool))), key=order)
recollect = sorted(set(base) | {k for v in extra.values() for k in v}, key=order)
halves = {'exploration': [], 'confirmation': []}
seasons = C.defaultdict(list)
for k in keys: seasons['BI' if k == 'BritishInvasion' else k.split('E')[0]].append(k)
for s in sorted(seasons):
    ks = seasons[s][:]; random.Random(f"{SEED}-{s}").shuffle(ks)
    h = len(ks) // 2 + (len(ks) % 2) * random.Random(f"{SEED}-{s}-odd").randint(0, 1)
    halves['exploration'] += ks[:h]; halves['confirmation'] += ks[h:]
for n in halves: halves[n].sort(key=order)
out = {'seed': SEED, 'n_episodes': len(keys), 'n_counted_challenges': nch,
       'challenge_share_by_outcome': {o: round(n / nch, 4) for o, n in sorted(share.items())},
       'rare_outcomes_under_5pct': rare, 'recollection_base_10pct': base, 'recollection_rare_extra': extra,
       'recollection_all': recollect, 'halves': halves,
       'halves_sha256': {n: hashlib.sha256('\n'.join(v).encode()).hexdigest() for n, v in halves.items()},
       'input_sha256': {f: hashlib.sha256(open(f, 'rb').read()).hexdigest() for f in files}}
json.dump(out, open('analysis/phase1_samples.json', 'w'), indent=1)
print(json.dumps({k: out[k] for k in ['n_episodes', 'n_counted_challenges', 'challenge_share_by_outcome', 'rare_outcomes_under_5pct']}, indent=1))
print('recollect', len(recollect), 'base', len(base), {o: len(v) for o, v in extra.items()}, 'halves', {n: len(v) for n, v in halves.items()})
