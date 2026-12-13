# Draws what tools/plan2.mjs worked out: python3 tools/plan2.py <json> <png> [u0,u1 to zoom on]
import json, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1])); roads = d['roads']; main = roads[0]
zoom = [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] else None
pts = lambda r: [(r['pos'][i*3], r['pos'][i*3+1], r['pos'][i*3+2]) for i in range(r['n'])]
P = [pts(r) for r in roads]
src = P[0][zoom[0]:zoom[1]] if zoom else [q for p in P for q in p]
pad = 120 if zoom else 60
x0 = min(q[0] for q in src) - pad; x1 = max(q[0] for q in src) + pad; z0 = min(q[2] for q in src) - pad; z1 = max(q[2] for q in src) + pad
W = 1800; k = W / (x1 - x0); H = int((z1 - z0) * k)
im = Image.new('RGB', (W, H), (16, 14, 20)); dr = ImageDraw.Draw(im)
X = lambda x: (x - x0) * k; Z = lambda z: (z - z0) * k
ys = [q[1] for q in P[0]]; ylo, yhi = min(ys), max(ys)
def col(y, base):
    t = (y - ylo) / max(1, yhi - ylo)
    return tuple(int(c * (0.45 + 0.55 * t)) for c in base)
BASE = [(255, 200, 120), (120, 220, 255), (255, 120, 200), (140, 255, 140), (255, 255, 120)]
for ri, r in enumerate(roads):
    p = P[ri]
    for i in range(0, r['n'] - 1 + (0 if r['open'] else 1)):
        a = p[i]; b = p[(i + 1) % r['n']]
        w = max(1, int(r['hw'][i] * 2 * k))
        surf = r['flags'][i] & 1
        dr.line([X(a[0]), Z(a[2]), X(b[0]), Z(b[2])], fill=col(a[1], BASE[ri % 5]) if surf else (90, 90, 110), width=w if surf else 1)
for ri, r in enumerate(roads):
    p = P[ri]; step = 40 if zoom else 100
    for i in range(0, r['n'], step):
        dr.text((X(p[i][0]) + 4, Z(p[i][2]) + 2), f"{i}:{p[i][1]:.0f}", fill=(255, 255, 255) if ri == 0 else BASE[ri % 5])
for f in d['features']:
    i = int((f['u0'] + f['u1']) / 2) % main['n']
    dr.text((X(P[0][i][0]) + 8, Z(P[0][i][2]) - 12), f['name'], fill=(255, 240, 90))
for name, u in d['marks'].items():
    i = int(u) % main['n']
    dr.ellipse([X(P[0][i][0]) - 4, Z(P[0][i][2]) - 4, X(P[0][i][0]) + 4, Z(P[0][i][2]) + 4], outline=(255, 80, 80))
    dr.text((X(P[0][i][0]) + 6, Z(P[0][i][2]) + 6), name, fill=(255, 120, 120))
dr.ellipse([X(P[0][0][0]) - 7, Z(P[0][0][2]) - 7, X(P[0][0][0]) + 7, Z(P[0][0][2]) + 7], fill=(255, 255, 255))
im.save(sys.argv[2]); print('wrote', sys.argv[2], f'{x1-x0:.0f} x {z1-z0:.0f} m')
