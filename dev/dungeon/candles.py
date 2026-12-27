"""Candle lights (5LK5-1 after-action: every candle drawn on the map gets a light).
usage: python3 candles.py <final.png> <scene.json> [--sheet out.jpg] [--skip x,y;x,y]
Finds lit candle flames in the finished map (small bright warm-white blobs), merges flames of one candelabrum
(within 110 px), and writes them into scene.json "lights" with role "candle" (replacing earlier candle lights).
Gold coins can match: always look at the contact sheet (--sheet) and pass the false hits with --skip."""
import sys, json, cv2, numpy as np

fin, scene_path = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
sheet = args[args.index("--sheet") + 1] if "--sheet" in args else None
skip = []
if "--skip" in args:
    skip = [tuple(int(v) for v in p.split(",")) for p in args[args.index("--skip") + 1].split(";") if p]

im = cv2.imread(fin)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
h, s, v = [hsv[:, :, i].astype(int) for i in range(3)]
m = ((v >= 245) & (h >= 12) & (h <= 35) & (s >= 60)).astype(np.uint8)
m = cv2.dilate(m, np.ones((25, 25), np.uint8))
n, lab, st, cen = cv2.connectedComponentsWithStats(m)
pts = [(int(cen[i][0]), int(cen[i][1])) for i in range(1, n) if 700 <= st[i][4] <= 20000]
merged = []
for x, y in pts:
    if any(abs(x - a) < 110 and abs(y - b) < 110 for a, b in merged): continue
    if any(abs(x - a) < 110 and abs(y - b) < 110 for a, b in skip): continue
    merged.append((x, y))

S = json.load(open(scene_path))
S["lights"] = [l for l in S.get("lights", []) if l.get("role") != "candle"] + [
    {"x": x, "y": y, "color": "#ffb060", "dim": 15, "bright": 5, "role": "candle"} for x, y in merged]
json.dump(S, open(scene_path, "w"))
print(len(merged), "candle lights", merged)

if sheet:
    tiles = []
    for k, (x, y) in enumerate(merged):
        c = im[max(0, y - 90):y + 90, max(0, x - 90):x + 90]
        c = cv2.resize(c, (180, 180)); cv2.putText(c, f"{x},{y}", (4, 18), 0, 0.5, (0, 255, 0), 1); tiles.append(c)
    while len(tiles) % 8 or not tiles: tiles.append(np.zeros((180, 180, 3), np.uint8))
    cv2.imwrite(sheet, np.vstack([np.hstack(tiles[i:i + 8]) for i in range(0, len(tiles), 8)]))
