#!/usr/bin/env python3
"""Rolls a dungeon's treasure (John, 2026-12-28: stop giving out the same things; roll the magic items at random).

  python3 treasure.py <key> --code 5LKC-2 --rooms 2-15 [--chests 3,7,11] [--final 15] [--level 10] [--reroll N]
  python3 treasure.py --audit            what past dungeons gave out

Rooms may be floor:number (ground:3). Writes <key>/treasure.json; build_items.js makes the Foundry items from it.
The roll is seeded by the code and --reroll, so the same command gives the same treasure. Don't hand-pick replacements;
use --reroll N if the whole result is unusable.
Counts and gold per level come from the BTLT Character Progression tab (ECON below).
"""
import argparse, collections, glob, json, os, random, re
H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(f"{H}/treasure_tables.json"))
# level: gold, common, uncommon, rare, very rare, legendary
ECON = {1:(100,0,0,0,0,0),2:(200,1,0,0,0,0),3:(300,1,0,0,0,0),4:(400,2,1,0,0,0),5:(500,3,1,0,0,0),6:(600,3,1,0,0,0),7:(700,4,2,1,0,0),
 8:(800,5,3,1,0,0),9:(1100,5,3,1,0,0),10:(1400,6,3,1,0,0),11:(1800,7,4,2,1,0),12:(2300,7,4,2,1,0),13:(3000,8,5,3,1,0),14:(3900,9,5,3,1,0),
 15:(5100,9,5,3,1,0),16:(6700,10,6,3,1,0),17:(8700,11,7,4,2,0),18:(11200,11,7,4,2,1),19:(14600,12,7,4,2,1),20:(19000,13,8,5,3,1)}
COOLDOWN = 12      # an item, or anything in its family, given in the last 12 dungeons can't be rolled
SPELL_COOLDOWN = 4 # the same for a scroll's spell
FAMILY = {n: f for p in T["pool"].values() for f, l in p.items() for n in l}
HEALING = {n.removeprefix("scroll:") for l in T["healing"].values() for n, _ in l}
fam = lambda n: FAMILY.get(n, n)

def code_key(c):
    a, _, b = c.partition("-"); return (int(a, 36), int(b or 1))
def history(skip=None):
    """[(code, [names])], newest first: treasure.json where there is one, else the LIST in items.js."""
    out = {}
    for d in sorted(glob.glob(f"{H}/*/")):
        k = os.path.basename(d[:-1]); tj, ij = d + "treasure.json", d + "items.js"
        if k == skip: continue
        if os.path.exists(tj):
            j = json.load(open(tj)); out[j["code"]] = [i["name"] for i in j["items"]]
        elif os.path.exists(ij):
            s = open(ij).read(); c = re.search(r'CODE = "([^"]+)"', s); i = s.find("const LIST")
            if c and i >= 0: out[c[1]] = re.findall(r'\["([^"]+)"', s[i:s.index("];", i) + 1])
    return sorted(out.items(), key=lambda x: code_key(x[0]), reverse=True)

