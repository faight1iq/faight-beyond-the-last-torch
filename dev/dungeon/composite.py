"""Composite ChatGPT room returns onto the base map (steps 8.5-8.7).

usage: python3 composite.py <watabou.json> <work_dir> <returns_dir> [chosen.json]
  returns_dir holds r-NN.png (one per room). chosen.json may map "NN" -> [file, fitmask|null]
  to override the file or force a translation-only fit on part of the crop (x0,y0,x1,y1 as fractions).
Writes final.png (with doors drawn) and final_small.png into work_dir, plus dbg-NN.png per room.
"""
import sys, os, json, glob
import numpy as np, cv2
from PIL import Image
from layout import Layout, S
import doors as doorart
Image.MAX_IMAGE_PIXELS = None


def magmask(a):
    a = a.astype(int)
    return (a[..., 0] > 150) & (a[..., 2] > 150) & (a[..., 1] < 120)


def shrink_objects(col, obj_a, sh_a, rect, f, min_area=150, tol=70):
    """Cut each furnished object (with its shadow) out of the room and shrink it by f in place (5LET-1, John's method).
    Objects within `tol` px of a room edge stay against that edge; others shrink about their own centre."""
    m = (np.maximum(obj_a, sh_a) > 0.08).astype(np.uint8)
    m = cv2.dilate(m, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    col2 = np.zeros_like(col); o2 = np.zeros_like(obj_a); s2 = np.zeros_like(sh_a)
    rx0, ry0, rx1, ry1 = rect
    H, W = obj_a.shape
    for i in range(1, n):
        x, y, w, h, a = stats[i]
        if a < min_area: continue
        sel = (lab[y:y + h, x:x + w] == i).astype(np.float32)
        ff = 1.0 if (w >= 0.8 * (rx1 - rx0) and h >= 0.8 * (ry1 - ry0)) else f   # pieces spanning the whole room (cell walls) are architecture: keep full size
        nw, nh = max(1, int(round(w * ff))), max(1, int(round(h * ff)))
        rs = lambda arr: cv2.resize(arr, (nw, nh), interpolation=cv2.INTER_AREA)
        pc = rs(col[y:y + h, x:x + w]); po = rs(obj_a[y:y + h, x:x + w] * sel); ps = rs(sh_a[y:y + h, x:x + w] * sel)
        nx = x if x - rx0 < tol else (x + w - nw if rx1 - (x + w) < tol else int(round(x + w / 2 - nw / 2)))
        ny = y if y - ry0 < tol else (y + h - nh if ry1 - (y + h) < tol else int(round(y + h / 2 - nh / 2)))
        nx, ny = min(max(nx, 0), W - nw), min(max(ny, 0), H - nh)
        reg = (slice(ny, ny + nh), slice(nx, nx + nw))
        take = po > o2[reg]
        col2[reg][take] = pc[take]
        o2[reg] = np.maximum(o2[reg], po); s2[reg] = np.maximum(s2[reg], ps)
    return col2, o2, s2


def clean_seams(meta, x0, y0, obj_a, sh_a, rm):
    """5LK5-1 after-action: ChatGPT draws a wall along the edge of a furnishing window where the room continues
    (meta["cont"]) and sometimes thin partition lines across the floor. Code draws every real wall, so remove
    (a) thin straight pieces touching a continuation seam and (b) long thin straight lines anywhere in the room.
    Returns obj_a, sh_a and the list of removed boxes (crop px)."""
    rx, ry, rw, rh = meta["rect"]
    ax, ay = (rx + 1) * S - x0, (ry + 1) * S - y0          # room rect in crop px (map px = (cell + 1) * S)
    seams = np.zeros(obj_a.shape, np.uint8)
    band = int(S * 0.45)
    for cx, cy in meta.get("cont", []):
        if cx < rx:  c = ax;            seams[max(0, ay + (cy - ry) * S):ay + (cy - ry + 1) * S, max(0, c - 8):c + band] = 1
        elif cx >= rx + rw: c = ax + rw * S; seams[max(0, ay + (cy - ry) * S):ay + (cy - ry + 1) * S, max(0, c - band):c + 8] = 1
        elif cy < ry: r = ay;           seams[max(0, r - 8):r + band, max(0, ax + (cx - rx) * S):ax + (cx - rx + 1) * S] = 1
        else:        r = ay + rh * S;   seams[max(0, r - band):r + 8, max(0, ax + (cx - rx) * S):ax + (cx - rx + 1) * S] = 1
    m = ((np.maximum(obj_a, sh_a) > 0.3) & rm).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    kill = np.zeros(n, bool); boxes = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        L_, T_ = max(w, h), min(w, h)
        fill = a / max(1, w * h)
        near_wall = (min(x - ax, ax + rw * S - (x + w)) if h >= w else min(y - ay, ay + rh * S - (y + h))) < 0.35 * S   # shelves and racks stand along real walls
        thin_line = L_ >= 1.5 * S and T_ <= 0.3 * S and fill > 0.45 and not near_wall
        on_seam = seams[y:y + h, x:x + w][lab[y:y + h, x:x + w] == i].any()
        if (on_seam and L_ >= 0.9 * S and T_ <= 0.4 * S) or thin_line:
            kill[i] = True; boxes.append([int(x + x0), int(y + y0), int(w), int(h)])
    km = kill[lab].astype(np.uint8)
    # (c) a thin straight line running along a seam, even where it touches furniture (pixels, not whole pieces)
    om = ((obj_a > 0.3) & rm).astype(np.uint8)
    for vert in (True, False):
        Lk = np.ones((int(0.9 * S), 1) if vert else (1, int(0.9 * S)), np.uint8)
        Wk = np.ones((1, int(0.22 * S)) if vert else (int(0.22 * S), 1), np.uint8)
        line = cv2.morphologyEx(om, cv2.MORPH_OPEN, Lk) & (1 - cv2.morphologyEx(om, cv2.MORPH_OPEN, Wk)) & seams
        if line.sum() > 0.5 * S:
            ys, xs = np.nonzero(line); boxes.append([int(xs.min() + x0), int(ys.min() + y0), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)])
            km |= line
    if km.any():
        km = cv2.dilate(km, np.ones((9, 9), np.uint8)).astype(bool)
        obj_a = np.where(km, 0, obj_a); sh_a = np.where(km, 0, sh_a)
    return obj_a, sh_a, boxes


