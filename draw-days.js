// Study-day draw (PROTOCOL.md section 2): mulberry32, seed 3700000370, Fisher-Yates over 1 Oct - 25 Nov 2026 without the pilot
// day (2 Nov). The order is the draw: the first 8 are the study days; more days, if section 7 ever needs them, continue in order.
'use strict';
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const days = [];
for (let d = new Date(Date.UTC(2026, 9, 1)); d <= new Date(Date.UTC(2026, 10, 25)); d = new Date(d.getTime() + 86400000)) {
  const s = d.toISOString().slice(0, 10);
  if (s !== '2026-11-02') days.push(s);
}
const rnd = mulberry32(3700000370);
for (let i = days.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [days[i], days[j]] = [days[j], days[i]]; }
console.log(JSON.stringify({ study: days.slice(0, 8), reserve: days.slice(8, 16) }));
