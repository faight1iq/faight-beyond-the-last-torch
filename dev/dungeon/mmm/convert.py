"""Marrowley Manor (5LK5-1): Watabou Dwellings export -> one One-Page-Dungeon-style layout per floor.

usage: python3 convert.py    (reads dwellings.json, writes basement.json, ground.json, upper.json, attic.json, links.json)
Dwellings seed 1226202601, tags large,basement,hallways.

Dwellings rooms share thin walls; our scripts need rock between rooms. Each Dwellings cell (i = row, j = column)
becomes a 2 x 2 block of 10-ft squares on a pitch of 3, so one square of lattice lies between cells:
  cell (i, j) -> squares x = DX + 3j .. +1, y = DY + 3i .. +1
  the lattice square between two cells of the same room is floor; between two rooms it is rock, except one door square.
Untyped Dwellings doors are open doorways (Watabou type 2, archway); REGULAR doors are doors (type 1).
A room made of several rectangles keeps its code on the largest one, with "bbox" = the room's bounding box (used by
layout.rooms() for crops, notes and composite); the other rectangles are noroom.
"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "dwellings.json")))
P, DX, DY = 3, 2, 5                       # pitch, margin left, margin top (room for the porch)
FLOORS = {-1: "basement", 0: "ground", 1: "upper", 2: "attic"}
# Dwellings room index per floor -> (code, name) or None (passage or closet, floor but not a room of its own)
NAMES = {
    0: [("G4", "Scullery"), ("G2", "Banquet Hall"), None, None, ("G3", "Counting House"), ("G1", "Entrance Hall")],
    1: [("U4", "Bedchamber"), ("U2", "Parlor"), ("U3", "Portrait Gallery"), None, ("U1", "Library"), None, None],
    2: [("A2", "Sickroom"), ("A1", "Servants' Garret"), None, ("A3", "Long Attic")],
    -1: [("B1", "Wine Cellar"), None, ("B2", "Vault of the Great Clock")],
}
ORDER = {0: ["G1", "G2", "G3", "G4"], 1: ["U1", "U2", "U3", "U4"], 2: ["A1", "A2", "A3"], -1: ["B1", "B2"]}
LOCKED = {(-1, (4, 2), "s")}              # the vault door: locked (Watabou 5)
VEC = {"n": (-1, 0), "s": (1, 0), "w": (0, -1), "e": (0, 1)}

allc = [(c["i"], c["j"]) for f in D["floors"] for r in f["rooms"] for c in r["cells"]]
NI, NJ = max(i for i, j in allc) + 1, max(j for i, j in allc) + 1
BOUNDS = [-1, -1, DX + P * NJ + 1, DY + P * NI + 1]


def sq(i, j): return DX + P * j, DY + P * i


def rects_of(cells):
    cells = set(cells); out = []
    while cells:
        best = None
        for (x, y) in sorted(cells):
            w = 1
            while (x + w, y) in cells: w += 1
            h = 1
            while all((x + k, y + h) in cells for k in range(w)): h += 1
            if best is None or w * h > best[2] * best[3]: best = (x, y, w, h)
        x, y, w, h = best; out.append(best)
        cells -= {(x + a, y + b) for a in range(w) for b in range(h)}
    return out


links, out = [], {}
for f in D["floors"]:
    lv = f["level"]; fname = FLOORS[lv]
    roomof = {(c["i"], c["j"]): k for k, r in enumerate(f["rooms"]) for c in r["cells"]}
    sqs = {k: set() for k in range(len(f["rooms"]))}
    for (i, j), k in roomof.items():
        x, y = sq(i, j)
        sqs[k] |= {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}
        if roomof.get((i, j + 1)) == k: sqs[k] |= {(x + 2, y), (x + 2, y + 1)}
        if roomof.get((i + 1, j)) == k: sqs[k] |= {(x, y + 2), (x + 1, y + 2)}
        if roomof.get((i, j + 1)) == k and roomof.get((i + 1, j)) == k and roomof.get((i + 1, j + 1)) == k: sqs[k].add((x + 2, y + 2))
    rects, extra = [], []
    for k, cells in sqs.items():
        nm = NAMES[lv][k]
        rs = rects_of(cells)
        xs = [a for a, b in cells]; ys = [b for a, b in cells]
        bbox = [min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1]
        for n, (x, y, w, h) in enumerate(rs):
            d = dict(x=x, y=y, w=w, h=h)
            if nm and n == 0:
                d.update(code=nm[0], name=nm[1])
                if len(rs) > 1: d["bbox"] = bbox
                rects.append(d)
            else:
                d["noroom"] = True
                if nm: d["part"] = nm[0]
                extra.append(d)
    rects.sort(key=lambda d: ORDER[lv].index(d["code"]))
    floor = {(r["x"] + a, r["y"] + b) for r in rects + extra for a in range(r["w"]) for b in range(r["h"])}
    drs, dds = [], []
    for dr in f["doors"]:
        c = dr["edge"]["cell"]; i, j = c["i"], c["j"]; di, dj = VEC[dr["edge"]["dir"]]
        x, y = sq(i, j)
        # dir = direction of travel through the door (Watabou convention): east-west through a vertical wall line
        if dj: X, Y, dirv = (x + 2 if dj > 0 else x - 1), y, dict(x=1, y=0)
        else:  X, Y, dirv = x, (y + 2 if di > 0 else y - 1), dict(x=0, y=1)
        # the door square: of the two squares along the shared edge, the one nearer the middle of the smaller room
        alt = (X, Y + 1) if dj else (X + 1, Y)
        t = 5 if (lv, (i, j), dr["edge"]["dir"]) in LOCKED else (1 if dr.get("type") == "REGULAR" else 2)
        drs.append(dict(x=X, y=Y, w=1, h=1)); dds.append(dict(x=X, y=Y, dir=dirv, type=t))
    if lv == 0:                            # front door and porch
        e = D["exit"]["cell"]; x, y = sq(e["i"], e["j"])
        drs.append(dict(x=x, y=y - 1, w=1, h=1)); dds.append(dict(x=x, y=y - 1, dir=dict(x=0, y=1), type=3))
        extra.append(dict(x=x - 1, y=y - 3, w=3, h=2, noroom=True, porch=True))
    stairs = []
    for s in f["stairs"]:
        x, y = sq(s["cell"]["i"], s["cell"]["j"])
        sid = f"{fname[0]}{s['cell']['i']}{s['cell']['j']}{'u' if s['up'] else 'd'}"
        stairs.append(dict(x=x, y=y, w=2, h=2, dir=s["dir"], down=not s["up"], id=sid, cell=[s["cell"]["i"], s["cell"]["j"]]))
    # the porch first, then rooms in order: layout.rooms() starts its walk at the exterior door
    out[fname] = dict(title=f"The Haunting of Marrowley Manor — {fname.title()}", story="", rects=rects + extra + drs, doors=dds,
                      notes=[], columns=[], water=[], fixed_order=True, bounds=BOUNDS, surfaces={}, stairs=stairs, secret=[])

# stairs pair up by cell between adjacent floors
order = [-1, 0, 1, 2]
for a, b in zip(order, order[1:]):
    fa, fb = FLOORS[a], FLOORS[b]
    for sa in out[fa]["stairs"]:
        if sa["down"]: continue
        for sb in out[fb]["stairs"]:
            if sb["down"] and sb["cell"] == sa["cell"]:
                links.append([[fa, sa["id"]], [fb, sb["id"]]])
for name, d in out.items():
    d["links"] = links
    json.dump(d, open(os.path.join(HERE, f"{name}.json"), "w"))
    rooms = [x for x in d["rects"] if x.get("code")]
    print(name, len(d["rects"]), "rects;", " ".join(f'{x["code"]} {x["name"]} {x.get("bbox", [x["x"], x["y"], x["w"], x["h"]])}' for x in rooms), "| stairs", [s["id"] for s in d["stairs"]])
print("links", links, "bounds", BOUNDS)
