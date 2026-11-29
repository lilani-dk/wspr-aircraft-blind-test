// Pilot-only check (never run on study days): a positive control. Adds +DB dB to the SNR of a share of the spots that the
// labels mark as 777 crossings (D km), in the raw WSPR file, so score.js and analyze.js must find it.
// Usage: node inject.js <wspr .tsv.gz> <links.json> <labels.tsv> <out .tsv.gz> <dB> <share> [D]
'use strict';
const fs = require('fs'), zlib = require('zlib');
const [src, linksFile, labelsFile, out, dbArg, shareArg, dArg] = process.argv.slice(2);
const DB = +dbArg, SHARE = +shareArg, D = +(dArg || 5);
const idOf = new Map(JSON.parse(fs.readFileSync(linksFile, 'utf8')).map(l => [l.tx + '|' + l.rx + '|' + l.band, l.id]));
const hit = new Set();
for (const line of fs.readFileSync(labelsFile, 'utf8').split('\n')) {
  const c = line.split('\t');
  if (c.length > 3 && c[2] !== '' && +c[2] <= D && +c[3] >= 0.02 && +c[3] <= 0.98) hit.add(+c[0] * 1e10 + +c[1]);
}
let a = 7; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let n = 0;
const lines = zlib.gunzipSync(fs.readFileSync(src)).toString('utf8').split('\n').map(line => {
  const c = line.split('\t');
  if (c.length < 11) return line;
  const id = idOf.get(c[2] + '|' + c[5] + '|' + c[1]);
  if (id !== undefined && hit.has(id * 1e10 + +c[0]) && rnd() < SHARE) { c[9] = String(+c[9] + DB); n++; }
  return c.join('\t');
});
fs.writeFileSync(out, zlib.gzipSync(lines.join('\n')));
console.log(JSON.stringify({ crossings_marked: hit.size, spots_changed: n, dB: DB, share: SHARE }));