def clear_lanes(L, meta, x0, y0, col, obj_a, sh_a, thr=0.15):
    """Remove whole objects (with shadows) that stand in a doorway lane: the 5-ft band just inside each doorway, the doorway's width.
    After-action 5LEV-1: no object may sit in a door lane. Returns the arrays and the number of objects removed."""
    rx, ry, rw, rh = meta["rect"]; cells = set(L.cells().keys()) if isinstance(L.cells(), dict) else set(L.cells())
    px = lambda cx, cy: (int((cx - L.X0) * S - x0), int((cy - L.Y0) * S - y0))
    lanes = []
    cont = {tuple(c) for c in meta.get("cont", [])}     # 5LK5-1: the same room continues there (furnishing windows), not a doorway
    cells = cells - cont
    for i in range(rw):
        if (rx + i, ry - 1) in cells: c, r = px(rx + i, ry); lanes.append((c, r, c + S, r + S // 2))
        if (rx + i, ry + rh) in cells: c, r = px(rx + i, ry + rh); lanes.append((c, r - S // 2, c + S, r))
    for j in range(rh):
        if (rx - 1, ry + j) in cells: c, r = px(rx, ry + j); lanes.append((c, r, c + S // 2, r + S))
        if (rx + rw, ry + j) in cells: c, r = px(rx + rw, ry + j); lanes.append((c - S // 2, r, c, r + S))
    m = (obj_a > 0.5).astype(np.uint8)          # objects only: shadows link everything into one piece
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, _, _ = cv2.connectedComponentsWithStats(m, 4)
    kill = set()
    for (a, b, c, d) in lanes:
        a, b = max(0, a), max(0, b)
        sub = lab[b:d, a:c]; ob = sub > 0
        if not sub.size: continue
        for k in np.unique(sub[ob]):
            if k and (sub[ob] == k).sum() > thr * sub.size: kill.add(int(k))
    if kill:
        km = cv2.dilate(np.isin(lab, list(kill)).astype(np.uint8), np.ones((31, 31), np.uint8)).astype(bool)
        km &= ~(cv2.dilate(((m > 0) & ~np.isin(lab, list(kill))).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool))   # keep neighbours intact
        obj_a = np.where(km, 0, obj_a); sh_a = np.where(km, 0, sh_a)
    return col, obj_a, sh_a, len(kill)


def place(L, key, meta, crop, ret, base, fitmask=None, dbg=None):
    x0, y0, N = meta["x0"], meta["y0"], meta["N"]
    ret = np.array(Image.fromarray(ret).resize((N, N), Image.LANCZOS))

    def struct(a):
        g = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
        g[magmask(a)] = 1.0
        return cv2.GaussianBlur(g, (0, 0), 2)

    warp = np.eye(2, 3, dtype=np.float32)
    try:
        M = None
        if fitmask:
            M = np.zeros((N, N), np.uint8); a, b, c, d = [int(v * N) for v in fitmask]; M[b:d, a:c] = 1
        cc, warp = cv2.findTransformECC(struct(crop), struct(ret), warp,
                                        cv2.MOTION_TRANSLATION if fitmask else cv2.MOTION_AFFINE,
                                        (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), M, 5)
    except cv2.error:
        cc = None
    bad = (not fitmask) and (cc is None or abs(warp[0, 0] - 1) > 0.03 or abs(warp[1, 1] - 1) > 0.03 or abs(warp[0, 1]) > 0.01 or abs(warp[1, 0]) > 0.01)
    how = "walls"
    if bad:   # fall back to fitting the magenta floor shapes
        f = lambda a: cv2.GaussianBlur(magmask(a).astype(np.float32), (0, 0), 4)
        warp = np.eye(2, 3, dtype=np.float32)
        try:
            cc, warp = cv2.findTransformECC(f(crop), f(ret), warp, cv2.MOTION_AFFINE,
                                            (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 500, 1e-7), None, 5)
            how = "magenta"
        except cv2.error:
            warp = np.eye(2, 3, dtype=np.float32); how = "identity"
    if os.environ.get("FIT_BBOX") and not fitmask:   # 5LK5-1: map the return's magenta box onto the crop's (ChatGPT thickens walls a little)
        def box(m):
            cs = np.where(m.mean(0) > 0.05)[0]; rs = np.where(m.mean(1) > 0.05)[0]
            return cs.min(), cs.max() + 1, rs.min(), rs.max() + 1
        cx0, cx1, cy0, cy1 = box(magmask(crop)); qx0, qx1, qy0, qy1 = box(magmask(ret))
        ax_ = (qx1 - qx0) / (cx1 - cx0); ay_ = (qy1 - qy0) / (cy1 - cy0)
        bx_, by_ = qx0 - ax_ * cx0, qy0 - ay_ * cy0
        lo = lambda n: 0.82 if n >= 3 else 0.92            # narrow strips: furniture along both walls hides the box; keep that axis
        if not lo(meta["rect"][2]) <= ax_ <= 1.15: ax_, bx_ = 1.0, 0.0
        if not lo(meta["rect"][3]) <= ay_ <= 1.15: ay_, by_ = 1.0, 0.0
        warp = np.array([[ax_, 0, bx_], [0, ay_, by_]], np.float32); how = "bbox"; cc = None
    elif os.environ.get("FIT_PICK") and not fitmask:   # 5LH3-1: score every candidate fit on the wall band around the room, keep the best
        rx_, ry_, rw_, rh_ = meta["rect"]; bx, by = L.px(rx_, ry_); bx -= x0; by -= y0
        band = np.zeros((N, N), bool); m_ = S // 2
        band[max(0, by - m_):by + rh_ * S + m_, max(0, bx - m_):bx + rw_ * S + m_] = True
        band[by + m_ // 2:by + rh_ * S - m_ // 2, bx + m_ // 2:bx + rw_ * S - m_ // 2] = False
        cm = magmask(crop)
        def score(w):   # magenta IoU over the whole crop: furniture lowers every candidate alike, misplaced walls do not
            rm_ = magmask(cv2.warpAffine(ret, w, (N, N), flags=cv2.INTER_NEAREST + cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_CONSTANT))
            return float((cm & rm_).sum() / max(1, (cm | rm_).sum()))
        cands = {how: warp.copy(), "identity": np.eye(2, 3, dtype=np.float32)}
        try:
            _, wt = cv2.findTransformECC(struct(crop), struct(ret), np.eye(2, 3, dtype=np.float32), cv2.MOTION_TRANSLATION,
                                         (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
            cands["translation"] = wt
        except cv2.error: pass
        try:
            fm = lambda a: cv2.GaussianBlur(magmask(a).astype(np.float32), (0, 0), 4)
            _, wm = cv2.findTransformECC(fm(crop), fm(ret), np.eye(2, 3, dtype=np.float32), cv2.MOTION_TRANSLATION,
                                         (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
            cands["magenta-translation"] = wm
        except cv2.error: pass
        ok = lambda w: abs(w[0, 0] - 1) < 0.05 and abs(w[1, 1] - 1) < 0.05 and abs(w[0, 1]) < 0.02 and abs(w[1, 0]) < 0.02 and abs(w[0, 2]) < N * 0.06 and abs(w[1, 2]) < N * 0.06
        cands = {k: v for k, v in cands.items() if ok(v)}   # ChatGPT keeps the framing far more often than a large rescale suggests
        sc = {k: score(v) for k, v in cands.items()}
        how = max(sc, key=sc.get); warp = cands[how]; cc = sc[how]
    al = cv2.warpAffine(ret, warp, (N, N), flags=cv2.INTER_LINEAR + cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)

    # room region in crop coords (circle for rotundas); keep base where it isn't magenta in the crop (water, columns)
    rx, ry, rw, rh = meta["rect"]
    ax, ay = L.px(rx, ry); ax -= x0; ay -= y0
    rm = np.zeros((N, N), np.uint8)
    if meta.get("rotunda"):
        cv2.ellipse(rm, (int(ax + rw * S / 2), int(ay + rh * S / 2)), (int(rw * S / 2), int(rh * S / 2)), 0, 0, 360, 1, -1)
    else:
        rm[max(0, ay):ay + rh * S, max(0, ax):ax + rw * S] = 1
    rm = rm.astype(bool) & magmask(crop)
    # columns are drawn by basemap.py: drop whatever ChatGPT painted around them (redrawn pillars, dark squares)
    colzone = np.zeros(rm.shape, np.uint8)
    for (cx_, cy_) in L.columns:
        px_, py_ = L.px(cx_ + 0.5, cy_ + 0.5)
        cv2.circle(colzone, (int(px_ - x0), int(py_ - y0)), int(S * 0.6), 1, -1)
    rm0 = rm.copy(); rm = rm & ~colzone.astype(bool)
    rm = cv2.erode(rm.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) | (rm & False)

    R, G, B = al[..., 0], al[..., 1], al[..., 2]
    k = np.clip((np.minimum(R, B) - G) / np.maximum(np.maximum(R, B), 1), 0, 1)
    bg = k > 0.55
    shade = np.clip((R + B) / 2 / 255, 0, 1)
    shadow_a = np.where(bg, np.clip(1 - shade / 0.97, 0, 0.85), 0)
    obj_a = np.clip((0.55 - k) / 0.35, 0, 1)
    col = al.copy()
    col[..., 0] = np.minimum(col[..., 0], col[..., 1] * 1.08 + 12)
    col[..., 2] = np.minimum(col[..., 2], col[..., 1] * 1.18 + 18)
    pur = (col[..., 0] > col[..., 1] + 6) & (col[..., 2] > col[..., 1] + 6)
    gg = col[..., 1]
    col[..., 0] = np.where(pur, np.minimum(col[..., 0], gg + 4), col[..., 0])
    col[..., 2] = np.where(pur, np.minimum(col[..., 2], gg * 1.06 + 8), col[..., 2])
    semi = (k > 0.12) & (obj_a > 0)
    g = np.clip(G / np.maximum(obj_a, 0.2), 0, 255)
    neutral = np.stack([g * 0.97, g, np.minimum(g * 1.06, 255)], -1)
    col[semi] = neutral[semi]
    if colzone.any():   # whole objects touching a column zone go too, so no half-cut pillar copies are left
        om = cv2.morphologyEx(((obj_a > 0.5) & (rm0 | colzone.astype(bool))).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))   # room only: the wall band joins everything
        n_, lab_, _, cent_ = cv2.connectedComponentsWithStats(om, 4)
        hit = np.unique(lab_[cv2.dilate(colzone, np.ones((9, 9), np.uint8)).astype(bool)])
        cols_ = [(L.px(a + 0.5, b + 0.5)[0] - x0, L.px(a + 0.5, b + 0.5)[1] - y0) for a, b in L.columns]
        hit = np.array([h for h in hit if h > 0 and min(np.hypot(cent_[h][0] - cx, cent_[h][1] - cy) for cx, cy in cols_) < S * 0.76], int)
        if len(hit):
            km = cv2.dilate(np.isin(lab_, hit).astype(np.uint8), np.ones((31, 31), np.uint8)).astype(bool)
            obj_a = np.where(km, 0, obj_a); shadow_a = np.where(km, 0, shadow_a)
    seam_boxes = []
    if not os.environ.get("KEEP_SEAMS"):
        obj_a, shadow_a, seam_boxes = clean_seams(meta, x0, y0, obj_a, shadow_a, rm)
    shrink = os.environ.get("SHRINK", "")          # "auto": f = 3 / crop size in squares, 0.45-0.9; or a number
    if key in os.environ.get("SHRINK_SKIP", "").split(","): shrink = ""   # rooms already at true scale (supplement returns)
    if shrink:
        f = float(shrink) if shrink != "auto" else min(0.9, max(0.45, 3.0 / (N / S)))
        rmf = rm.astype(np.float32)
        col, obj_a, shadow_a = shrink_objects(col, obj_a * rmf, shadow_a * rmf, (ax, ay, ax + rw * S, ay + rh * S), f)

    cleared = 0
    if os.environ.get("CLEAR_LANES") and key not in os.environ.get("LANES_SKIP", "").split(","):
        col, obj_a, shadow_a, cleared = clear_lanes(L, meta, x0, y0, col, obj_a * rm, shadow_a * rm)
    if os.environ.get("SAVE_LAYERS") and dbg:   # per-room keyed layer, for building supplement crops
        np.savez_compressed(os.path.join(os.path.dirname(dbg), f"layer-{key}.npz"), col=col.astype(np.uint8),
                            obj=(obj_a * rm).astype(np.float16), sh=(shadow_a * rm).astype(np.float16), rm=rm)
    by0, bx0 = max(0, y0), max(0, x0); by1, bx1 = min(L.H, y0 + N), min(L.W, x0 + N)
    sl = (slice(by0 - y0, by1 - y0), slice(bx0 - x0, bx1 - x0))
    sub = base[by0:by1, bx0:bx1].astype(np.float32)
    m = rm[sl][..., None]
    s = sub * (1 - shadow_a[sl][..., None] * m)
    o = obj_a[sl][..., None] * m
    s = s * (1 - o) + col[sl] * o
    base[by0:by1, bx0:bx1] = np.clip(s, 0, 255).astype(np.uint8)
    objfrac = float((obj_a * rm).sum() / max(1, rm.sum()))
    if dbg:
        Image.fromarray(base[by0:by1, bx0:bx1]).resize(((bx1 - bx0) // 3, (by1 - by0) // 3), Image.LANCZOS).save(dbg)
    return dict(key=key, fit=how, ecc=None if cc is None else round(float(cc), 3), objfrac=round(objfrac, 3), cleared=cleared, seams=seam_boxes,
                scale=[round(float(warp[0, 0]), 3), round(float(warp[1, 1]), 3)], shift=[round(float(warp[0, 2])), round(float(warp[1, 2]))])


def run(json_path, work, returns, chosen_path=None):
    L = Layout(json_path)
    chosen = json.load(open(chosen_path)) if chosen_path and os.path.exists(chosen_path) else {}
    base = np.array(Image.open(os.path.join(work, "base_map.png")).convert("RGB"))
    report = []
    for meta_path in sorted(glob.glob(os.path.join(work, "crops", "crop-*.json"))):
        key = meta_path[-7:-5]
        f, fm = chosen.get(key, [f"r-{key}.png", None])
        rp = os.path.join(returns, f)
        if not os.path.exists(rp):
            report.append(dict(key=key, missing=f)); continue
        meta = json.load(open(meta_path))
        crop = np.array(Image.open(os.path.join(work, "crops", f"room-{key}.png")).convert("RGB"))
        ret = np.array(Image.open(rp).convert("RGB"))
        report.append(place(L, key, meta, crop, ret, base, fm, os.path.join(work, f"dbg-{key}.png")))
    img = doorart.draw_doors(L, base.astype(np.float32))
    out = np.clip(img, 0, 255).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(work, "final.png"))
    Image.fromarray(out).resize((L.W // 8, L.H // 8), Image.LANCZOS).save(os.path.join(work, "final_small.png"))
    return report


if __name__ == "__main__":
    for r in run(*sys.argv[1:5]): print(r)
