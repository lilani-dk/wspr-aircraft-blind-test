// Shared geometry and the aircraft's true position (used by test.js and audit.js).
const R = 6371.0088, rad = Math.PI / 180;
const vec = (la, lo) => [Math.cos(la * rad) * Math.cos(lo * rad), Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
const angle = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));
function slerp(p, q, f) { const A = vec(...p), B = vec(...q), w = angle(A, B); if (w < 1e-12) return p; const s1 = Math.sin((1 - f) * w) / Math.sin(w), s2 = Math.sin(f * w) / Math.sin(w); const v = A.map((x, i) => s1 * x + s2 * B[i]); return [Math.asin(v[2]) / rad, Math.atan2(v[1], v[0]) / rad]; }
function makeTruth(T) {
  const F = T.fixes;
  function onRoute(a, b, frac) {  // a fraction of the way from fix a to fix b along the filed route
    const pts = [[a.lat, a.lon], ...T.route.filter(w => w[0] > a.lat && w[0] < b.lat), [b.lat, b.lon]];
    const seg = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const d = angle(vec(...pts[i - 1]), vec(...pts[i])); seg.push(d); tot += d; }
    let s = frac * tot;
    for (let i = 0; i < seg.length; i++) { if (s <= seg[i] || i === seg.length - 1) { const f = seg[i] ? s / seg[i] : 0; return slerp(pts[i], pts[i + 1], f); } s -= seg[i]; }
  }
  function posAt(t) {  // seconds of the day -> {lat, lon, kind: 'dense' | 'route'} or null (no truth, or on the ground)
    for (let i = 0; i + 1 < F.length; i++) {
      const a = F[i], b = F[i + 1]; if (t < a.t || t > b.t) continue;
      if (a.alt <= 0 || b.alt <= 0) return null;
      const f = (t - a.t) / (b.t - a.t || 1);
      if (b.t - a.t <= 120) { const p = slerp([a.lat, a.lon], [b.lat, b.lon], f); return { lat: p[0], lon: p[1], kind: 'dense' }; }
      if (b.t - a.t <= 3600 && a.lat > -29.5 && b.lat < -8.5) { const p = onRoute(a, b, f); return { lat: p[0], lon: p[1], kind: 'route' }; }
      return null;
    }
    return null;
  }
  function slot(t0) {  // the 12 positions during the transmission (t0+1 s .. t0+111.6 s), or null
    const samples = []; let kind = 'dense';
    for (let k = 0; k <= 11; k++) { const p = posAt(t0 + 1 + k * 110.6 / 11); if (!p) return null; if (p.kind === 'route') kind = 'route'; samples.push(p); }
    return { t0, kind, samples };
  }
  return { posAt, slot };
}
// distance (km) from the moving aircraft to the link's great circle, which arc is closest, and distance to the nearer end
function crossing(samples, A, B, rot = 0) {
  const P = samples.map(p => vec(p.lat, p.lon + rot)), ab = angle(A, B), N = norm(cross(A, B));
  let mn = Infinity, kmin = 0, prev = 0, zero = false;
  for (let k = 0; k < P.length; k++) { const s = dot(P[k], N); if (k && (s > 0) !== (prev > 0)) zero = true; prev = s; if (Math.abs(s) < mn) { mn = Math.abs(s); kmin = k; } }
  const s = dot(P[kmin], N), foot = norm(P[kmin].map((x, q) => x - s * N[q]));
  const short = Math.abs(angle(A, foot) + angle(foot, B) - ab) < 1e-6;
  const circle = zero ? 0 : R * Math.asin(Math.min(1, mn));
  const ends = Math.min(angle(P[6], A), angle(P[6], B)) * R;
  return { circle, arc: short ? 'short' : 'long', short_km: short ? circle : Math.min(angle(P[kmin], A), angle(P[kmin], B)) * R, long_km: short ? Math.min(angle(P[kmin], A), angle(P[kmin], B)) * R : circle, ends };
}
module.exports = { R, rad, vec, cross, dot, norm, angle, slerp, makeTruth, crossing };
