// Real walls are not flat. Each card gets its own tilt and height, the same on every visit, and only the camera moves.
// Nothing else changes, so every movement the reader reports is an error. Usage: node eval/uneven.mjs
import { centres } from '../js/card.js'; import { reading, movement } from '../js/measure.js';
let s = 7; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, n = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), R = Math.PI / 180;
const q = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))].toFixed(3);
function shoot(cards, view, shift) {
  const t = (r() * 2 - 1) * view * R, p = (r() * 2 - 1) * view * R, ro = n() * 5 * R, d = 300 + r() * 100, f = 3000, ct = Math.cos(t), st = Math.sin(t), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(ro), sr = Math.sin(ro);
  const pr = c => centres.map(([x, y]) => { let X = c.x + x - 50 + (c.k === 2 ? shift : 0), Y = c.y + y, Z = c.z + c.tx * x + c.ty * y; [Y, Z] = [ct * Y - st * Z, st * Y + ct * Z]; [X, Z] = [cp * X + sp * Z, -sp * X + cp * Z]; [X, Y] = [cr * X - sr * Y, sr * X + cr * Y]; return [2000 + f * X / (Z + d) + n() * .06, 1500 + f * Y / (Z + d) + n() * .06]; });
  return { A: pr(cards[0]), B: pr(cards[1]), C: pr(cards[2]), size: [4000, 3000] };
}
const rows = [];
for (const [wall, tilt, high] of [['flat', 0, 0], ['painted plaster', .5, .3], ['rough plaster', 1.5, 1]]) for (const view of [5, 12, 25]) for (const shots of [1, 3, 5, 8]) {
  const E = [], Z = []; for (let i = 0; i < 120; i++) { const C = [0, 50, 105].map((x, k) => ({ k, x, y: n(), z: n() * high, tx: n() * tilt * R, ty: n() * tilt * R })), v = () => reading(Array.from({ length: shots }, () => shoot(C, view, 0))); { const a = v(), b = v(), m = movement(a, b); E.push(m.size); Z.push(m.size / m.sd); }; }
  rows.push({ wall, view, shots, median: q(E, .5), p95: q(E, .95), z95: q(Z, .95) });
}
console.table(rows); if (process.argv[2] === '--json') console.log(JSON.stringify(rows));
