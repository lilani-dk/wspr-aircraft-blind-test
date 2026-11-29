// Pools study days for analyze.js: link ids become day_index * 1,000,000 + id, so a link is a separate cluster per day.
// Usage: node pool.js <out dir> <day dir> [<day dir> ...]
// Writes <out>/links.json, <out>/scores.tsv, <out>/labels.tsv, <out>/labels-null.tsv
'use strict';
const fs = require('fs'), path = require('path');
const [out, ...days] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const links = [];
const ws = { scores: fs.createWriteStream(path.join(out, 'scores.tsv')), labels: fs.createWriteStream(path.join(out, 'labels.tsv')), null: fs.createWriteStream(path.join(out, 'labels-null.tsv')) };
const reid = (file, stream, off) => new Promise(res => {
  const text = fs.readFileSync(file, 'utf8');
  let buf = '';
  for (const line of text.split('\n')) { if (!line) continue; const i = line.indexOf('\t'); buf += (+line.slice(0, i) + off) + line.slice(i) + '\n'; if (buf.length > 1 << 20) { stream.write(buf); buf = ''; } }
  stream.write(buf, res);
});
(async () => {
  for (let k = 0; k < days.length; k++) {
    const d = days[k], off = (k + 1) * 1000000;
    for (const l of JSON.parse(fs.readFileSync(path.join(d, 'day.links.json'), 'utf8'))) links.push({ ...l, id: l.id + off, day: path.basename(d) });
    await reid(path.join(d, 'day.scores.tsv'), ws.scores, off);
    await reid(path.join(d, 'day.labels.tsv'), ws.labels, off);
    await reid(path.join(d, 'day.labels-null.tsv'), ws.null, off);
    console.log('pooled', d);
  }
  fs.writeFileSync(path.join(out, 'links.json'), JSON.stringify(links));
  for (const s of Object.values(ws)) s.end();
})();
