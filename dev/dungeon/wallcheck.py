"""Wall and doorway gate (5LK5-1 after-action). Run on every floor after composite + erase, before split.py.
usage: python3 wallcheck.py <work_dir> <scene.json> <out_prefix> [reviewed.json]
  reviewed.json: [[x, y, w, h, "why it is fine"], ...] findings looked at by eye and accepted (e.g. a set piece)
Checks, against the code-drawn base map:
  1. art over walls: wall-band pixels of final.png that differ from base_map.png (whole wall runs, per 140 px block)
  2. doors: every door wall in scene.json must cross painted floor or a door, not stone wall texture
  3. stray walls: long thin straight structures the room art added on open floor, away from real walls
Writes <out_prefix>-overlay.jpg (Foundry walls red, doors cyan, every finding boxed yellow) and <out_prefix>.json.
Exit code 1 if anything is found. The overlay must still be looked at by eye before shipping."""
import sys, json, cv2, numpy as np

work, scene_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
base = cv2.imread(f"{work}/base_map.png"); fin = cv2.imread(f"{work}/final.png")
S = json.load(open(scene_path))
hb = cv2.cvtColor(base, cv2.COLOR_BGR2HSV)
wall = ((hb[:, :, 1] < 45) & (hb[:, :, 2] > 40)).astype(np.uint8)
diff = (np.abs(fin.astype(np.int16) - base.astype(np.int16)).sum(2) > 70).astype(np.uint8)
find = []

# 1. art over walls (doors.py paints doors and jambs over the band: ignore 60 px around each door wall and stair)
ign = np.zeros(wall.shape, np.uint8)
for w in S["walls"]:
    if w.get("door"):
        x0, y0, x1, y1 = w["c"]; cv2.rectangle(ign, (min(x0, x1) - 60, min(y0, y1) - 60), (max(x0, x1) + 60, max(y0, y1) + 60), 1, -1)
core = cv2.erode(wall, np.ones((15, 15), np.uint8)) & (1 - ign)
B = 140
H, W = wall.shape
for y in range(0, H - B + 1, B):
    for x in range(0, W - B + 1, B):
        c = core[y:y + B, x:x + B]
        if c.sum() < 0.3 * B * B: continue
        if (diff[y:y + B, x:x + B] & c).sum() > 0.25 * c.sum():
            find.append({"kind": "art over wall", "box": [x, y, B, B]})

# 2. doors cross painted stone?
fh = cv2.cvtColor(fin, cv2.COLOR_BGR2HSV)
for w in S["walls"]:
    if not w.get("door"): continue
    x0, y0, x1, y1 = w["c"]; n = 40
    xs = np.linspace(x0, x1, n).astype(int); ys = np.linspace(y0, y1, n).astype(int)
    # sample a 30 px strip across the door line
    stone = 0
    for x, y in zip(xs, ys):
        patch = fh[max(0, y - 15):y + 15, max(0, x - 15):x + 15]
        bpatch = hb[max(0, y - 15):y + 15, max(0, x - 15):x + 15]
        st = ((patch[..., 1] < 45) & (patch[..., 2] > 40)).mean()
        bst = ((bpatch[..., 1] < 45) & (bpatch[..., 2] > 40)).mean()
        stone += st > 0.6 and bst < 0.6        # stone in the art where the code map has an opening
    if stone > 0.3 * n:
        find.append({"kind": "door covered by stone", "box": [min(x0, x1) - 40, min(y0, y1) - 40, abs(x1 - x0) + 80, abs(y1 - y0) + 80]})

# 3. stray walls on open floor
floor = ((cv2.dilate(wall, np.ones((41, 41), np.uint8)) == 0) & (hb[:, :, 2] > 20)).astype(np.uint8)
d2 = cv2.morphologyEx(diff, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
for kl, kt in [((1, 180), (50, 1)), ((180, 1), (1, 50))]:
    long_ = cv2.morphologyEx(d2, cv2.MORPH_OPEN, np.ones(kl, np.uint8))
    thick = cv2.morphologyEx(d2, cv2.MORPH_OPEN, np.ones(kt, np.uint8))
    m = long_ & (1 - thick) & floor
    nn, lab, st, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, nn):
        x, y, w_, h_, a = st[i]
        if max(w_, h_) < 180: continue
        if ign[y:y + h_, x:x + w_].mean() > 0.5: continue   # doors drawn by doors.py
        if min(w_, h_) >= 18 and max(w_, h_) <= 300 and abs(max(w_, h_) - 280) < 25: continue   # doorway jamb plates drawn by doors.py
        # a real wall must be close on the perpendicular side for shelves/racks; strays stand in the open
        pad = 50
        if h_ >= w_: side = wall[y + h_ // 5:y + 4 * h_ // 5, max(0, x - pad):x + w_ + pad]   # beside its middle, not its ends
        else:        side = wall[max(0, y - pad):y + h_ + pad, x + w_ // 5:x + 4 * w_ // 5]
        if side.any(): continue
        find.append({"kind": "stray wall", "box": [int(x), int(y), int(w_), int(h_)]})

if len(sys.argv) > 4:
    ok = json.load(open(sys.argv[4]))
    inside = lambda b, o: b[0] >= o[0] - 30 and b[1] >= o[1] - 30 and b[0] + b[2] <= o[0] + o[2] + 30 and b[1] + b[3] <= o[1] + o[3] + 30
    find = [f for f in find if not any(inside(f["box"], o) for o in ok)]
vis = fin.copy()
for w in S["walls"]:
    x0, y0, x1, y1 = w["c"]; cv2.line(vis, (x0, y0), (x1, y1), (255, 255, 0) if w.get("door") else (0, 0, 255), 6)
for f in find:
    x, y, w_, h_ = f["box"]; cv2.rectangle(vis, (x - 20, y - 20), (x + w_ + 20, y + h_ + 20), (0, 255, 255), 14)
cv2.imwrite(f"{out}-overlay.jpg", cv2.resize(vis, None, fx=0.25, fy=0.25), [cv2.IMWRITE_JPEG_QUALITY, 85])
json.dump(find, open(f"{out}.json", "w"), indent=1)
kinds = {}
for f in find: kinds[f["kind"]] = kinds.get(f["kind"], 0) + 1
print(out, "findings:", kinds or "none")
sys.exit(1 if find else 0)
