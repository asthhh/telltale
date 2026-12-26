"""Decodes the photos and hands raw grey pixels to eval/read.mjs, then compares with the truth."""
import sys, json, subprocess, cv2, numpy as np
d = sys.argv[1]; T = json.load(open(d + '/truth.json')); p = subprocess.Popen(['node', 'eval/read.mjs'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
for t in T:
    for v in range(2):
        for s in range(3):
            g = cv2.imread(f"{d}/{t['i']:03d}_{v}_{s}.jpg", 0); p.stdin.write(np.array([g.shape[1], g.shape[0]], np.uint32).tobytes() + g.tobytes())
R = json.loads(p.communicate()[0]); e, still, raw, miss = [], [], [], 0
for t, r in zip(T, R['cases']):
    miss += r['missed']
    if not r['ok']: continue
    x = np.hypot(r['open'] - t['open'], r['slip'] - t['slip']); e.append(x); raw.append(np.hypot(r['rawOpen'] - t['open'], r['rawSlip'] - t['slip']))
    if t['open'] == 0 and t['slip'] == 0: still.append(r['size'])
q = lambda a: dict(n=len(a), median=round(float(np.median(a)), 3), p95=round(float(np.quantile(a, .95)), 3), max=round(float(np.max(a)), 3))
print(json.dumps(dict(cases=len(T), photosMissed=miss, error_mm=q(e), withoutCardB_mm=q(raw), nothingMoved_mm=q(still), msPerPhoto=R['ms']), indent=1))
