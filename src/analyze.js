// Step 4 (PROTOCOL.md sections 5-6): join scores with labels and compute the stratified AUC with a cluster bootstrap over links.
// Usage: node analyze.js <links.json> <scores.tsv> <labels.tsv> [--class 777|wide] [--d 5] [--score S1|S2|S1>=2|S1>=3|S2>=1|any]
//        [--boot 10000] [--json]
// A crossing: target aircraft within D km of the path at 2-98% of its length during the slot. Clean slot: no target aircraft
// within 20 km. Controls: clean scored slots on the same link within +-30 min, outside +-4 min; at least 4.
'use strict';
const fs = require('fs');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const [linksFile, scoresFile, labelsFile] = process.argv.slice(2);
const CLS = arg('class', '777'), D = +arg('d', 5), SCORE = arg('score', 'S1'), BOOT = +arg('boot', 10000);
const NEAR = 20, WIN = 1800, EXCL = 240, MIN_CTRL = 4;

// v1.3: read files in pieces cut at line ends (pooled files pass Node's maximum string length), and keep labels per link, then
// per slot (one Map holds at most 2^24 entries; the pooled labels have more). Same rows, same values, same order.
function* lines(file) {
  const raw = fs.readFileSync(file);
  for (let p = 0; p < raw.length;) {
    let e = Math.min(p + (64 << 20), raw.length);
    if (e < raw.length) e = raw.indexOf(10, e) + 1 || raw.length;
    yield* raw.toString('utf8', p, e).split('\n');
    p = e;
  }
}
const links = new Map(JSON.parse(fs.readFileSync(linksFile, 'utf8')).map(l => [l.id, l]));
const labels = new Map();   // link id text -> Map(slot text -> [d, frac])
for (const line of lines(labelsFile)) {
  if (!line) continue;
  const c = line.split('\t');
  const d = CLS === '777' ? c[2] : c[4], f = CLS === '777' ? c[3] : c[5];
  if (d === '') continue;
  let m = labels.get(c[0]); if (!m) labels.set(c[0], m = new Map());
  m.set(c[1], [+d, +f]);   // text keys: pooled link ids x 1e10 would pass 2^53
}
const val = (S1, S2) => {
  switch (SCORE) {
    case 'S1': return S1; case 'S2': return S2;
    case 'S1>=2': return S1 >= 2 ? 1 : 0; case 'S1>=3': return S1 >= 3 ? 1 : 0;
    case 'S2>=1': return S2 >= 1 ? 1 : 0; case 'any': return S1 >= 2 || S2 >= 1 ? 1 : 0;
  }
  throw new Error('unknown score ' + SCORE);
};
// per link: scored slots [t, value, label: 1 crossing, 0 clean, -1 neither, frac]
const per = new Map();
for (const line of lines(scoresFile)) {
  if (!line) continue;
  const c = line.split('\t');
  if (c[4] === '') continue;
  const id = +c[0], t = +c[1];
  const lm = labels.get(c[0]), lab = lm && lm.get(c[1]);
  let kind = 0, frac = null;
  if (lab) {
    if (lab[0] <= D && lab[1] >= 0.02 && lab[1] <= 0.98) { kind = 1; frac = lab[1]; }
    else if (lab[0] <= NEAR) kind = -1;   // a target within 20 km but not a crossing: neither crossing nor clean
  }
  let a = per.get(id); if (!a) per.set(id, a = []);
  a.push([t, val(+c[4], +c[5]), kind, frac]);
}

// contributions: one per crossing with enough controls
const contrib = [];   // [linkId, share, km, band, frac]
for (const [id, a] of per) {
  a.sort((x, y) => x[0] - y[0]);
  for (const x of a) {
    if (x[2] !== 1) continue;
    let lower = 0, ties = 0, n = 0;
    for (const y of a) {
      if (y[2] !== 0) continue;
      const dt = Math.abs(y[0] - x[0]);
      if (dt > WIN || dt <= EXCL) continue;
      n++;
      if (y[1] < x[1]) lower++; else if (y[1] === x[1]) ties++;
    }
    if (n < MIN_CTRL) continue;
    const L = links.get(id);
    contrib.push([id, (lower + 0.5 * ties) / n, L.km, L.band, x[3]]);
  }
}

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function summarise(rows) {
  if (!rows.length) return { crossings: 0 };
  const byLink = new Map();
  for (const r of rows) { let g = byLink.get(r[0]); if (!g) byLink.set(r[0], g = [0, 0]); g[0] += r[1]; g[1]++; }
  const G = [...byLink.values()];
  const auc = rows.reduce((s, r) => s + r[1], 0) / rows.length;
  const rnd = mulberry32(370), bs = [];
  for (let b = 0; b < BOOT; b++) {
    let s = 0, n = 0;
    for (let i = 0; i < G.length; i++) { const g = G[Math.floor(rnd() * G.length)]; s += g[0]; n += g[1]; }
    bs.push(s / n);
  }
  bs.sort((x, y) => x - y);
  return { crossings: rows.length, links: G.length, auc: +auc.toFixed(4), ci95: [+bs[Math.floor(0.025 * BOOT)].toFixed(4), +bs[Math.ceil(0.975 * BOOT) - 1].toFixed(4)] };
}
const res = {
  class: CLS, d_km: D, score: SCORE,
  all: summarise(contrib),
  path_under_1000km: summarise(contrib.filter(r => r[2] < 1000)),
  path_1000_3000km: summarise(contrib.filter(r => r[2] >= 1000 && r[2] <= 3000)),
  path_over_3000km: summarise(contrib.filter(r => r[2] > 3000)),
  near_ends_10pct: summarise(contrib.filter(r => r[4] < 0.1 || r[4] > 0.9)),
  middle_80pct: summarise(contrib.filter(r => r[4] >= 0.1 && r[4] <= 0.9)),
  bands: Object.fromEntries([...new Set(contrib.map(r => r[3]))].sort((a, b) => a - b).map(b => [b, contrib.filter(r => r[3] === b)]).filter(([, r]) => r.length >= 30).map(([b, r]) => [b, summarise(r)])),
};
console.log(JSON.stringify(res, null, arg('json') ? 0 : 1));
