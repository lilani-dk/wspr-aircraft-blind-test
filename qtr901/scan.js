// ADS-B Exchange free sample day (1 Nov 2022): one snapshot every <step> s; prints aircraft with ICAO hex $HEX (or Qatar 9xx call signs)
const https = require('https'), zlib = require('zlib');
const [from, to, step] = process.argv.slice(2).map(Number);
const get = u => new Promise((res, rej) => https.get(u, r => { const c = []; r.on('data', d => c.push(d)); r.on('end', () => res(Buffer.concat(c))); }).on('error', rej));
(async () => { for (let s = from; s < to; s += step) {
  const hh = String(Math.floor(s / 3600)).padStart(2, '0'), mm = String(Math.floor(s % 3600 / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
  let b = await get(`https://samples.adsbexchange.com/readsb-hist/2022/11/01/${hh}${mm}${ss}Z.json.gz`); let t; try { t = zlib.gunzipSync(b).toString(); } catch { t = b.toString(); }
  let j; try { j = JSON.parse(t); } catch { console.log(hh + mm + ss, 'unreadable'); continue; }
  const q = j.aircraft.filter(a => process.env.HEX ? a.hex === process.env.HEX : /^QTR9/.test(a.flight || ''));
  console.log(`${hh}:${mm}:${ss}`, j.aircraft.length, q.map(a => [a.flight && a.flight.trim(), a.hex, a.r, a.t, a.lat, a.lon, a.alt_baro, a.gs, a.seen_pos].join(' ')).join(' | ') || '-');
} })();
