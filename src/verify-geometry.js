// Pilot-only check: an independent re-computation of a random sample of labels. Brute force: every 777 track, every second of
// the slot's first 111 s, with the aviation formulary's haversine cross-track and along-track distances (Ed Williams), against
// label.js's vector method. Usage: node verify-geometry.js <links.json> <widebody.json> <labels.tsv> <scores.tsv> <n per class>
'use strict';
const fs = require('fs');
const [linksFile, acFile, labelsFile, scoresFile, nArg] = process.argv.slice(2);
const N = +nArg || 40, R = 6371.0088, rad = Math.PI / 180;
const links = new Map(JSON.parse(fs.readFileSync(linksFile, 'utf8')).map(l => [l.id, l]));
const b777 = JSON.parse(fs.readFileSync(acFile, 'utf8')).filter(a => a.is777);
const lab = new Map();
for (const line of fs.readFileSync(labelsFile, 'utf8').split('\n')) { const c = line.split('\t'); if (c.length > 3) lab.set(c[0] + ':' + c[1], c); }
let s = 11; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const hav = (la1, lo1, la2, lo2) => { const a = Math.sin((la2 - la1) * rad / 2) ** 2 + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin((lo2 - lo1) * rad / 2) ** 2; return 2 * Math.asin(Math.min(1, Math.sqrt(a))); };
const brg = (la1, lo1, la2, lo2) => { const y = Math.sin((lo2 - lo1) * rad) * Math.cos(la2 * rad), x = Math.cos(la1 * rad) * Math.sin(la2 * rad) - Math.sin(la1 * rad) * Math.cos(la2 * rad) * Math.cos((lo2 - lo1) * rad); return Math.atan2(y, x); };
function distToSegment(L, la, lo) {   // km to the great-circle segment tx->rx, or Infinity when the foot point is off the segment
  const d13 = hav(L.txLat, L.txLon, la, lo), t13 = brg(L.txLat, L.txLon, la, lo), t12 = brg(L.txLat, L.txLon, L.rxLat, L.rxLon);
  const xt = Math.asin(Math.sin(d13) * Math.sin(t13 - t12));
  const at = Math.acos(Math.max(-1, Math.min(1, Math.cos(d13) / Math.cos(xt)))) * Math.sign(Math.cos(t13 - t12));
  const len = hav(L.txLat, L.txLon, L.rxLat, L.rxLon);
  return at >= 0 && at <= len ? [Math.abs(xt) * R, at / len] : [Infinity, null];
}
function brute(L, slot) {
  let best = Infinity, frac = null;
  for (const a of b777) {
    const p = a.pts;
    if (p[0][0] > slot + 111 || p[p.length - 1][0] < slot) continue;
    let i = 0;
    for (let t = slot; t <= slot + 111; t++) {
      while (i + 1 < p.length && p[i + 1][0] < t) i++;
      if (i + 1 >= p.length || p[i][0] > t || p[i + 1][0] - p[i][0] > 120) continue;
      const f = (t - p[i][0]) / (p[i + 1][0] - p[i][0] || 1);
      let dl = p[i + 1][2] - p[i][2]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      const [d, fr] = distToSegment(L, p[i][1] + (p[i + 1][1] - p[i][1]) * f, p[i][2] + dl * f);
      if (d < best) { best = d; frac = fr; }
    }
  }
  return [best, frac];
}
// sample: crossings (d777 <= 5 at 2-98%) and clean slots (no 777 within 20 km, i.e. no 777 distance in the labels)
const cross = [...lab.values()].filter(c => c[2] !== '' && +c[2] <= 5 && +c[3] >= 0.02 && +c[3] <= 0.98);
const pickC = Array.from({ length: N }, () => cross[Math.floor(rnd() * cross.length)]);
const spotKeys = fs.readFileSync(scoresFile, 'utf8').split('\n').filter(Boolean).map(l => l.split('\t').slice(0, 2).join(':'));
const clean = [];
while (clean.length < N) { const k = spotKeys[Math.floor(rnd() * spotKeys.length)]; const c = lab.get(k); if (!c || c[2] === '') clean.push(k); }
let agreeC = 0, agreeN = 0, maxDiff = 0;
for (const c of pickC) {
  const [d, f] = brute(links.get(+c[0]), +c[1]);
  maxDiff = Math.max(maxDiff, Math.abs(d - +c[2]));
  if (d <= 5.5) agreeC++; else console.log('crossing disagrees', c.join(' '), 'brute', d.toFixed(2), f);
}
for (const k of clean) {
  const [id, t] = k.split(':');
  const [d] = brute(links.get(+id), +t);
  if (d > 19.5) agreeN++; else console.log('clean disagrees', k, 'brute', d.toFixed(2));
}
console.log(JSON.stringify({ crossings_checked: N, crossings_agree: agreeC, max_distance_diff_km: +maxDiff.toFixed(3), clean_checked: N, clean_agree: agreeN }));
