// Download every WSPR spot in a UTC window from wspr.live into one TSV.
// usage: node qtr901/spots.js 2022-11-01T12:00 2022-11-02T02:00 data/qtr901/spots.tsv
const https = require('https'), fs = require('fs'), path = require('path');
const [from, to, out] = process.argv.slice(2);
fs.mkdirSync(path.dirname(out), { recursive: true });
const cols = 'time,band,frequency,tx_sign,tx_loc,tx_lat,tx_lon,rx_sign,rx_loc,rx_lat,rx_lon,distance,snr,drift';
const get = q => new Promise((res, rej) => https.get('https://db1.wspr.live/?query=' + encodeURIComponent(q), r => {
  const c = []; r.on('data', d => c.push(d)); r.on('end', () => r.statusCode === 200 ? res(Buffer.concat(c).toString()) : rej(new Error(r.statusCode + ' ' + Buffer.concat(c))));
}).on('error', rej));
const fmt = d => d.toISOString().slice(0, 19).replace('T', ' ');
(async () => {
  const w = fs.createWriteStream(out); w.write(cols.split(',').join('\t') + '\n');
  let n = 0;
  for (let t = new Date(from + 'Z'); t < new Date(to + 'Z'); t = new Date(t.getTime() + 3600e3)) {
    const e = new Date(Math.min(t.getTime() + 3600e3, new Date(to + 'Z').getTime()));
    let txt;
    for (let k = 0; ; k++) { try { txt = await get(`SELECT ${cols} FROM wspr.rx WHERE time >= '${fmt(t)}' AND time < '${fmt(e)}' ORDER BY time, tx_sign, rx_sign, band FORMAT TSV`); break; } catch (err) { if (k > 4) throw err; await new Promise(r => setTimeout(r, 5000)); } }
    w.write(txt); const m = txt ? txt.trimEnd().split('\n').length : 0; n += m;
    console.error(fmt(t), m);
  }
  w.end(); console.error('total', n);
})();
