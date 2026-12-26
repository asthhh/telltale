"""Draws photos of the three cards with a known movement: slant, uneven light, blur, lens bend, noise, JPEG.
The renderer shares no code with the reader. Usage: python3 eval/render.py OUT N SEED [mode]"""
import sys, json, subprocess, numpy as np, cv2, os
out, N, seed = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); rng = np.random.default_rng(seed); os.makedirs(out, exist_ok=True)
S = 24  # texture pixels per mm
bits = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {encode} from './js/card.js'; console.log(JSON.stringify([0,1,2].map(r=>encode(7,r))))"]))
def card(b, scale=1.0):
    n = int(50 * S); t = np.full((n, n), 235, np.uint8); c = n / 2; k = S * scale; p = lambda v: int(round((c + v * k) * 16))
    cv2.rectangle(t, (p(-22), p(-22)), (p(22), p(22)), 28, -1, cv2.LINE_AA, 4); cv2.rectangle(t, (p(-18), p(-18)), (p(18), p(18)), 235, -1, cv2.LINE_AA, 4)
    for i in range(25):
        x, y = (i % 5 - 2) * 6.4, (i // 5 - 2) * 6.4; cv2.circle(t, (p(x), p(y)), int(round(2.1 * k * 16)), 28, -1, cv2.LINE_AA, 4)
        if not b[i]: cv2.circle(t, (p(x), p(y)), int(round(1.05 * k * 16)), 235, -1, cv2.LINE_AA, 4)
    return t
W, H = 4000, 3000; rows = []
def wall(poses, scale):
    w, h = int(300 * S / 2), int(220 * S / 2); s2 = S / 2; T = cv2.GaussianBlur(rng.normal(0, 1, (h // 4, w // 4)).astype(np.float32), (0, 0), 3); T = cv2.resize(T / T.std(), (w, h)) * 5 + 178; T += cv2.resize(rng.normal(0, 3, (h, w)).astype(np.float32), (w, h))
    pts = np.array([[int((170 + 6 * np.sin(y / 9) + rng.normal(0, .8)) * s2), int(y * s2)] for y in range(0, 221, 3)]); cv2.polylines(T, [pts], False, 60, int(rng.uniform(1, 4) * s2), cv2.LINE_AA)
    for b, (x, y, a) in zip(bits, poses):
        t = card(b, scale); n = t.shape[0]; c, s = np.cos(a) * .5, np.sin(a) * .5; M = np.array([[c, -s, (x + 95) * s2 - (c - s) * n / 2], [s, c, (y + 110) * s2 - (s + c) * n / 2]]); m = cv2.warpAffine(np.full((n, n), 255, np.uint8), M, (w, h), flags=cv2.INTER_AREA); q = cv2.warpAffine(t, M, (w, h), flags=cv2.INTER_LINEAR); T = np.where(m > 127, q.astype(np.float32), T)
    return T, s2
for i in range(N):
    a = np.radians(rng.normal(0, 2, 3)); base = [(0, 0, a[0]), (50 + rng.uniform(-1, 3), rng.uniform(-2, 2), a[1]), (102 + rng.uniform(0, 8), rng.uniform(-3, 3), a[2])]
    open_, slip, rot = (0, 0, 0) if i % 3 == 0 else (rng.uniform(-.5, 3), rng.uniform(-1.5, 1.5), np.radians(rng.normal(0, .3))); ax = np.arctan2(base[1][1], base[1][0]); c, s = np.cos(ax), np.sin(ax)
    moved = [base[0], base[1], (base[2][0] + open_ * c - slip * s, base[2][1] + open_ * s + slip * c, base[2][2] + rot)]; grow = 1 + rng.uniform(-.004, .004)
    for visit, (poses, scale) in enumerate([(base, 1.0), (moved, grow)]):
        T, s2 = wall(poses, scale)
        for shot in range(3):
            f = 3000 * rng.uniform(.95, 1.05); tilt, pan, roll = np.radians(rng.uniform(-22, 22)), np.radians(rng.uniform(-22, 22)), np.radians(rng.uniform(-12, 12)); dist = rng.uniform(260, 420)
            Rx = np.array([[1, 0, 0], [0, np.cos(tilt), -np.sin(tilt)], [0, np.sin(tilt), np.cos(tilt)]]); Ry = np.array([[np.cos(pan), 0, np.sin(pan)], [0, 1, 0], [-np.sin(pan), 0, np.cos(pan)]]); Rz = np.array([[np.cos(roll), -np.sin(roll), 0], [np.sin(roll), np.cos(roll), 0], [0, 0, 1]]); R = Rz @ Rx @ Ry
            t = np.array([rng.uniform(-15, 15), rng.uniform(-15, 15), dist]); K = np.array([[f, 0, W / 2], [0, f, H / 2], [0, 0, 1]]); G = K @ np.column_stack([R[:, 0], R[:, 1], t]) @ np.array([[1, 0, -50], [0, 1, 0], [0, 0, 1]]) @ np.array([[1 / s2, 0, -95], [0, 1 / s2, -110], [0, 0, 1]])
            k1 = rng.uniform(-.02, .02); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, v = (xx - W / 2) / 2500, (yy - H / 2) / 2500; g = 1 - k1 * (u * u + v * v) + 3 * k1 * k1 * (u * u + v * v) ** 2; X, Y = u * g * 2500 + W / 2, v * g * 2500 + H / 2; Gi = np.linalg.inv(G); D = Gi[2, 0] * X + Gi[2, 1] * Y + Gi[2, 2]
            P = cv2.remap(T.astype(np.float32), ((Gi[0, 0] * X + Gi[0, 1] * Y + Gi[0, 2]) / D).astype(np.float32), ((Gi[1, 0] * X + Gi[1, 1] * Y + Gi[1, 2]) / D).astype(np.float32), cv2.INTER_LINEAR, borderValue=150)
            P = cv2.GaussianBlur(P, (0, 0), rng.uniform(.8, 2.2)); L = 1 + rng.uniform(-.25, .25) * u + rng.uniform(-.25, .25) * v; P = P * L * rng.uniform(.65, 1.02); P = np.clip(P + rng.normal(0, rng.uniform(2, 6), P.shape), 0, 255).astype(np.uint8); name = f'{i:03d}_{visit}_{shot}.jpg'; cv2.imwrite(f'{out}/{name}', P, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(80, 95))])
    rows.append(dict(i=i, open=open_, slip=slip, rot=float(np.degrees(rot)), paper=(grow - 1) * 100))
json.dump(rows, open(f'{out}/truth.json', 'w'))
