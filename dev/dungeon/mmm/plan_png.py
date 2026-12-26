import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from layout import Layout
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); Z = 28
ims = []
for f in ["basement", "ground", "upper", "attic"]:
    L = Layout(os.path.join(HERE, f + ".json"))
    m = L.floor_mask(scale=Z / 280)
    im = Image.new("RGB", (m.shape[1], m.shape[0] + 30), (30, 30, 30)); px = im.load()
    for y in range(m.shape[0]):
        for x in range(m.shape[1]):
            if m[y, x]: px[x, y + 30] = (200, 190, 170)
    d = ImageDraw.Draw(im); d.text((5, 5), f, fill=(255, 255, 0))
    for (x, y), D in L.doors.items():
        X, Y = (x - L.X0) * Z, (y - L.Y0) * Z + 30
        col = {1: (160, 80, 20), 2: (80, 200, 80), 3: (255, 0, 0), 5: (255, 0, 255)}.get(D["type"], (0, 0, 255))
        d.rectangle([X + 6, Y + 6, X + Z - 6, Y + Z - 6], fill=col)
    for st in L.stairs:
        X, Y = (st["x"] - L.X0) * Z, (st["y"] - L.Y0) * Z + 30
        d.rectangle([X + 2, Y + 2, X + 2 * Z - 2, Y + 2 * Z - 2], outline=(0, 120, 255), width=3); d.text((X + 4, Y + 4), st["id"], fill=(0, 0, 200))
    for rm in L.rooms():
        x, y, w, h = rm["rect"]
        d.rectangle([(x - L.X0) * Z, (y - L.Y0) * Z + 30, (x + w - L.X0) * Z, (y + h - L.Y0) * Z + 30], outline=(200, 0, 0))
        d.text(((x - L.X0) * Z + 4, (y - L.Y0) * Z + 34 + 12), rm["code"], fill=(150, 0, 0))
    ims.append(im)
W = sum(i.width for i in ims) + 30; H = max(i.height for i in ims)
o = Image.new("RGB", (W, H), (0, 0, 0)); x = 0
for i in ims: o.paste(i, (x, 0)); x += i.width + 10
o.save(os.path.join(HERE, "plan.png")); print(o.size)
