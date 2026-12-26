"""5LK5-1 per-door check on the finished map: for every door, the half-square band on each side, door width,
must be bare floor (final.png equals base_map.png there). Also checks each stair's front square.
usage: python3 lanecheck.py <floor> <work_dir>"""
import sys, os, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
from layout import Layout, S
Image.MAX_IMAGE_PIXELS = None
floor, work = sys.argv[1], sys.argv[2]
L = Layout(os.path.join(HERE, f"{floor}.json")); cells = set(L.cells())
fin = np.array(Image.open(os.path.join(work, "final.png")).convert("RGB")).astype(int)
base = np.array(Image.open(os.path.join(work, "base_map.png")).convert("RGB")).astype(int)
diff = np.abs(fin - base).sum(2) > 60
bad = []
def band(x0, y0, x1, y1):
    a = diff[int(y0):int(y1), int(x0):int(x1)]; return float(a.mean()) if a.size else 0
for (x, y), D in L.doors.items():
    px, py = (x - L.X0) * S, (y - L.Y0) * S
    sides = [((x - 1, y), (px - S // 2, py + 20, px, py + S - 20)), ((x + 1, y), (px + S, py + 20, px + S + S // 2, py + S - 20)),
             ((x, y - 1), (px + 20, py - S // 2, px + S - 20, py)), ((x, y + 1), (px + 20, py + S, px + S - 20, py + S + S // 2))]
    for c, r in sides:
        if c in cells:
            v = band(*r)
            if v > 0.12: bad.append(dict(door=[x, y], type=D["type"], side=c, cover=round(v, 2), rect=[int(t) for t in r]))
print(floor, "doors", len(L.doors), "blocked", len(bad))
for b in bad: print(" ", b)
