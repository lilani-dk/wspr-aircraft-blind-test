// QTR901 single-flight test (see PROTOCOL-QTR901.md).
// usage: node qtr901/test.js <spots.tsv> <track.json> <date YYYY-MM-DD> <out.json> [--inject dB,share]
// Scores every WSPR spot with the authors' own anomaly measure (deviation of SNR from the link's mean over +-3 h, in
// standard deviations), finds the links whose great circle (short or long path) passes within D of the aircraft during
// the transmission, and compares them with the same measure on links crossing 351 decoy tracks: the true track rotated
// in longitude by 5..355 degrees, same slots, same times.
const fs = require('fs');
const [spotsFile, trackFile, day, outFile] = process.argv.slice(2);
const injArg = process.argv.indexOf('--inject') > 0 ? process.argv[process.argv.indexOf('--inject') + 1].split(',').map(Number) : null;

const R = 6371.0088, NMI = 1.852;
const D2 = 2 * NMI, D1 = 1 * NMI, END_KM = 100, WIN = 3 * 3600, MIN_N = 10, ANOM = 0.75;
const DECOYS = []; for (let k = 5; k <= 355; k++) DECOYS.push(k);
// the authors' 23 slots (results table): 15:08-15:38, 17:22-17:26, 18:32-18:38
const THEIR = []; for (let m = 15 * 60 + 8; m <= 15 * 60 + 38; m += 2) THEIR.push(m * 60);
for (const m of [17 * 60 + 22, 17 * 60 + 24, 17 * 60 + 26, 18 * 60 + 32, 18 * 60 + 34, 18 * 60 + 36, 18 * 60 + 38]) THEIR.push(m * 60);

// ---------- random numbers (seeded) ----------
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- geometry and true position (truth.js) ----------
const { vec, cross, dot, norm, angle, makeTruth } = require('./truth');
const T = JSON.parse(fs.readFileSync(trackFile, 'utf8'));
const truth = makeTruth(T);
// slots: every 2-min slot from 12:00 to 24:00 whose whole transmission (t+1 s .. t+111.6 s) has a true position
const slots = [];
for (let t0 = 12 * 3600; t0 < 24 * 3600; t0 += 120) { const sl = truth.slot(t0); if (sl) slots.push({ ...sl, their: THEIR.includes(t0) }); }

// ---------- spots ----------

const lines = fs.readFileSync(spotsFile, 'utf8').split('\n');
const H = lines[0].split('\t'), ix = n => H.indexOf(n);
const [iT, iB, iTS, iTL, iTLa, iTLo, iRS, iRL, iRLa, iRLo, iSN, iDR] = ['time', 'band', 'tx_sign', 'tx_loc', 'tx_lat', 'tx_lon', 'rx_sign', 'rx_loc', 'rx_lat', 'rx_lon', 'snr', 'drift'].map(ix);
const base = Date.parse(day + 'T00:00:00Z') / 1000;
const linkId = new Map(), links = [];
const S = { t: [], link: [], snr: [], drift: [], A: [], B: [], loc6: [] };
const seen = new Set();
for (let i = 1; i < lines.length; i++) {
  const f = lines[i].split('\t'); if (f.length < H.length) continue;
  const t = Date.parse(f[iT].replace(' ', 'T') + 'Z') / 1000 - base;
  const key = f[iTS] + '|' + f[iRS] + '|' + f[iB];
  const dkey = key + '|' + t; if (seen.has(dkey)) continue; seen.add(dkey);
  let id = linkId.get(key); if (id === undefined) { id = links.length; linkId.set(key, id); links.push({ key, idx: [] }); }
  links[id].idx.push(S.t.length);
  S.t.push(t); S.link.push(id); S.snr.push(+f[iSN]); S.drift.push(+f[iDR]);
  S.A.push(+f[iTLa], +f[iTLo]); S.B.push(+f[iRLa], +f[iRLo]);
  S.loc6.push(f[iTL].length >= 6 && f[iRL].length >= 6);
}
seen.clear();

const bySlot = new Map(); for (let i = 0; i < S.t.length; i++) { if (!bySlot.has(S.t[i])) bySlot.set(S.t[i], []); bySlot.get(S.t[i]).push(i); }

