"""Measure every object on the composited map against the grid and draw a labeled sheet per room.
usage: python3 propsize.py <work_dir> <outdir>
Prints, per room, each object (connected piece of the object layer) with its size in grid squares.
Standard: person 1, chair 1, body lying 1 x 2-2.5, bed 2 x 3.
70 px = one 2.5-ft grid square. Sizes are in squares. Draws grid lines and boxes with sizes."""
import sys, os, json, glob
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
work, outd = sys.argv[1], sys.argv[2]; os.makedirs(outd, exist_ok=True)
FT = 70.0  # one 2.5-ft grid square
final = cv2.imread(os.path.join(work, 'final.png'))
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default()
rep = {}
for p in sorted(glob.glob(os.path.join(work, 'layer-*.npz'))):
    key = p[-6:-4]; d = np.load(p); obj = (d['obj'].astype(np.float32) > 0.3) & d['rm']
    meta = json.load(open(os.path.join(work, 'crops', f'crop-{key}.json')))
    x0, y0, N = meta['x0'], meta['y0'], meta['N']
    crop = final[y0:y0+N, x0:x0+N].copy()
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(obj.astype(np.uint8), np.ones((5,5),np.uint8)), 8)
    objs = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 900: continue  # ignore crumbs
        objs.append((x, y, w, h, round(w/FT, 1), round(h/FT, 1)))
    objs.sort(key=lambda o: -o[2]*o[3])
    rep[key] = [(o[4], o[5]) for o in objs]
    im = Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)); dr = ImageDraw.Draw(im)
    for g in range(0, N, 70):
        dr.line([(g,0),(g,N)], fill=(255,255,255,90), width=1); dr.line([(0,g),(N,g)], fill=(255,255,255,90), width=1)
    for j, (x, y, w, h, fw, fh) in enumerate(objs[:20]):
        dr.rectangle([x, y, x+w, y+h], outline=(0,255,255), width=3)
        dr.text((x+4, y+2), f'{j+1}:{fw:g}x{fh:g}', fill=(255,255,0), font=font, stroke_width=3, stroke_fill=(0,0,0))
    dr.text((10, 10), f'Room {key}  (grid = 2.5 ft square)', fill=(255,80,80), font=font, stroke_width=3, stroke_fill=(0,0,0))
    im.resize((840, 840)).save(os.path.join(outd, f'ps-{key}.jpg'), quality=82)
keys = sorted(rep)
for s in range(0, len(keys), 4):
    sheet = Image.new('RGB', (1680, 1680))
    for i, k in enumerate(keys[s:s+4]):
        sheet.paste(Image.open(os.path.join(outd, f'ps-{k}.jpg')), ((i%2)*840, (i//2)*840))
    sheet.save(os.path.join(outd, f'sheet-{s//4+1}.jpg'), quality=80)
json.dump(rep, open(os.path.join(outd, 'sizes.json'), 'w'))
for k in keys: print(k, rep[k][:8])
