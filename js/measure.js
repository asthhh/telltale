// From the dots of three paper cards to where card C sits on the wall. A and B are on one side of the crack, C on the other.
// Walls are not flat, so each card has its own tilt and height. Photos from several sides are solved together:
// where the camera stood, how each card lies, and the focal length all come out of the dots.
import { centres } from './card.js';
import { homography, solve } from './linear.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
export function rot(w) { // rotation vector to matrix, row by row
  const t = Math.hypot(w[0], w[1], w[2]); if (t < 1e-12) return [1, -w[2], w[1], w[2], 1, -w[0], -w[1], w[0], 1]; const [x, y, z] = w.map(v => v / t), c = Math.cos(t), s = Math.sin(t), d = 1 - c;
  return [c + x * x * d, x * y * d - z * s, x * z * d + y * s, y * x * d + z * s, c + y * y * d, y * z * d - x * s, z * x * d - y * s, z * y * d + x * s, c + z * z * d];
}
function vec(R) { const c = Math.max(-1, Math.min(1, (R[0] + R[4] + R[8] - 1) / 2)), t = Math.acos(c), k = t < 1e-9 ? .5 : t / (2 * Math.sin(t)); return [(R[7] - R[5]) * k, (R[2] - R[6]) * k, (R[3] - R[1]) * k]; }
const mul = (R, x, y, z) => [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];
const SD = { dot: .1, f: .12, bend: .02, tilt: 3 * Math.PI / 180, high: 3 }; // what is believed before looking: pixels, share, share, radians, mm

