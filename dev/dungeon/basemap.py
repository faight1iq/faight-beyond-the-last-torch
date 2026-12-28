"""Base map: floor and wall tops drawn in code from the Watabou layout (step 8.2).

usage: python3 basemap.py <watabou.json> <floor.png> <wall.png> <out_dir> [theme]
themes: frost (Icefall), sand (desert / sandstone), storm, jungle, corn (corn maze: walls and field are corn), castle (5LET-1: grey castle stone), theatre (5LGX-1: lacquered wood, gilt edge). Writes base_map.png and base_small.png.
"""
import sys, os
import numpy as np, cv2
from PIL import Image
from layout import Layout, S
Image.MAX_IMAGE_PIXELS = None

THEMES = {
    "frost": dict(wall_tint=(0.62, 0.66, 0.74), bevel=(200, 208, 218), dust=(225, 235, 245), dust_amt=0.12, rock=(16, 17, 20)),
    "jungle": dict(wall_tint=(0.66, 0.74, 0.60), bevel=(160, 170, 130), dust=(96, 120, 70), dust_amt=0.18, rock=(12, 15, 11)),
    "storm": dict(wall_tint=(0.70, 0.74, 0.76), bevel=(176, 184, 190), dust=(150, 160, 150), dust_amt=0.14, rock=(14, 15, 17)),
    # corn (5LES-1): the walls are corn rows and the whole field beyond them is corn, darker with distance from the path
    "corn":  dict(wall_tint=(0.95, 0.90, 0.80), bevel=(150, 130, 90), dust=(176, 150, 96), dust_amt=0.30, rock=(10, 10, 8), field=0.38, edge_line=0.55),
    # keep (5LH3-1): grey castle stone; outdoor yard and bridge surfaces come from layout "surfaces"
    "keep": dict(wall_tint=(0.74, 0.73, 0.72), bevel=(150, 146, 140), dust=(118, 110, 98), dust_amt=0.12, rock=(12, 12, 13)),
    "castle": dict(wall_tint=(0.72, 0.72, 0.74), bevel=(150, 150, 156), dust=(120, 116, 110), dust_amt=0.14, rock=(12, 12, 14)),
    # theatre (5LGX-1): dark lacquered wood panelling with a tarnished gilt edge
    # 5LJS-1: frost colours with the smaller 2.5-ft-grid pillars
    "vault": dict(wall_tint=(0.62, 0.66, 0.74), bevel=(200, 208, 218), dust=(225, 235, 245), dust_amt=0.12, rock=(16, 17, 20), col_r=0.17),
    "theatre": dict(wall_tint=(0.78, 0.62, 0.58), bevel=(168, 132, 78), dust=(110, 96, 84), dust_amt=0.12, rock=(14, 10, 10), col_r=0.17),
    # 5LJW (Christmas, 2026-12-12): toyshop (wood floor, red brick), krampus (dark flagstone, frosted stone), yule (giant flagstones, frosted stone)
    "toyshop": dict(wall_tint=(0.86, 0.80, 0.78), bevel=(150, 112, 84), dust=(205, 196, 186), dust_amt=0.06, rock=(14, 10, 9), col_r=0.17),
    "krampus": dict(wall_tint=(0.70, 0.72, 0.78), bevel=(180, 188, 200), dust=(228, 236, 246), dust_amt=0.14, rock=(10, 10, 12), col_r=0.17),
    "yule": dict(wall_tint=(0.74, 0.76, 0.82), bevel=(196, 204, 214), dust=(230, 238, 248), dust_amt=0.12, rock=(14, 14, 17), col_r=0.17),
    # 5LK5-1 Marrowley Manor: dark wood floors, frost-rimed grey brick walls, a light frost dust
    "manor": dict(wall_tint=(0.74, 0.74, 0.80), bevel=(184, 190, 200), dust=(226, 232, 242), dust_amt=0.07, rock=(10, 10, 13), col_r=0.17),
    # 5LKC-1 Vault of the Last Midnight: dark slate with thin brass inlay, blue-grey stone walls with a brass edge
    "clockwork": dict(wall_tint=(0.74, 0.76, 0.82), bevel=(176, 142, 84), dust=(150, 146, 140), dust_amt=0.08, rock=(9, 10, 15), col_r=0.17),
    "sand":  dict(wall_tint=(0.80, 0.72, 0.62), bevel=(196, 170, 132), dust=(214, 186, 140), dust_amt=0.22, rock=(22, 18, 14)),
}


