// dump sheet1 of an unzipped xlsx as TSV (shared strings + numbers; times as HH:MM)
const fs = require('fs'), d = process.argv[2];
const ss = [...fs.readFileSync(d + '/xl/sharedStrings.xml', 'utf8').matchAll(/<si>([\s\S]*?)<\/si>/g)]
  .map(m => [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('').replace(/\s+/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
const xml = fs.readFileSync(d + '/xl/worksheets/sheet1.xml', 'utf8');
for (const row of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
  const out = [];
  for (const c of row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const col = c[1].charCodeAt(0) - 65; const v = (c[3] || '').match(/<v>([\s\S]*?)<\/v>/);
    let val = v ? v[1] : '';
    if (/t="s"/.test(c[2]) && v) val = ss[+val];
    else if (v && col === 0 && +val > 1000) { const f = (+val % 1) * 1440; val = String(Math.floor(f / 60 + 1e-9)).padStart(2, '0') + ':' + String(Math.round(f % 60) % 60).padStart(2, '0'); }
    out[col] = val;
  }
  console.log(Array.from(out, x => x ?? '').join('\t'));
}
