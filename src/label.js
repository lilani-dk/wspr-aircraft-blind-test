// Step 3 (PROTOCOL.md section 3): which (link, slot) pairs had a widebody (777 flagged) near the link's great-circle path.
// Reads aircraft tracks and link geometry only, never WSPR SNR/drift or scores.
// Usage: node label.js <links.json> <widebody.json> <shift seconds: 0, or 10800 for the null check> <out.tsv> <scores.tsv>
// Out: link_id  slot_t  d777_km  frac777  dwide_km  fracwide   (one row per pair with a widebody within 20 km; distances to
// the path segment, fractions along it, both at the closest point; empty when that class wasn't within 20 km).
// Per slot the aircraft is sampled at s, s+30, s+60, s+90, s+111 s (interpolated between trace points no more than 120 s
// apart); between samples the cross-track distance is taken as linear (a sign change = it crossed the path).
'use strict';
const fs = require('fs');

const R = 6371.0088, NEAR = 20, CELL = 0.25, STEP_DEG = 0.1, SLOT = 120, TX_S = 111;
const SAMPLES = [0, 30, 60, 90, TX_S];
const [linksFile, acFile, shiftArg, outFile, scoresFile] = process.argv.slice(2);
const SHIFT = +shiftArg || 0;
const links = JSON.parse(fs.readFileSync(linksFile, 'utf8'));
const ac = JSON.parse(fs.readFileSync(acFile, 'utf8'));
// Only (link, slot) pairs that have a spot can enter the analysis: their keys are read from the scores file's first two columns
// (link id and time only; SNR, drift and scores are not read).
const spotKeys = new Set();
for (const line of fs.readFileSync(scoresFile, 'utf8').split('\n')) {
  if (!line) continue;
  const i = line.indexOf('\t'), j = line.indexOf('\t', i + 1);
  spotKeys.add(+line.slice(0, i) * 1e10 + +line.slice(i + 1, j));
}

const rad = Math.PI / 180;
const vec = (lat, lon) => { const a = lat * rad, b = lon * rad; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]; };
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const norm = u => { const l = Math.hypot(u[0], u[1], u[2]); return [u[0] / l, u[1] / l, u[2] / l]; };
const cellKey = (lat, lon) => Math.floor((lat + 90) / CELL) * 2000 + Math.floor(((lon + 540) % 360) / CELL);

// ---- Links: unit vectors, the plane's normal, the in-plane axis, length; a grid index of their 20 km corridors ----
const L = [];
const grid = new Map();
for (const k of links) {
  const A = vec(k.txLat, k.txLon), B = vec(k.rxLat, k.rxLon);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot(A, B))));
  if (!(ang > 0.002) || ang > Math.PI - 0.002) { L.push(null); continue; }   // co-located or antipodal: no defined path
  const n = norm(cross(A, B)), E = cross(n, A);   // E: in the plane, 90 degrees ahead of A towards B
  L.push({ id: k.id, A, n, E, ang });
  const cells = new Set();
  const steps = Math.ceil(ang / rad / STEP_DEG);
  for (let i = 0; i <= steps; i++) {
    const th = ang * i / steps, c = Math.cos(th), s = Math.sin(th);
    const p = [A[0] * c + E[0] * s, A[1] * c + E[1] * s, A[2] * c + E[2] * s];
    const lat = Math.asin(p[2]) / rad, lon = Math.atan2(p[1], p[0]) / rad;
    const kLon = Math.min(720, Math.ceil(0.2 / (CELL * Math.max(0.05, Math.cos(lat * rad)))) + 1);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -kLon; dx <= kLon; dx++) cells.add(cellKey(lat + dy * CELL, lon + dx * CELL));
  }
  const li = L.length - 1;
  for (const c of cells) { let a = grid.get(c); if (!a) grid.set(c, a = []); a.push(li); }
}

// ---- Aircraft: per slot, samples -> candidate links -> min distance to the segment ----
const best = new Map();   // key link_id*1e10 + slot -> [d777, f777, dW, fW]
const interp = (pts, t, hint) => {
  let i = hint.i;
  while (i + 1 < pts.length && pts[i + 1][0] < t) i++;
  hint.i = i;
  if (i + 1 >= pts.length || pts[i][0] > t) return null;
  const a = pts[i], b = pts[i + 1];
  if (b[0] - a[0] > 120) return null;
  const f = (t - a[0]) / (b[0] - a[0] || 1);
  let dlon = b[2] - a[2]; if (dlon > 180) dlon -= 360; if (dlon < -180) dlon += 360;
  return [a[1] + (b[1] - a[1]) * f, a[2] + dlon * f];
};
let slots = 0, pairs = 0;
for (const a of ac) {
  const pts = a.pts.map(p => [p[0] + SHIFT, p[1], p[2]]);
  const t0 = Math.ceil(pts[0][0] / SLOT) * SLOT - SLOT, t1 = pts[pts.length - 1][0];
  const hint = { i: 0 };
  for (let s = t0; s <= t1; s += SLOT) {
    const pos = [];
    for (const o of SAMPLES) { const q = interp(pts, s + o, hint); pos.push(q); }
    if (pos.every(q => q === null)) continue;
    slots++;
    const cand = new Set();
    const P = pos.map(q => q && vec(q[0], q[1]));
    for (const q of pos) if (q) { const g = grid.get(cellKey(q[0], q[1])); if (g) for (const li of g) cand.add(li); }
    for (const li of cand) {
      const k = L[li];
      let bestD = Infinity, bestF = 0;
      const xs = P.map(p => p && Math.asin(Math.max(-1, Math.min(1, dot(p, k.n)))) * R);
      const fr = P.map(p => p && Math.atan2(dot(p, k.E), dot(p, k.A)) / k.ang);
      for (let j = 0; j < P.length; j++) {
        if (xs[j] === null) continue;
        if (fr[j] >= 0 && fr[j] <= 1 && Math.abs(xs[j]) < bestD) { bestD = Math.abs(xs[j]); bestF = fr[j]; }
        if (j + 1 < P.length && xs[j + 1] !== null && xs[j] * xs[j + 1] < 0) {   // crossed the plane between samples
          const w = xs[j] / (xs[j] - xs[j + 1]), f = fr[j] + (fr[j + 1] - fr[j]) * w;
          if (f >= 0 && f <= 1) { bestD = 0; bestF = f; }
        }
      }
      if (bestD > NEAR) continue;
      const key = k.id * 1e10 + s;
      if (!spotKeys.has(key)) continue;
      let r = best.get(key);
      if (!r) { best.set(key, r = [Infinity, 0, Infinity, 0]); pairs++; }
      if (bestD < r[2]) { r[2] = bestD; r[3] = bestF; }
      if (a.is777 && bestD < r[0]) { r[0] = bestD; r[1] = bestF; }
    }
  }
}
const out = fs.createWriteStream(outFile);
const f2 = v => v === Infinity ? '' : v.toFixed(3);
for (const [key, r] of best) {
  const id = Math.floor(key / 1e10), s = key - id * 1e10;
  out.write(`${id}\t${s}\t${f2(r[0])}\t${r[0] === Infinity ? '' : r[1].toFixed(4)}\t${f2(r[2])}\t${r[3].toFixed(4)}\n`);
}
out.end();
console.log(JSON.stringify({ shift: SHIFT, links: links.length, grid_cells: grid.size, aircraft: ac.length, aircraft_slots: slots, near_pairs: pairs }));