/** photos: [{ A, B, C, size: [w, h] }], 25 image points per card. All photos of one visit, same camera and zoom. */
export function reading(photos) {
  const n = photos.length, S = photos.map(p => Math.max(...p.size)), F0 = .75; // focal length as a share of the long side
  const pose = (dots, p, s) => { const H = homography(centres, dots.map(([u, v]) => [(u - p.size[0] / 2) / (s * F0), (v - p.size[1] / 2) / (s * F0)])); if (!H) return null; let a = [H[0], H[3], H[6]], b = [H[1], H[4], H[7]], t = [H[2], H[5], 1]; const l = 2 / (Math.hypot(...a) + Math.hypot(...b)); t = t.map(v => v * l); a = norm(a); b = norm(b.map((v, i) => v - a[i] * dot(a, b))); const c = cross(a, b); return { R: [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]], t }; };
  const cams = photos.map((p, i) => pose(p.A, p, S[i])); if (cams.some(c => !c)) return null;
  const flat = k => { const q = photos.map((p, i) => { const c = cams[i], o = pose(p[k], p, S[i]); if (!o) return null; const d = o.t.map((v, j) => v - c.t[j]), R = c.R, x = R[0] * d[0] + R[3] * d[1] + R[6] * d[2], y = R[1] * d[0] + R[4] * d[1] + R[7] * d[2], ax = R[0] * o.R[0] + R[3] * o.R[3] + R[6] * o.R[6], ay = R[1] * o.R[0] + R[4] * o.R[3] + R[7] * o.R[6]; return [x, y, Math.atan2(ay, ax)]; }).filter(Boolean); return [0, 1, 2].map(j => q.map(v => v[j]).sort((a, b) => a - b)[Math.floor(q.length / 2)]); };
  const b = flat('B'), c = flat('C'); // parameters: log focal, bend, B (3 turn, 3 place), C (same), then 6 per photo
  let p = [0, 0, 0, 0, b[2], b[0], b[1], 0, 0, 0, c[2], c[0], c[1], 0]; for (const q of cams) p.push(...vec(q.R), ...q.t); const G = 14, P = p.length;
  const step = [1e-5, 1e-5, 1e-5, 1e-5, 1e-5, 1e-3, 1e-3, 1e-3, 1e-5, 1e-5, 1e-5, 1e-3, 1e-3, 1e-3]; for (let i = 0; i < n; i++) step.push(1e-6, 1e-6, 1e-6, 1e-3, 1e-3, 1e-3);
  const world = p => [null, 1, 2].map((k, j) => { if (!j) return centres.map(([x, y]) => [x, y, 0]); const o = 2 + (j - 1) * 6, R = rot(p.slice(o, o + 3)); return centres.map(([x, y]) => { const q = mul(R, x, y, 0); return [q[0] + p[o + 3], q[1] + p[o + 4], q[2] + p[o + 5]]; }); });
  const shot = (p, W, i) => { const o = G + i * 6, R = rot(p.slice(o, o + 3)), t = p.slice(o + 3, o + 6), s = S[i], f = s * F0 * Math.exp(p[0]), k = p[1], [w, h] = photos[i].size, half = Math.hypot(w, h) / 2, out = new Float64Array(150); let m = 0; for (let j = 0; j < 3; j++) { const D = photos[i]['ABC'[j]]; for (let d = 0; d < 25; d++) { const X = W[j][d], q = mul(R, X[0], X[1], X[2]), z = q[2] + t[2], u = f * (q[0] + t[0]) / z, v = f * (q[1] + t[1]) / z, g = 1 + k * (u * u + v * v) / (half * half); out[m++] = (u * g + w / 2 - D[d][0]) / SD.dot; out[m++] = (v * g + h / 2 - D[d][1]) / SD.dot; } } return out; };
  const prior = p => [p[0] / SD.f, p[1] / SD.bend, ...[2, 8].flatMap(o => [p[o] / SD.tilt, p[o + 1] / SD.tilt, p[o + 5] / SD.high])], cost = r => r.reduce((s, a) => { for (const v of a) s += v * v; return s; }, 0);
  const all = p => { const W = world(p); return [...photos.map((_, i) => shot(p, W, i)), prior(p)]; }; let r = all(p), e = cost(r), lam = 1e-3, A, g;
  const normal = () => { // each photo depends on the 14 shared numbers and its own 6
    A = Array.from({ length: P }, () => new Float64Array(P)); g = new Float64Array(P); const cols = Array.from({ length: n + 1 }, () => []); const put = (k, i, a, b) => { const d = new Float64Array(a.length); for (let j = 0; j < d.length; j++) d[j] = (a[j] - b[j]) / (2 * step[k]); cols[i].push([k, d]); };
    for (let k = 0; k < P; k++) { const u = [...p], v = [...p]; u[k] += step[k]; v[k] -= step[k]; if (k < G) { const a = all(u), b = all(v); for (let i = 0; i <= n; i++) put(k, i, a[i], b[i]); } else { const i = Math.floor((k - G) / 6), W = world(p); put(k, i, shot(u, W, i), shot(v, W, i)); } }
    cols.forEach((C, i) => C.forEach(([k, a]) => { for (const [l, b] of C) { if (l > k) continue; let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * b[j]; A[k][l] += s; if (l !== k) A[l][k] += s; } let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * r[i][j]; g[k] -= s; }));
  };
  for (let it = 0; it < 25; it++) { normal(); let gain = 0; for (let t = 0; t < 8; t++) { const d = solve(A.map((R, i) => Array.from(R, (v, j) => i === j ? v * (1 + lam) + 1e-12 : v)), Array.from(g)); if (d) { const q = p.map((v, i) => v + d[i]), s = all(q), w = cost(s); if (w < e) { gain = (e - w) / e; p = q; r = s; e = w; lam /= 6; break; } } lam *= 6; } if (gain < 1e-7) break; }
  // C in the frame of A and B: x from A to B, z out of the wall. The middle between A and B is zero.
  const pos = o => p.slice(o + 3, o + 6), face = o => { const R = rot(p.slice(o, o + 3)); return [R[2], R[5], R[8]]; }, B = pos(2), C = pos(8), base = Math.hypot(...B), x = norm(B); let z = [0, 0, 1].map((v, i) => v + face(2)[i]); z = norm(z.map((v, i) => v - x[i] * dot(z, x))); const y = cross(z, x), d = C.map((v, i) => v - B[i] / 2), RC = rot(p.slice(8, 11)), up = [RC[0], RC[3], RC[6]];
  let dots = 0; for (let i = 0; i < n; i++) for (const v of r[i]) dots += v * v; const rms = Math.sqrt(dots / (150 * n - P)) * SD.dot; normal(); const sd = [11, 12, 13].map(k => { const b = Array(P).fill(0); b[k] = 1; const x = solve(A.map(R => Array.from(R)), b); return x ? Math.sqrt(Math.max(0, x[k])) * Math.max(1, rms / SD.dot) : NaN; });
  const views = []; for (let i = 0; i < n; i++) { const R = rot(p.slice(G + i * 6, G + i * 6 + 3)); views.push([R[6], R[7], R[8]]); } let spread = 0; for (const a of views) for (const b of views) spread = Math.max(spread, Math.acos(Math.min(1, Math.abs(dot(a, b)))) * 180 / Math.PI);
  return { n, base, x: dot(d, x), y: dot(d, y), z: dot(d, z), turn: Math.atan2(dot(up, y), dot(up, x)), rms, sd: Math.hypot(sd[0], sd[1]), sdOut: sd[2], spread, pxmm: Math.min(...photos.map(q => Math.hypot(q.A[4][0] - q.A[0][0], q.A[4][1] - q.A[0][1]) / 25.6)) };
}
/** Movement of C since the first visit, in mm. The wall between A and B has no crack, so their distance corrects for paper that swelled or shrank. */
export function movement(first, now) {
  const k = first.base / now.base, open = now.x * k - first.x, slip = now.y * k - first.y, out = first.z - now.z * k, // z points into the wall
     t = now.turn - first.turn;
  return { open, slip, out, size: Math.hypot(open, slip), turn: Math.atan2(Math.sin(t), Math.cos(t)) * 180 / Math.PI, paper: (now.base / first.base - 1) * 100, sd: Math.hypot(now.sd, first.sd) };
}
