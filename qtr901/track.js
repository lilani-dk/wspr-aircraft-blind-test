// Build the true track of QTR901 (ATC call sign QTR24C / QR24C, ICAO hex 06a2b3, A7-BEO) on 1 Nov 2022
// from the ADS-B Exchange sample-day snapshots written by scan.js:
//   HEX=06a2b3 node qtr901/scan.js 54000 58200 10 > data/qtr901/track-a.txt
//   HEX=06a2b3 node qtr901/scan.js 58200 86400 60 > data/qtr901/track-b.txt
//   node qtr901/track.js data/qtr901/track-a.txt data/qtr901/track-b.txt results/qtr901-track.json
// A fix is kept only if its position is at most 30 s old (seen_pos); its time is the snapshot time minus seen_pos.
const fs = require('fs');
const [a, b, out] = process.argv.slice(2);
const fixes = new Map();
for (const f of [a, b]) for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
  const t = l.split(' ')[0]; if (!/^\d\d:\d\d:\d\d$/.test(t)) continue;
  for (const p of l.slice(l.indexOf(' ', 9) + 1).split(' | ')) {
    const g = p.trim().split(' '); const i = g.indexOf('06a2b3'); if (i < 0) continue;
    const [lat, lon, alt, gs, seen] = [g[i + 3], g[i + 4], g[i + 5], g[i + 6], g[i + 7]];
    if (!lat || lat === 'undefined' || !(+seen <= 30)) continue;
    const [h, m, s] = t.split(':').map(Number); const ts = Math.round((h * 3600 + m * 60 + s - +seen) * 10) / 10;
    const key = lat + ',' + lon; if (fixes.has(key)) continue;       // the same report repeated in later snapshots
    fixes.set(key, { t: ts, lat: +lat, lon: +lon, alt: alt === 'ground' ? 0 : +alt, call: g[i - 1] || '' });
  }
}
const list = [...fixes.values()].sort((x, y) => x.t - y.t);
// filed route over the ocean (from the authors' report, FlightAware plan); Cocos = YPCC airport position
const route = [[-25, 106], [-24, 105], [-20, 102], [-17, 100], [-12.1883, 96.8339], [-9, 94]];
fs.writeFileSync(out, JSON.stringify({ flight: 'QTR901', call: 'QTR24C', hex: '06a2b3', reg: 'A7-BEO', type: 'B77W', date: '2022-11-01',
  source: 'ADS-B Exchange sample day https://samples.adsbexchange.com/readsb-hist/2022/11/01/ (5 s snapshots)', route, fixes: list }, null, 1));
console.log(list.length, 'fixes;', list[0].t, '..', list[list.length - 1].t);
