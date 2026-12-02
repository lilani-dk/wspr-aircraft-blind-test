// Audit of the authors' QTR901 results table (descriptive; see PROTOCOL-QTR901.md).
// usage: node qtr901/audit.js <their-table.tsv> <spots.tsv> <track.json> <date> <out.json>
// their-table.tsv: the authors' Results-Table-QTR901-Case-Study-Published.xlsx as TSV (qtr901/xlsx2tsv.js); not redistributed.
const fs = require('fs');
const { vec, makeTruth, crossing } = require('./truth');
const [tableFile, spotsFile, trackFile, day, outFile] = process.argv.slice(2);
const D2 = 2 * 1.852, END_KM = 100, WIN = 3 * 3600, MIN_N = 10;
const truth = makeTruth(JSON.parse(fs.readFileSync(trackFile, 'utf8')));
const base = Date.parse(day + 'T00:00:00Z') / 1000;

// their table
const rows = fs.readFileSync(tableFile, 'utf8').trim().split('\n').slice(1).map(l => l.split('\t')).map(f => {
  const [h, m] = f[0].split(':').map(Number), mhz = (f[1].match(/\((\d+)\s*MHz\)/) || [])[1];
  return { time: f[0], t0: h * 3600 + m * 60, tx: f[1].replace(/\s*\(.*\)/, '').trim(), rx: f[2].trim(), band: mhz ? +mhz : null,
    type: f[3], their_dev: parseFloat(f[4]) / 100, their_prox_nmi: +f[5], phase: f[6], present2: f[9] === '1', present1: f[10] === '1' };
});
const slotsUsed = [...new Set(rows.map(r => r.t0))];

// spots: keep the +-3 h window around their slots
const lines = fs.readFileSync(spotsFile, 'utf8').split('\n'), H = lines[0].split('\t'), ix = n => H.indexOf(n);
const c = Object.fromEntries(['time', 'band', 'tx_sign', 'tx_loc', 'tx_lat', 'tx_lon', 'rx_sign', 'rx_loc', 'rx_lat', 'rx_lon', 'snr'].map(n => [n, ix(n)]));
const lo = Math.min(...slotsUsed) - WIN, hi = Math.max(...slotsUsed) + WIN;
const byLink = new Map(), inSlot = new Map();
for (let i = 1; i < lines.length; i++) {
  const f = lines[i].split('\t'); if (f.length < H.length) continue;
  const t = Date.parse(f[c.time].replace(' ', 'T') + 'Z') / 1000 - base; if (t < lo || t > hi) continue;
  const s = { t, band: +f[c.band], tx: f[c.tx_sign], rx: f[c.rx_sign], txLoc: f[c.tx_loc], rxLoc: f[c.rx_loc],
    A: vec(+f[c.tx_lat], +f[c.tx_lon]), B: vec(+f[c.rx_lat], +f[c.rx_lon]), snr: +f[c.snr] };
  const k = s.tx + '|' + s.rx + '|' + s.band; if (!byLink.has(k)) byLink.set(k, []); byLink.get(k).push(s);
  if (slotsUsed.includes(t)) { if (!inSlot.has(t)) inSlot.set(t, []); inSlot.get(t).push(s); }
}
const dev = s => { const w = byLink.get(s.tx + '|' + s.rx + '|' + s.band).filter(o => Math.abs(o.t - s.t) <= WIN); if (w.length < MIN_N) return null; const m = w.reduce((a, o) => a + o.snr, 0) / w.length, sd = Math.sqrt(w.reduce((a, o) => a + (o.snr - m) ** 2, 0) / (w.length - 1)); return sd > 0 ? (s.snr - m) / sd : null; };

const slotGeo = new Map(slotsUsed.map(t => [t, truth.slot(t)]));
const classify = (g) => g.ends < END_KM ? 'link ends near the aircraft' : g.short_km <= D2 ? 'short-path crossing' : g.long_km <= D2 ? 'long path only' : 'not a crossing';
const out = { rows: [], summary: {}, missing: [] };
for (const r of rows) {
  const sl = slotGeo.get(r.t0), spots = (inSlot.get(r.t0) || []).filter(s => s.tx === r.tx && s.rx === r.rx && (r.band === null || s.band === r.band));
  const o = { ...r, truth: sl ? sl.kind : null, spots: spots.length };
  if (spots.length && sl) {
    const g = crossing(sl.samples, spots[0].A, spots[0].B);
    Object.assign(o, { short_km: +g.short_km.toFixed(1), long_km: +g.long_km.toFixed(1), ends_km: Math.round(g.ends), class: classify(g),
      bands: spots.map(s => ({ band: s.band, snr: s.snr, dev: dev(s) === null ? null : +dev(s).toFixed(2) })) });
  } else o.class = !sl ? 'no true position' : 'spot not found';
  out.rows.push(o);
}
const count = (f, key) => out.rows.filter(f).reduce((a, r) => (a[r[key]] = (a[r[key]] || 0) + 1, a), {});
out.summary.present_lt1nmi_by_class = count(r => r.present1, 'class');
out.summary.absent_by_class = count(r => !r.present1, 'class');
out.summary.rows = rows.length;
// links that truly crossed (short or long path, either arc, any locator, ends >= 100 km) in their slots but are not in the table
const listed = new Set(rows.map(r => r.t0 + '|' + r.tx + '|' + r.rx));
for (const [t0, list] of inSlot) {
  const sl = slotGeo.get(t0); if (!sl) continue;
  for (const s of list) {
    const g = crossing(sl.samples, s.A, s.B); if (g.circle > D2 || g.ends < END_KM) continue;
    if (!listed.has(t0 + '|' + s.tx + '|' + s.rx)) out.missing.push({ time: new Date((base + t0) * 1000).toISOString().slice(11, 16), tx: s.tx, rx: s.rx, band: s.band, arc: g.arc, d_km: +g.circle.toFixed(2), truth: sl.kind, dev: dev(s) === null ? null : +dev(s).toFixed(2) });
  }
}
out.summary.true_crossings_not_in_table = out.missing.length;
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary, null, 1));
