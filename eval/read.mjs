import fs from 'node:fs'; import { findCards } from '../js/find.js'; import { reading, movement } from '../js/measure.js';
const b = fs.readFileSync(0); let o = 0, n = 0, ms = 0; const cases = [];
while (o < b.length) {
  const visits = [[], []]; let missed = 0; for (let v = 0; v < 2; v++) for (let s = 0; s < 3; s++) { const w = b.readUInt32LE(o), h = b.readUInt32LE(o + 4); o += 8; const im = { g: b.subarray(o, o + w * h), w, h }; o += w * h; const t = performance.now(), c = findCards(im), k = Object.fromEntries(c.map(q => ['ABC'[q.role], q.dots])); if (k.A && k.B && k.C) visits[v].push({ ...k, size: [w, h] }); else missed++; ms += performance.now() - t; n++; }
  if (!visits[0].length || !visits[1].length) { cases.push({ ok: false, missed }); continue; } const a = reading(visits[0]), c = reading(visits[1]), m = movement(a, c); cases.push({ ok: true, missed, ...m, rawOpen: c.x - a.x, rawSlip: c.y - a.y, rms: c.rms });
}
console.log(JSON.stringify({ cases, ms: Math.round(ms / n) }));
