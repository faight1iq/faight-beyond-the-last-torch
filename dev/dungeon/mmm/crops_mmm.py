"""5LK5-1 crops per furnishing window: only the window's floor is magenta; the rest of the room shows its wood or stone floor.
usage: python3 crops_mmm.py <floor> <work_dir>"""
import sys, os, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
from layout import Layout, S
from crops import sizes, STRICT
from windows import W
Image.MAX_IMAGE_PIXELS = None
TPL = ("Create an image, square, exactly the same framing as this image. This is a top-down crop of a battle map of a haunted manor house, camera pointing straight down. "
       "{walls}{kept}"
       "The magenta area is the floor to furnish: a {w} by {h} squares of 10 feet area ({w10} by {h10} feet; one 10-foot square is about {px} pixels). "
       "The plain {fl} floor around it belongs to other parts of the house: leave it exactly as it is, with nothing on it. "
       "{sizes}"
       "{doors}"
       "Contents: {art}. {style} "
       "IMPORTANT: every bit of magenta floor not covered by an object stays flat, pure, untextured magenta (#FF00FF). Do not paint floor boards, stones or debris onto the magenta. "
       "Every object stays entirely inside the magenta area; nothing crosses its edge. "
       "{strict}"
       "Muted, desaturated colors; even neutral light from directly above; no colored light pools. Clean CG look, not hand-painted. No text, no grid.")
SIDE = {(0, -1): "north", (0, 1): "south", (-1, 0): "west", (1, 0): "east"}


def run(floor, work):
    L = Layout(os.path.join(HERE, f"{floor}.json")); plan = json.load(open(os.path.join(HERE, f"plan-{floor}.json")))
    out = os.path.join(work, "crops"); os.makedirs(out, exist_ok=True)
    for f in os.listdir(out): os.remove(os.path.join(out, f))
    base = np.array(Image.open(os.path.join(work, "base_map.png")).convert("RGB"))
    cells = L.cells(); floorc = set(cells)
    owner = {}
    for i, r in enumerate(L.rects):
        c = r.get("code") or r.get("part")
        for x in range(r["x"], r["x"] + r["w"]):
            for y in range(r["y"], r["y"] + r["h"]): owner[(x, y)] = c
    stair = {(st["x"] + a, st["y"] + b) for st in L.stairs for a in range(st["w"]) for b in range(st["h"])}
    prompts = {}
    for key, (rect, art) in W[floor].items():
        x, y, w, h = rect
        win = {(a, b) for a in range(x, x + w) for b in range(y, y + h)} & floorc
        im = base.copy()
        for (a, b) in win - stair:
            pa, pb = int((a - L.X0) * S), int((b - L.Y0) * S); im[pb:pb + S, pa:pa + S] = (255, 0, 255)
        N = max(w, h) + 1
        x0 = int(round((x + w / 2 - N / 2 - L.X0) * S)); y0 = int(round((y + h / 2 - N / 2 - L.Y0) * S)); NP = N * S
        c = np.zeros((NP, NP, 3), np.uint8); c[:] = (10, 10, 13)
        sx0, sy0 = max(0, x0), max(0, y0); sx1, sy1 = min(L.W, x0 + NP), min(L.H, y0 + NP)
        c[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = im[sy0:sy1, sx0:sx1]
        Image.fromarray(c).save(os.path.join(out, f"room-{key}.png"))
        Image.fromarray(c).resize((1254, 1254), Image.LANCZOS).save(os.path.join(out, f"up-{key}.png"))
        json.dump({"x0": x0, "y0": y0, "N": NP, "rect": rect, "rotunda": False}, open(os.path.join(out, f"crop-{key}.json"), "w"))
        me = owner.get((x, y))
        doors, cont, contc = [], [], []
        for (a, b) in sorted(win):
            for (dx, dy), side in SIDE.items():
                q = (a + dx, b + dy)
                if q in win or q not in floorc: continue
                along = (a - x) if dy else (b - y); n = w if dy else h
                pos = "left end" if along == 0 and n > 2 else ("right end" if along == n - 1 and n > 2 else "middle")
                if dx: pos = {"left end": "top end", "right end": "bottom end"}.get(pos, pos)
                (cont if owner.get(q) == me else doors).append(f"{side} edge, {pos}")
                if owner.get(q) == me: contc.append(list(q))
        json.dump({"x0": x0, "y0": y0, "N": NP, "rect": rect, "rotunda": False, "cont": contc}, open(os.path.join(out, f"crop-{key}.json"), "w"))
        txt = ""
        if doors: txt += "Doorways: " + "; ".join(dict.fromkeys(doors)) + ". Keep a clear lane from every doorway. "
        if cont:
            sides = list(dict.fromkeys(s.split(' edge')[0] for s in cont))
            txt += "The room continues past the " + " and ".join(sides) + (" edges" if len(sides) > 1 else " edge") + ": keep the floor along " + ("those edges" if len(sides) > 1 else "that edge") + " clear. "
        kept = "The staircase is already drawn; keep it exactly as it is and keep the floor in front of it clear. " if win & stair else ""
        p5 = round(1254 / N / 2)
        small = min(w, h) <= 2
        prompts[key] = TPL.format(walls=plan["wall_text"], kept=kept, w=w, h=h, w10=w * 10, h10=h * 10, px=round(1254 / N),
                                  fl="stone" if floor == "basement" else "wood", sizes=sizes(p5), doors=txt, art=art, style=plan["prompt_style"],
                                  strict=STRICT if small else "")
    json.dump(prompts, open(os.path.join(work, "prompts.json"), "w"), indent=1)
    return len(prompts)


if __name__ == "__main__":
    print(run(sys.argv[1], sys.argv[2]))
