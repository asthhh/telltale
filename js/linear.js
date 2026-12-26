// Small dense solver and least squares, enough for a photo of three cards.
export function solve(A, b) { // Gaussian elimination with pivoting, A is changed
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-14) return null; [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (f) { for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } }
  }
  const x = Array(n); for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; } return x;
}
export const apply = (h, x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
/** Homography from plane points to image points (at least four), linear least squares. */
export function homography(P, Q) {
  const A = Array.from({ length: 8 }, () => Array(8).fill(0)), b = Array(8).fill(0), add = (row, v) => { for (let i = 0; i < 8; i++) { if (!row[i]) continue; for (let j = 0; j < 8; j++) A[i][j] += row[i] * row[j]; b[i] += row[i] * v; } };
  P.forEach(([x, y], i) => { const [u, v] = Q[i]; add([x, y, 1, 0, 0, 0, -u * x, -u * y], u); add([0, 0, 0, x, y, 1, -v * x, -v * y], v); }); return solve(A, b);
}
/** Levenberg-Marquardt with numeric derivatives. f(p) returns residuals. */
export function fit(f, p0, steps, loops = 30) {
  let p = [...p0], r = f(p), e = r.reduce((s, v) => s + v * v, 0), lam = 1e-3; const n = p.length; let J = null;
  for (let it = 0; it < loops; it++) {
    J = steps.map((d, k) => { const q = [...p]; q[k] += d; const a = f(q); q[k] -= 2 * d; const b = f(q); return a.map((v, i) => (v - b[i]) / (2 * d)); });
    const A = J.map(a => J.map(b => a.reduce((s, v, i) => s + v * b[i], 0))), g = J.map(a => -a.reduce((s, v, i) => s + v * r[i], 0)); let moved = false;
    for (let t = 0; t < 8; t++) { const d = solve(A.map((row, i) => row.map((v, j) => i === j ? v * (1 + lam) + 1e-18 : v)), [...g]); if (d) { const q = p.map((v, i) => v + d[i]), s = f(q), w = s.reduce((a, v) => a + v * v, 0); if (w < e) { const gain = (e - w) / e; p = q; r = s; e = w; lam /= 5; moved = gain > 1e-9; break; } } lam *= 6; }
    if (!moved) break;
  }
  return { p, r, e, J };
}
