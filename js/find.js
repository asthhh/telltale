// Finds the cards in a grey picture and places every dot to a small part of a pixel. No libraries.
import { CARD, FRAME, PITCH, DOT, HOLE, N, centres, decode, turn } from './card.js';
import { homography, apply } from './linear.js';

export function grey(rgba, w, h) { const g = new Uint8Array(w * h); for (let i = 0, k = 0; i < g.length; i++, k += 4) g[i] = (rgba[k] * 77 + rgba[k + 1] * 150 + rgba[k + 2] * 29) >> 8; return { g, w, h }; }
export function shrink(im, f) { // average of f x f blocks
  if (f <= 1) return im; const w = Math.floor(im.w / f), h = Math.floor(im.h / f), g = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = 0; j < f; j++) { let o = (y * f + j) * im.w + x * f; for (let i = 0; i < f; i++) s += im.g[o++]; } g[y * w + x] = s / (f * f); } return { g, w, h };
}
function dark({ g, w, h }, r) { // darker than the mean of its surroundings
  const I = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const c = Math.max(0, x - r), d = Math.min(w, x + r + 1), t = (I[b * (w + 1) + d] - I[a * (w + 1) + d] - I[b * (w + 1) + c] + I[a * (w + 1) + c]) / ((b - a) * (d - c)); m[y * w + x] = g[y * w + x] < t * .88 - 3 ? 1 : 0; } } return m;
}
function blobs(m, w, h, least) { // connected dark areas: for each row of a blob keep its two ends
  const seen = new Uint8Array(w * h), out = [], st = new Int32Array(w * h);
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || seen[s]) continue; let n = 0, k = 0, area = 0; const rows = new Map(); st[n++] = s; seen[s] = 1;
    while (n) { const c = st[--n], x = c % w, y = (c - x) / w; area++; const r = rows.get(y); if (!r) rows.set(y, [x, x]); else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; }
      if (x > 0 && m[c - 1] && !seen[c - 1]) { seen[c - 1] = 1; st[n++] = c - 1; } if (x < w - 1 && m[c + 1] && !seen[c + 1]) { seen[c + 1] = 1; st[n++] = c + 1; } if (y > 0 && m[c - w] && !seen[c - w]) { seen[c - w] = 1; st[n++] = c - w; } if (y < h - 1 && m[c + w] && !seen[c + w]) { seen[c + w] = 1; st[n++] = c + w; } }
    if (area >= least && rows.size > 12) out.push({ area, rows });
  } return out;
}
function hull(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const s = []; for (const p of Q) { while (s.length > 1 && c(s.at(-2), s.at(-1), p) <= 0) s.pop(); s.push(p); } s.pop(); return s; }; return [...half(P), ...half([...P].reverse())]; }
const area = Q => Math.abs(Q.reduce((s, p, i) => { const q = Q[(i + 1) % Q.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
function quad(H) { // the four hull corners that enclose the largest area
  let Q = [...H]; if (Q.length < 4) return null; if (Q.length > 40) { const k = Math.ceil(Q.length / 40); const far = [...H].sort((a, b) => a[0] + a[1] - b[0] - b[1]); Q = H.filter((p, i) => i % k === 0 || p === far[0] || p === far.at(-1)); }
  while (Q.length > 4) { let best = Infinity, at = 0; for (let i = 0; i < Q.length; i++) { const a = Q[(i + Q.length - 1) % Q.length], b = Q[i], c = Q[(i + 1) % Q.length], t = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); if (t < best) { best = t; at = i; } } Q.splice(at, 1); } return Q;
}
const at = ({ g, w, h }, x, y) => { if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return NaN; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = j * w + i; return (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + w] * (1 - a) + g[o + w + 1] * a) * b; };

function readCard(im, H, dotsToo) { // are frame, white and dots where a card has them?
  const s = (x, y) => { const p = apply(H, x, y); return at(im, p[0], p[1]); }, h = CARD / 2 - FRAME / 2, inn = CARD / 2 - FRAME - 1; let black = 0, white = 0; const T = [-.8, -.4, 0, .4, .8];
  for (const t of T) for (const [x, y] of [[t * h, -h], [t * h, h], [-h, t * h], [h, t * h]]) black += s(x, y) / 20;
  for (const t of T) for (const [x, y] of [[t * inn, -inn], [t * inn, inn], [-inn, t * inn], [inn, t * inn]]) white += s(x, y) / 20;
  if (!(white - black > 25)) return null; if (!dotsToo) return { contrast: white - black }; const mid = (white + black) / 2, bits = []; let clear = Infinity;
  for (const [x, y] of centres) { let ring = 0; const r = (DOT + HOLE) / 2; for (let k = 0; k < 8; k++) ring += s(x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4)) / 8; if (!(ring < mid + (white - black) * .2)) return null; const c = s(x, y), q = (c - ring) / (white - black); bits.push(q > .22 ? 0 : 1); clear = Math.min(clear, Math.abs(q - .22)); }
  const d = decode(bits); return d && { ...d, contrast: white - black, clear };
}
/** Centre of each dot, weighed in the plane of the card so that a slanted view does not pull it aside. */
function refine(im, H) {
  let P = null;
  for (let pass = 0; pass < 3; pass++) {
    P = []; const good = [], where = [], R = PITCH / 2 - .05, step = .1;
    for (let i = 0; i < centres.length; i++) {
      const [cx, cy] = centres[i], v = []; let sx = 0, sy = 0, sw = 0; const edge = [];
      for (let y = -R; y <= R + 1e-9; y += step) for (let x = -R; x <= R + 1e-9; x += step) { const r = Math.hypot(x, y); if (r > R) continue; const p = apply(H, cx + x, cy + y), g = at(im, p[0], p[1]); if (Number.isNaN(g)) return null; v.push([x, y, g]); if (r > R - .25) edge.push([x, y, g]); }
      // white paper as a sloping plane, so uneven light does not move the centre
      let a = 0, bx = 0, by = 0, xx = 0, yy = 0; for (const [x, y, g] of edge) { a += g; bx += x * g; by += y * g; xx += x * x; yy += y * y; } a /= edge.length; bx /= xx; by /= yy;
      for (const [x, y, g] of v) { const w = Math.max(0, a + bx * x + by * y - g - 4); sx += w * x; sy += w * y; sw += w; }
      if (!sw) return null; const q = [cx + sx / sw, cy + sy / sw]; where.push(apply(H, q[0], q[1])); good.push(centres[i]);
    }
    P = where; H = homography(good, where); if (!H) return null;
  }
  return { H, dots: P };
}
/** All cards in the picture: [{ number, role, dots: 25 image points in card order, H, contrast }] */
export function findCards(im, side = 1500) {
  const out = new Map();
  for (const target of [side, side * .6]) {
    const f = Math.max(1, Math.round(Math.max(im.w, im.h) / target)), s = shrink(im, f), m = dark(s, Math.round(Math.max(s.w, s.h) / 28));
    for (const b of blobs(m, s.w, s.h, 90)) {
      const pts = []; for (const [y, [a, c]] of b.rows) pts.push([a, y], [c + 1, y], [a, y + 1], [c + 1, y + 1]); const Q = quad(hull(pts)); if (!Q || area(Q) < 500) continue;
      const fill = b.area / area(Q); if (fill < .12 || fill > .75) continue; const h = CARD / 2, H0 = homography([[-h, -h], [h, -h], [h, h], [-h, h]], Q.map(([x, y]) => [x * f, y * f])); if (!H0) continue;
      if (!readCard(im, H0)) continue; // dots first, then the code, which needs an exact position
      const r = refine(im, H0), d = r && readCard(im, r.H, true); if (!d) continue; const key = d.number * 4 + d.role; if (out.has(key)) continue; let dots = r.dots; for (let k = 0; k < d.quarter; k++) dots = dots.map((_, i) => dots[turn(i)]);
      out.set(key, { number: d.number, role: d.role, dots, contrast: d.contrast, size: Math.sqrt(area(Q)) * f });
    }
  }
  return [...out.values()];
}
