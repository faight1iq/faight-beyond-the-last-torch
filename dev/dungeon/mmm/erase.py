"""5LK5-1: put the bare base map back over drawn objects that must go (fake stairs, props over door lanes).
usage: python3 erase.py <floor> <work_dir>   reads erase-<floor>.json: [[x0, y0, x1, y1, "why"], ...] in map px; rewrites final.png."""
import sys, os, json
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
floor, work = sys.argv[1], sys.argv[2]
E = json.load(open(os.path.join(HERE, f"erase-{floor}.json"))) if os.path.exists(os.path.join(HERE, f"erase-{floor}.json")) else []
fin = np.array(Image.open(os.path.join(work, "final.png")).convert("RGB")); base = np.array(Image.open(os.path.join(work, "base_map.png")).convert("RGB"))
for x0, y0, x1, y1, why in E:
    fin[y0:y1, x0:x1] = base[y0:y1, x0:x1]
Image.fromarray(fin).save(os.path.join(work, "final.png"))
Image.fromarray(fin).resize((fin.shape[1] // 8, fin.shape[0] // 8), Image.LANCZOS).save(os.path.join(work, "final_small.png"))
print(len(E), "erased")
