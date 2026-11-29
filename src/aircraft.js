// Step 1 (PROTOCOL.md sections 2-3): widebody tracks from an adsb.lol globe_history day.
// Usage: node aircraft.js <traces dir> <out.json>
// Keeps the protocol's widebody types (777 family flagged) and only points above 20,000 ft barometric altitude.
// Output: [{ icao, type, is777, pts: [[unix_s, lat, lon], ...] }] sorted by time.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const B777 = new Set(['B772', 'B773', 'B77L', 'B77W']);
const WIDE = new Set([...B777, 'B744', 'B748', 'B762', 'B763', 'B764', 'B788', 'B789', 'B78X', 'A332', 'A333', 'A338', 'A339', 'A359', 'A35K', 'A388']);
const MIN_ALT = 20000;

const [dir, out] = process.argv.slice(2);
const res = [];
let files = 0, kept = 0, pts = 0;
for (const sub of fs.readdirSync(dir)) {
  const d = path.join(dir, sub);
  for (const f of fs.readdirSync(d)) {
    files++;
    const raw = fs.readFileSync(path.join(d, f));
    let j;
    try { j = JSON.parse((raw[0] === 0x1f && raw[1] === 0x8b ? zlib.gunzipSync(raw) : raw).toString('utf8')); } catch { continue; }
    if (!WIDE.has(j.t)) continue;
    const base = j.timestamp;
    const p = [];
    for (const e of j.trace || []) {
      const alt = e[3];
      if (typeof alt !== 'number' || alt < MIN_ALT || e[1] == null || e[2] == null) continue;
      p.push([Math.round((base + e[0]) * 10) / 10, e[1], e[2]]);
    }
    if (p.length < 2) continue;
    kept++; pts += p.length;
    res.push({ icao: j.icao, type: j.t, is777: B777.has(j.t), pts: p });
  }
}
fs.writeFileSync(out, JSON.stringify(res));
console.log(JSON.stringify({ files, widebodies_kept: kept, b777: res.filter(r => r.is777).length, points: pts }));
