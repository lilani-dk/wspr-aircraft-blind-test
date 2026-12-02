// Follow-up test (PROTOCOL-2014.md): keep only the links of the 2014 subset, then run the unchanged src/analyze.js on them.
// Usage: node src/filter-2014.js <pooled dir> <out dir> stations|pairs
//   stations: transmitter AND receiver call signs both on the air on 7-8 March 2014, each within 50 km of its 2014 position
//   pairs:    the exact (transmitter, receiver, band) path was itself seen on 7-8 March 2014
// Reads links.json, scores.tsv, labels.tsv, labels-null.tsv from <pooled dir> and writes the same files for the subset.
'use strict';
const fs = require('fs'), path = require('path');
const [inDir, outDir, mode] = process.argv.slice(2);
if (!['stations', 'pairs'].includes(mode)) { console.error('mode must be stations or pairs'); process.exit(1); }
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'results', 'stations-2014.json'), 'utf8'));
const pairs = new Set(S.pairs), rad = Math.PI / 180;
const km = (a, b, c, d) => { const x = Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(x)); };
const near = (sign, lat, lon) => { const p = S.stations[sign]; return !!p && km(p[0], p[1], lat, lon) <= 50; };
const keep = l => mode === 'pairs' ? pairs.has([l.tx, l.rx, l.band].join('|')) : near(l.tx, l.txLat, l.txLon) && near(l.rx, l.rxLat, l.rxLon);
const links = JSON.parse(fs.readFileSync(path.join(inDir, 'links.json'), 'utf8')), kept = links.filter(keep), ids = new Set(kept.map(l => String(l.id)));
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'links.json'), JSON.stringify(kept));
for (const f of ['scores.tsv', 'labels.tsv', 'labels-null.tsv']) {   // first column is the link id; stream in pieces cut at line ends
  const raw = fs.readFileSync(path.join(inDir, f)), out = fs.openSync(path.join(outDir, f), 'w'); let n = 0, k = 0;
  for (let p = 0; p < raw.length;) {
    let e = Math.min(p + (64 << 20), raw.length); if (e < raw.length) e = raw.indexOf(10, e) + 1 || raw.length;
    const lines = raw.toString('utf8', p, e).split('\n').filter(Boolean); n += lines.length;
    const sel = lines.filter(l => ids.has(l.slice(0, l.indexOf('\t')))); k += sel.length;
    if (sel.length) fs.writeSync(out, sel.join('\n') + '\n');
    p = e;
  }
  fs.closeSync(out); console.log(f, k, 'of', n, 'rows');
}
console.log(mode, 'links', kept.length, 'of', links.length);
