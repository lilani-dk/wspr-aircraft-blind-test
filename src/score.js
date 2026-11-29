// Step 2 (PROTOCOL.md sections 3-4): anomaly scores for every WSPR spot. Reads ONLY WSPR data: no aircraft, no labels.
// Usage: node score.js <wspr day .tsv.gz> <out prefix>
// Input columns: unix_time band tx_sign tx_lat tx_lon rx_sign rx_lat rx_lon distance snr drift
// Writes <prefix>.links.json  [{ id, tx, rx, band, txLat, txLon, rxLat, rxLon, km, n }]
//        <prefix>.scores.tsv  link_id  t  snr  drift  S1  S2   (S1/S2 empty when the baseline has fewer than 6 spots)
'use strict';
const fs = require('fs'), zlib = require('zlib');

const MIN_SPOTS = 20, WIN = 1800, EXCL = 240, MIN_BASE = 6;
const [src, prefix] = process.argv.slice(2);
const raw = zlib.gunzipSync(fs.readFileSync(src));
// v1.2: decode in pieces cut at line ends, because a busy day can pass Node's maximum string length. Same lines, same order.
function* lines() {
  for (let p = 0; p < raw.length;) {
    let e = Math.min(p + (64 << 20), raw.length);
    if (e < raw.length) e = raw.indexOf(10, e) + 1 || raw.length;
    yield* raw.toString('utf8', p, e).split('\n');
    p = e;
  }
}

const links = new Map();   // key -> { meta, spots: Map(t -> [snr, drift]) }
let rows = 0, dupes = 0;
for (const line of lines()) {
  if (!line) continue;
  const c = line.split('\t');
  if (c.length < 11) continue;
  rows++;
  const t = +c[0], key = c[2] + '|' + c[5] + '|' + c[1];
  let L = links.get(key);
  if (!L) { L = { tx: c[2], rx: c[5], band: +c[1], txLat: +c[3], txLon: +c[4], rxLat: +c[6], rxLon: +c[7], km: +c[8], spots: new Map() }; links.set(key, L); }
  if (L.spots.has(t)) { dupes++; continue; }   // one spot per link and slot (the first one)
  L.spots.set(t, [+c[9], +c[10]]);
}

const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const outLinks = [];
const out = fs.createWriteStream(prefix + '.scores.tsv');
let id = 0, scored = 0, spots = 0;
for (const L of links.values()) {
  if (L.spots.size < MIN_SPOTS) continue;
  const lid = id++;
  outLinks.push({ id: lid, tx: L.tx, rx: L.rx, band: L.band, txLat: L.txLat, txLon: L.txLon, rxLat: L.rxLat, rxLon: L.rxLon, km: L.km, n: L.spots.size });
  const ts = [...L.spots.keys()].sort((a, b) => a - b);
  for (const t of ts) {
    const [snr, drift] = L.spots.get(t);
    const bs = [], bd = [];
    for (const u of ts) {
      const dt = Math.abs(u - t);
      if (dt <= WIN && dt > EXCL) { const v = L.spots.get(u); bs.push(v[0]); bd.push(v[1]); }
    }
    spots++;
    let S1 = '', S2 = '';
    if (bs.length >= MIN_BASE) { S1 = Math.abs(snr - median(bs)); S2 = Math.abs(drift - median(bd)); scored++; }
    out.write(`${lid}\t${t}\t${snr}\t${drift}\t${S1}\t${S2}\n`);
  }
}
out.end();
fs.writeFileSync(prefix + '.links.json', JSON.stringify(outLinks));
console.log(JSON.stringify({ rows, dupes, links_all: links.size, links_kept: outLinks.length, spots, scored }));