// ---------- crossings for the true track (set 0) and each decoy (set j) ----------
const rotate = (p, k) => vec(p.lat, p.lon + k);
const sets = [0, ...DECOYS];
const X = sets.map(() => []);  // per set: {i, d, arc, slot}
const sinD2 = Math.sin(D2 / R);
for (const sl of slots) {
  const idx = (bySlot.get(sl.t0) || []).map(i => {  // per spot: endpoints and the unit normal of its great circle
    const A = vec(S.A[2 * i], S.A[2 * i + 1]), B = vec(S.B[2 * i], S.B[2 * i + 1]), ab = angle(A, B);
    return ab * R < 1 ? null : { i, A, B, ab, N: norm(cross(A, B)) };
  }).filter(Boolean);
  for (let si = 0; si < sets.length; si++) {
    const P = sl.samples.map(p => rotate(p, sets[si])), Pm = P[6], K = P.length;
    const px = P.map(p => p[0]), py = P.map(p => p[1]), pz = P.map(p => p[2]);
    for (const o of idx) {
      const n0 = o.N[0], n1 = o.N[1], n2 = o.N[2];
      let mn = Infinity, kmin = 0, prev = 0, zero = false;
      for (let k = 0; k < K; k++) { const s = px[k] * n0 + py[k] * n1 + pz[k] * n2; if (k && (s > 0) !== (prev > 0)) zero = true; prev = s; const a = s < 0 ? -s : s; if (a < mn) { mn = a; kmin = k; } }
      if (!zero && mn > sinD2) continue;
      const d = zero ? 0 : R * Math.asin(Math.min(1, mn));
      const { i, A, B, ab, N } = o;
      const near = Math.min(angle(Pm, A), angle(Pm, B)) * R;
      const Pk = P[kmin], s = dot(Pk, N), foot = norm(Pk.map((x, q) => x - s * N[q]));
      const arc = Math.abs(angle(A, foot) + angle(foot, B) - ab) < 1e-6 ? 'short' : 'long';
      X[si].push({ i, d, arc, near, slot: sl.t0, kind: sl.kind, their: sl.their });
    }
  }
}


// ---------- optional injected effect (practice day only) ----------
let injected = 0;
if (injArg) { const rnd = mulberry32(99); for (const c of X[0]) if (rnd() < injArg[1]) { S.snr[c.i] += injArg[0]; injected++; } }

// ---------- the authors' anomaly measure ----------
const devCache = new Map(), driftCache = new Map();
function window(i) { const L = links[S.link[i]].idx, t = S.t[i]; return L.filter(j => Math.abs(S.t[j] - t) <= WIN); }
function dev(i) {
  if (devCache.has(i)) return devCache.get(i);
  const w = window(i); let v = null;
  if (w.length >= MIN_N) { const m = w.reduce((s, j) => s + S.snr[j], 0) / w.length; const sd = Math.sqrt(w.reduce((s, j) => s + (S.snr[j] - m) ** 2, 0) / (w.length - 1)); if (sd > 0) v = (S.snr[i] - m) / sd; }
  devCache.set(i, v); return v;
}
function driftDev(i) {
  if (driftCache.has(i)) return driftCache.get(i);
  const w = window(i); let v = null;
  if (w.length >= MIN_N) { const d = w.map(j => S.drift[j]).sort((a, b) => a - b); v = Math.abs(S.drift[i] - d[Math.floor(d.length / 2)]); }
  driftCache.set(i, v); return v;
}

// ---------- AUC, bootstrap ----------
function aucVs(x, ySorted) {  // P(x > y) + 0.5 P(x = y)
  let s = 0; for (const v of x) { let lo = 0, hi = ySorted.length; while (lo < hi) { const m = lo + hi >> 1; if (ySorted[m] < v) lo = m + 1; else hi = m; } let e = lo; while (e < ySorted.length && ySorted[e] === v) e++; s += lo + 0.5 * (e - lo); }
  return s / (x.length * ySorted.length);
}
function boot(items, ySorted, n, seed) {  // cluster bootstrap over links of the tested set
  const byLink = new Map(); for (const c of items) { if (!byLink.has(c.link)) byLink.set(c.link, []); byLink.get(c.link).push(c.v); }
  const groups = [...byLink.values()], rnd = mulberry32(seed), a = [];
  for (let b = 0; b < n; b++) { const x = []; for (let g = 0; g < groups.length; g++) x.push(...groups[Math.floor(rnd() * groups.length)]); a.push(aucVs(x, ySorted)); }
  a.sort((p, q) => p - q); return [a[Math.floor(0.025 * n)], a[Math.floor(0.975 * n) - 1]];
}
function analysis(name, keep, score, D) {
  const per = X.map(list => list.filter(c => c.d <= D && keep(c)).map(c => ({ v: score(c.i), link: S.link[c.i], c })).filter(o => o.v !== null));
  const real = per[0], pooled = per.slice(1).flat().map(o => o.v).sort((a, b) => a - b);
  if (!real.length || !pooled.length) return { name, n: real.length, decoy_n: pooled.length, auc: null };
  const auc = aucVs(real.map(o => o.v), pooled), ci = boot(real, pooled, 10000, 370);
  // each decoy against the other decoys, for the rank check
  // AUC of decoy d against all other decoys: count below v among the others = count in pooled - count in d itself
  const less = (arr, v) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = lo + hi >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } let e = lo; while (e < arr.length && arr[e] === v) e++; return lo + 0.5 * (e - lo); };
  const dAuc = per.slice(1).map(d => { if (!d.length) return null; const own = d.map(o => o.v).sort((a, b) => a - b), nOthers = pooled.length - own.length; let s = 0; for (const v of own) s += less(pooled, v) - less(own, v); return s / (own.length * nOthers); }).filter(v => v !== null);
  const p = (1 + dAuc.filter(v => v >= auc).length) / (1 + dAuc.length);
  const k180 = per[DECOYS.indexOf(180) + 1]; let nul = null;
  if (k180.length) { const others = per.slice(1).filter(o => o !== k180).flat().map(o => o.v).sort((a, b) => a - b); nul = { n: k180.length, auc: aucVs(k180.map(o => o.v), others), ci: boot(k180, others, 10000, 371) }; }
  const anomShare = a => a.length ? a.filter(o => o.v >= ANOM).length / a.length : null;
  return { name, D_km: D, n: real.length, links: new Set(real.map(o => o.link)).size, decoy_n: pooled.length,
    decoy_n_per_decoy_mean: pooled.length / DECOYS.length, auc, ci95: ci, rank_p: p,
    share_anomalous_real: anomShare(real), share_anomalous_decoys: anomShare(per.slice(1).flat()), null_check_180: nul };
}
const absDev = i => { const v = dev(i); return v === null ? null : Math.abs(v); };
const primaryKeep = c => c.kind === 'dense' && S.loc6[c.i] && c.near >= END_KM;
const out = { protocol: 'PROTOCOL-QTR901.md v1.0', day, spots: S.t.length, links: links.length,
  slots: { all: slots.length, dense: slots.filter(s => s.kind === 'dense').length, route: slots.filter(s => s.kind === 'route').length, their_with_truth: slots.filter(s => s.their).length },
  injected: injArg ? { dB: injArg[0], share: injArg[1], spots: injected } : null };