def roll(a):
    rng = random.Random(f"{a.code}/{a.reroll}"); log = []
    hist = history(a.key); recent = {fam(n) for _, l in hist[:COOLDOWN] for n in l}
    spells = {n.split(": ", 1)[1] for _, l in hist[:SPELL_COOLDOWN] for n in l if n.startswith("Spell Scroll: ")}
    gold, *counts = ECON[a.level]; items = []; used = collections.Counter()
    def add(rarity, name, table):
        if name.startswith("scroll:"): e = {"name": "Spell Scroll: " + name[7:], "spell": name[7:]}
        else: e = {"name": name}
        used[fam(e["name"])] += 1; items.append({**e, "rarity": rarity, "table": table})
    def healing(rarity):
        o = [(n, w) for n, w in T["healing"][rarity] if used[fam(n.replace("scroll:", "Spell Scroll: "))] < 1]
        add(rarity, rng.choices([n for n, _ in o], [w for _, w in o])[0], "healing")
    def scroll(rarity, levels):
        lv = rng.choice(levels); o = [s for s in T["spells"][str(lv)] if s not in HEALING and s not in spells and not used["Spell Scroll: " + s]]
        add(rarity, "scroll:" + rng.choice(o), f"scroll, level {lv}")
    def permanent(rarity):
        o = [f for f in T["pool"][rarity] if f not in recent and not used[f]] or [f for f in T["pool"][rarity] if not used[f]]
        f = rng.choice(o); add(rarity, rng.choice(T["pool"][rarity][f]), "magic items" if f in T["pool"][rarity][f] else f)
    c, u, r, v, l = counts
    nh = max(1, round(c / 3)) if c else 0
    for _ in range(nh): healing("common")
    for _ in range(c - nh):
        d = rng.randint(1, 6)
        if d <= 2: scroll("common", [0, 1, 1])
        else:
            o = [n for n in T["common_consumables"] + [w["name"] for w in T["wonders"]] if n not in recent and not used[n]] or [w["name"] for w in T["wonders"] if not used[w["name"]]]
            add("common", rng.choice(o), "wonders")
    for i in range(u):
        d = rng.randint(1, 6)
        if i == 0 and d <= 4: healing("uncommon")      # most dungeons hold one better healing or restoration item
        elif i and d == 1: scroll("uncommon", [2, 3])
        else: permanent("uncommon")
    for _ in range(r):
        d = rng.randint(1, 10)
        if d == 1: healing("rare")
        elif d == 2: scroll("rare", [4, 5])
        else: permanent("rare")
    for _ in range(v): permanent("veryRare")
    for _ in range(l): permanent("legendary")
    # rooms: best things in the final room or a chest, then the other chests, then loose in the rooms; two items a room at most
    load = collections.Counter(); chests = [x for x in a.chests if x in a.rooms or x == a.final]
    order = {"legendary": 0, "veryRare": 1, "rare": 2, "uncommon": 3, "common": 4}
    for it in sorted(items, key=lambda i: (order[i["rarity"]], rng.random())):
        top = order[it["rarity"]] <= 2
        if top and a.final and load[a.final] < 1 and rng.random() < .5: room = a.final
        else:
            o = [x for x in chests if load[x] < 1] or [x for x in a.rooms if load[x] < 1] or [x for x in a.rooms if load[x] < 2] or a.rooms
            if it["rarity"] == "common": o = [x for x in a.rooms if load[x] < 1] or [x for x in a.rooms if load[x] < 2] or a.rooms
            room = rng.choice(o)
        load[room] += 1; fl, _, n = room.rpartition(":"); it["room"] = int(n)
        if fl: it["floor"] = fl
    n = rng.randint(3, 5); spots = rng.sample(a.rooms, min(n, len(a.rooms))); cuts = sorted(rng.sample(range(1, gold // 10), len(spots) - 1))
    piles = [10 * (y - x) for x, y in zip([0] + cuts, cuts + [gold // 10])]
    p = f"{H}/{a.key}/treasure.json"; story = json.load(open(p)).get("story", []) if os.path.exists(p) else []
    items.sort(key=lambda i: (i.get("floor", ""), i["room"]))
    assert len(items) == sum(counts) and sum(piles) == gold
    return dict(code=a.code, level=a.level, reroll=a.reroll, gold=[{"room": s, "gp": g} for s, g in zip(spots, piles)], items=items, story=story)

def rooms(s):
    out = []
    for x in filter(None, s.split(",")):
        f, _, n = x.rpartition(":"); m = re.fullmatch(r"(\d+)-(\d+)", n)
        out += [(f + ":" if f else "") + str(i) for i in (range(int(m[1]), int(m[2]) + 1) if m else [int(n)])]
    return out
if __name__ == "__main__":
    q = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    q.add_argument("key", nargs="?"); q.add_argument("--code"); q.add_argument("--rooms", type=rooms); q.add_argument("--chests", type=rooms, default=[])
    q.add_argument("--final", default=""); q.add_argument("--level", type=int, default=10); q.add_argument("--reroll", type=int, default=0)
    q.add_argument("--audit", action="store_true"); q.add_argument("--dry", action="store_true"); a = q.parse_args()
    if a.audit:
        hs = history(); c = collections.Counter(n for _, l in hs for n in set(l)); t = collections.Counter(n for _, l in hs for n in l)
        print(f"{len(hs)} dungeons, newest {hs[0][0]}"); [print(f"{k:3d} dungeons, {t[n]:3d} given: {n}") for n, k in c.most_common() if k > 1]; raise SystemExit
    if not (a.key and a.code and a.rooms): q.error("key, --code and --rooms are needed")
    r = roll(a)
    if not a.dry: os.makedirs(f"{H}/{a.key}", exist_ok=True); json.dump(r, open(f"{H}/{a.key}/treasure.json", "w"), indent=1, ensure_ascii=False)
    print(f"{r['code']}  level {r['level']}  gold " + ", ".join(f"{g['gp']} (room {g['room']})" for g in r["gold"]))
    for i in r["items"]: print(f"  room {i.get('floor','')+':' if i.get('floor') else ''}{i['room']:<3} {i['rarity']:<9} {i['name']}  [{i['table']}]")
