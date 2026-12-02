// Follow-up test (PROTOCOL-2014.md): the WSPR stations and paths on the air on the MH370 nights, 7-8 March 2014 UTC.
// Reads wspr.live only for those two days. Writes results/stations-2014.json: every call sign seen (as transmitter or
// receiver) with its median position, and every (transmitter, receiver, band) path seen.
//   node src/stations-2014.js
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const Q = "SELECT tx_sign, tx_lat, tx_lon, rx_sign, rx_lat, rx_lon, band FROM wspr.rx WHERE time >= '2014-03-07 00:00:00' AND time < '2014-03-09 00:00:00' FORMAT TSV";
const get = url => new Promise((res, rej) => https.get(url, r => { if (r.statusCode !== 200) return rej(new Error('HTTP ' + r.statusCode)); let b = ''; r.setEncoding('utf8'); r.on('data', d => b += d); r.on('end', () => res(b)); }).on('error', rej));
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
(async () => {
  const txt = await get('https://db1.wspr.live/?query=' + encodeURIComponent(Q));
  const pos = new Map(), pairs = new Set(); let n = 0;
  const add = (s, la, lo) => { let p = pos.get(s); if (!p) pos.set(s, p = { lat: [], lon: [] }); p.lat.push(+la); p.lon.push(+lo); };
  for (const line of txt.split('\n')) { if (!line) continue; const [tx, tla, tlo, rx, rla, rlo, band] = line.split('\t'); n++;
    add(tx, tla, tlo); add(rx, rla, rlo); pairs.add([tx, rx, band].join('|')); }
  const stations = Object.fromEntries([...pos].sort().map(([s, p]) => [s, [+med(p.lat).toFixed(3), +med(p.lon).toFixed(3)]]));
  const out = { source: 'wspr.live (wsprnet.org database), table wspr.rx, 2014-03-07 00:00 to 2014-03-09 00:00 UTC', spots: n,
    stations_n: pos.size, pairs_n: pairs.size, stations, pairs: [...pairs].sort() };
  fs.writeFileSync(path.join(__dirname, '..', 'results', 'stations-2014.json'), JSON.stringify(out) + '\n');
  console.log('spots', n, 'stations', pos.size, 'paths', pairs.size);
})().catch(e => { console.error(e.message); process.exit(1); });