out.primary = analysis('primary: |SNR dev|, D = 2 nmi, dense truth, 6-char locators, ends >= 100 km', primaryKeep, absDev, D2);
out.secondary = [
  analysis('D = 1 nmi', primaryKeep, absDev, D1),
  analysis("the authors' 23 slots (dense + route truth)", c => c.their && S.loc6[c.i] && c.near >= END_KM, absDev, D2),
  analysis('all links (4-char locators and links ending near the aircraft kept)', c => c.kind === 'dense', absDev, D2),
  analysis('drift: |drift - median drift over +-3 h|', primaryKeep, driftDev, D2),
  analysis('short-path crossings only', c => primaryKeep(c) && c.arc === 'short', absDev, D2),
  analysis('long-path crossings only', c => primaryKeep(c) && c.arc === 'long', absDev, D2),
  analysis('departure (before 16:00)', c => primaryKeep(c) && c.slot < 16 * 3600, absDev, D2),
  analysis('Sri Lanka - Arabian Sea (after 21:00)', c => primaryKeep(c) && c.slot > 21 * 3600, absDev, D2),
];
// the authors' detection rule: >= 2 links with |dev| >= 0.75 within 1 nmi in one slot
const detSlots = list => { const per = new Map(); for (const c of list) { if (c.kind !== 'dense' || c.d > D1 || !S.loc6[c.i] || c.near < END_KM) continue; const v = absDev(c.i); if (v === null || v < ANOM) continue; if (!per.has(c.slot)) per.set(c.slot, new Set()); per.get(c.slot).add(S.link[c.i]); } return [...per.values()].filter(s => s.size >= 2).length; };
const detReal = detSlots(X[0]), detDec = X.slice(1).map(detSlots);
out.detections = { real_slots_with_detection: detReal, decoy_mean: detDec.reduce((a, b) => a + b, 0) / detDec.length,
  decoy_share_at_least_real: detDec.filter(v => v >= detReal).length / detDec.length, slots_tested: slots.filter(s => s.kind === 'dense').length };
// every real crossing, for the record
out.real_crossings = X[0].map(c => ({ slot: new Date((base + c.slot) * 1000).toISOString().slice(11, 16), link: links[S.link[c.i]].key, d_km: +c.d.toFixed(2), arc: c.arc,
  end_km: Math.round(c.near), loc6: S.loc6[c.i], truth: c.kind, snr: S.snr[c.i], dev: dev(c.i) === null ? null : +dev(c.i).toFixed(2), drift: S.drift[c.i] }));
const d = out.primary;
out.decision = d.auc === null ? 'no data' : d.ci95[0] > 0.52 ? 'signal found' : d.ci95[1] < 0.57 ? 'claimed level ruled out' : 'inconclusive';
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ slots: out.slots, primary: out.primary, decision: out.decision, detections: out.detections, injected: out.injected }, null, 1));
for (const s of out.secondary) console.log(s.name, s.n, s.auc && s.auc.toFixed(4), s.ci95 && s.ci95.map(v => v.toFixed(4)).join('-'), 'p', s.rank_p && s.rank_p.toFixed(3));