def build(json_path, floor_tex, wall_tex, out_dir, theme="frost", seed=5):
    th = THEMES[theme]
    L = Layout(json_path)
    rng = np.random.default_rng(seed)
    tex = lambda p, n: np.array(Image.open(p).convert("RGB").resize((n, n), Image.LANCZOS)).astype(np.float32)
    FT = tex(floor_tex, 560)
    WT = tex(wall_tex, 420) * np.array(th["wall_tint"], np.float32)
    W, H, T = L.W, L.H, S // 2
    floor = L.floor_mask()
    water = L.water_mask()
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * T + 1, 2 * T + 1))
    wall = ((cv2.dilate(floor, k) > 0) & (floor == 0)).astype(np.uint8)
    dfl = cv2.distanceTransform(floor, cv2.DIST_L2, 5)
    dwl = cv2.distanceTransform((1 - floor).astype(np.uint8), cv2.DIST_L2, 5)
    dwa = cv2.distanceTransform(water, cv2.DIST_L2, 5) if water.any() else None   # distance inside the pool to its edge
    def cellmask(cells):
        m = np.zeros((H, W), bool)
        for (x, y) in cells:
            a, b = int((x - L.X0) * S), int((y - L.Y0) * S); m[b:b + S, a:a + S] = True
        return m & floor.astype(bool)
    SURF = {k: cellmask(v) for k, v in L.surfaces.items()}
    STEX = {}
    for k in SURF:   # surface textures: YARD_TEX / WALK_TEX env, else the floor texture tinted; bridge = code planks
        pth = os.environ.get(f"{k.upper()}_TEX")
        if pth: STEX[k] = tex(pth, 560)
        elif k == "walk": STEX[k] = FT * np.array([1.08, 1.06, 1.04], np.float32)
        elif k == "bridge":
            import doors as _d
            STEX[k] = cv2.resize(np.transpose(_d.wood(280, 280), (1, 0, 2)), (560, 560))
        else: STEX[k] = FT
    UNDER = None
    if L.d.get("under") and os.environ.get("UNDER_IMG"):   # upper floor: the floor below shows, darkened, beyond the walls
        UNDER = np.array(Image.open(os.environ["UNDER_IMG"]).convert("RGB").resize((W, H), Image.LANCZOS)).astype(np.float32) * 0.42
    outer = ((cv2.dilate(wall, np.ones((5, 5), np.uint8)) > 0) & (wall == 0) & (floor == 0))
    out = np.zeros((H, W, 3), np.uint8)
    STRIP = 1024
    for y0 in range(0, H, STRIP):
        y1 = min(H, y0 + STRIP); h = y1 - y0
        yy = np.arange(y0, y1)[:, None]; xx = np.arange(W)[None, :]
        fl = FT[yy % 560, xx % 560]; wt = WT[yy % 420, xx % 420]
        img = np.empty((h, W, 3), np.float32); img[:] = np.array(th["rock"], np.float32)
        img += rng.normal(0, 3, (h, W, 1)).astype(np.float32)
        if UNDER is not None: img[:] = UNDER[y0:y1]
        for k, m in SURF.items():
            mm = m[y0:y1]
            if mm.any(): fl = np.where(mm[..., None], STEX[k][yy % 560, xx % 560], fl)
        f = floor[y0:y1].astype(bool); w = wall[y0:y1].astype(bool)
        df = dfl[y0:y1]; dw = dwl[y0:y1]
        if th.get("field"):      # corn: no stone bevel; band fades into the dark field, no outer line
            nf = ~f
            img[nf] = wt[nf] * (1.0 - (1 - th["field"]) * np.clip((dw[nf] - 10) / (1.4 * T), 0, 1))[:, None]
        else:
            img[w] = wt[w] * (1.0 - 0.25 * np.clip((dw[w] - 8) / (T - 8), 0, 1))[:, None]
            bev = w & (dw < 6); img[bev] = img[bev] * 0.6 + np.array(th["bevel"]) * 0.4
            edge = w & (dw >= 6) & (dw < 9); img[edge] *= 0.55
            img[outer[y0:y1] & (UNDER is None)] *= 0.4
        img[f] = fl[f]
        sh = 0.70 * np.exp(-df / 34.0); img[f] *= (1 - sh[f])[:, None]
        fn = cv2.GaussianBlur(rng.random((h, W)).astype(np.float32), (0, 0), 3)
        dust = np.clip(np.exp(-df / 9.0) * (fn * 1.6 - 0.3), 0, 1) * th["dust_amt"]
        fr = f & (df > 2); img[fr] = img[fr] * (1 - dust[fr][:, None]) + np.array(th["dust"]) * dust[fr][:, None]
        line = f & (df < 3); img[line] *= th.get("edge_line", 0.25)
        if dwa is not None:   # still dark water: deep teal, lighter at the rim, faint ripples
            wa = water[y0:y1].astype(bool)
            if wa.any():
                dd = dwa[y0:y1]
                depth = np.clip(dd / (S * 0.8), 0, 1)
                rip = (cv2.GaussianBlur(rng.normal(0, 1, (h, W)).astype(np.float32), (0, 0), 5) * 14
                       + cv2.GaussianBlur(rng.normal(0, 1, (h, W)).astype(np.float32), (0, 0), 18) * 22)
                glint = np.clip(rip - 18, 0, 30) * 1.5
                col = np.stack([10 + 34 * (1 - depth) + rip * 0.5 + glint,
                                26 + 44 * (1 - depth) + rip * 0.7 + glint,
                                34 + 48 * (1 - depth) + rip * 0.8 + glint], -1)
                shore = np.clip(1 - dd / 22, 0, 1)[..., None]          # dark wet band at the edge
                col = col * (1 - 0.45 * shore)
                rim = wa & (dd < 5)
                img[wa] = col[wa]
                img[rim] = img[rim] * 0.6 + np.array(th["bevel"]) * 0.25
        out[y0:y1] = np.clip(img, 0, 255).astype(np.uint8)
    # columns: round stone pillars with a contact shadow
    for (x, y) in L.columns:
        cx, cy = [int(v) for v in L.px(x + 0.5, y + 0.5)]
        r = int(S * th.get("col_r", 0.28))   # column radius in Watabou squares (0.17 = about 3.4 ft across; Foundry column walls are 0.32 square)
        pad = r + 40                                     # soft round contact shadow (no square blur patch)
        y0_, x0_ = cy - pad, cx - pad
        sh = np.zeros((2 * pad, 2 * pad), np.float32)
        cv2.circle(sh, (pad + 8, pad + 10), r + 6, 0.75, -1, cv2.LINE_AA)
        sh = cv2.GaussianBlur(sh, (0, 0), 7)[..., None]
        reg = out[y0_:y0_ + 2 * pad, x0_:x0_ + 2 * pad].astype(np.float32)
        out[y0_:y0_ + 2 * pad, x0_:x0_ + 2 * pad] = (reg * (1 - sh)).astype(np.uint8)
        cv2.circle(out, (cx, cy), r, tuple(int(c) for c in th["bevel"]), -1, cv2.LINE_AA)
        cv2.circle(out, (cx, cy), int(r * 0.78), tuple(int(c * 0.82) for c in th["bevel"]), -1, cv2.LINE_AA)
        cv2.circle(out, (cx, cy), r, (40, 34, 28), 3, cv2.LINE_AA)
    # stairs (5LH3-1): drawn in code; crops.py keeps them out of the magenta
    import doors as _d
    for st in L.stairs:
        a, b = int((st["x"] - L.X0) * S), int((st["y"] - L.Y0) * S); w_, h_ = st["w"] * S, st["h"] * S
        n = 6
        horiz = st["dir"] in ("e", "w")
        arr = _d.stone_bands(w_ if horiz else h_, h_ if horiz else w_, n, dark_end=st["down"])
        if horiz: arr = np.transpose(arr, (1, 0, 2))
        if st["dir"] in ("s", "e"): arr = arr[::-1, ::-1]
        arr = cv2.resize(arr, (w_, h_))
        out[b:b + h_, a:a + w_] = np.clip(arr, 0, 255).astype(np.uint8)
        cv2.rectangle(out, (a, b), (a + w_ - 1, b + h_ - 1), (40, 36, 32), 6)
    os.makedirs(out_dir, exist_ok=True)
    Image.fromarray(out).save(os.path.join(out_dir, "base_map.png"))
    Image.fromarray(out).resize((W // 10, H // 10), Image.LANCZOS).save(os.path.join(out_dir, "base_small.png"))
    return W, H


if __name__ == "__main__":
    print(build(*sys.argv[1:5], *(sys.argv[5:6] or ["frost"])))
