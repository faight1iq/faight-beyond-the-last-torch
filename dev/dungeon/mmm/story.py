"""5LK5-1 The Haunting of Marrowley Manor: lore.md, rooms-<floor>.json, encounters-<floor>.json, chests.json and items.js.
Read-aloud is written from the finished room art (viewed 2026-12-21), not from the prompts.
Chests: every chest drawn on the map has something in it; 50% locked, 25% trapped (seeded, random.Random(261226))."""
import json, os, random
raise SystemExit("Do not rerun: rooms-*.json, encounters-*.json, scene-*.json and lore.md were corrected by hand after the 12/26 game (2026-12-27).")
HERE = os.path.dirname(os.path.abspath(__file__))
CODE, NAME = "5LK5-1", "The Haunting of Marrowley Manor"
DC = 15
LOCK = "Locked: DC 15 Dexterity check with Thieves' Tools to pick, or DC 18 Strength (Athletics) to force."

# ---------------- chests: [id, floor, room n, where, (x, y) chest square, stand rect [x, y, w, h] (absolute squares), contents]
CHESTS = [
 ["c1", "ground", 1, "the iron-bound chest at the west end of the south wall", (9, 12), [9, 11.3, 1, 0.7], "150 gp and a Bag of Holding"],
 ["c2", "ground", 1, "the iron-bound chest beside it", (10, 12), [10, 11.3, 1, 0.7], "100 gp in a canvas bag"],
 ["c3", "ground", 2, "the small strongbox in the south-west corner", (8, 24), [9, 24, 0.8, 1], "a Potion of Healing wrapped in a napkin"],
 ["c4", "ground", 3, "the small chest at the foot of the ledger shelves, by the stair", (3, 22), [2, 22, 0.8, 1], "80 gp and a Candle of the Deep"],
 ["c5", "upper", 4, "the chest at the foot of the four-poster bed", (3, 7), [3, 7.6, 2, 0.9], "a Cloak of Protection folded around Marrowley's will"],
 ["c6", "upper", 4, "the trunk against the south wall, east of the bust", (10, 9), [10, 8.3, 1, 0.7], "120 gp and Marrowley's Pocket Watch"],
 ["c7", "attic", 1, "the trunk against the south wall, west of the writing table", (7, 15), [7, 14.3, 1, 0.7], "a Potion of Healing under a maid's spare apron"],
 ["c8", "attic", 2, "the small iron chest in the south-west corner", (2, 21), [2, 20.3, 1, 0.7], "100 gp and a Wand of Web"],
 ["c9", "attic", 3, "the big steamer trunk against the north wall", (8, 23), [8, 23.6, 1, 0.9], "60 gp and a Potion of Climbing"],
 ["c10", "attic", 3, "the trunk against the north wall, above the rotten boards", (12, 23), [12, 23.6, 1, 0.9], "40 gp and a bundle of love letters never sent"],
 ["c11", "basement", 1, "the iron-banded chest against the south wall", (4, 24), [4, 23.3, 1, 0.7], "100 gp and a Potion of Healing"],
 ["c12", "basement", 2, "the open treasure chest heaped with gold, south wall", (9, 24), [9, 23.3, 1, 0.7], "400 gp"],
 ["c13", "basement", 2, "the strongbox among the gold sacks, south wall", (15, 24), [15, 23.3, 1, 0.7], "250 gp"],
 ["c14", "basement", 2, "the iron chest in the alcove off the vault", (17, 20), [17, 20.4, 1, 0.8], "a Ring of Spell Storing in a velvet box"],
]
rng = random.Random(261226)
CHEST_TRAPS = [("Needle Lock", "con", "poison", "poisoned", "a poisoned needle springs from the lock"),
               ("Grave-Cold Hasp", "con", "cold", "prone", "a breath of grave-cold air bursts from under the lid"),
               ("Screaming Lid", "wis", "psychic", "frightened", "the lid opens on a dead man's scream"),
               ("Chain Snap", "str", "bludgeoning", "restrained", "a chain coils out of the chest and snaps tight")]
for c in CHESTS:
    c.append(rng.random() < 0.5)                          # locked
    c.append(True if c[0] == "c5" else rng.random() < 0.25)   # trapped (c5 is the Miser's Needle, a full trap)
ROOMS_BBOX = {}

def room_bbox(floor):
    d = json.load(open(os.path.join(HERE, f"{floor}.json")))
    out = {}
    for r in d["rects"]:
        if r.get("code"):
            out[len(out) + 1] = r.get("bbox") or [r["x"], r["y"], r["w"], r["h"]]
    return out

def chest_text(c):
    cid, fl, n, where, sq, stand, what, locked, trapped = c
    t = f"<li><strong>{where[0].upper() + where[1:]}</strong>: {what}."
    t += f" {LOCK}" if locked else " Not locked."
    if trapped and cid != "c5":
        nm, ab, dt, cond, fx = CHEST_TRAPS[int(cid[1:]) % 4]
        t += f" <em>Trapped ({nm}):</em> opening it, {fx}: DC {DC} {AB[ab]} saving throw [[/save {ab} {DC}]]; [[/damage 5d10 {dt}]] and the {cond.title()} condition until the end of the creature's next turn on a failure, half damage only on a success. DC {DC} Wisdom (Perception) spots it; DC {DC} Thieves' Tools disarms it."
    return t + "</li>"
AB = {"con": "Constitution", "wis": "Wisdom", "str": "Strength", "dex": "Dexterity"}

def trap_html(t, trigger, find, disarm):
    return (f"<h3>Trap: {t['name']}</h3><ul><li><strong>Trigger:</strong> {trigger}</li><li><strong>Find:</strong> {find}</li>"
            f"<li><strong>Effect:</strong> DC {t['dc']} {AB[t['save']]} saving throw [[/save {t['save']} {t['dc']}]]; [[/damage {t['dice']} {t['type']}]]"
            + (f" and the {t['effect'].title()} condition" if t['effect'] else "") + " on a failure, half damage only on a success.</li>"
            f"<li><strong>Disarm or avoid:</strong> {disarm}</li><li><strong>Automation:</strong> a hidden Monk's Active Tiles tile asks the entering character for the save through Monk's TokenBar and applies the damage (half on a success).</li></ul>")

def enc(lines): return "<h3>Encounter</h3><p>" + lines + "</p>"

# ---------------- traps (big four), spot = relative to the room's rect (bbox)
TRAPS = {
 "basement": {"room": 2, "name": "The Midnight Toll", "kind": "door", "save": "con", "dc": 16, "dice": "10d10", "type": "thunder", "effect": "deafened",
              "flavor": "The Midnight Toll: the vault door booms like a great bell as it opens.", "abs": [8, 19, 1, 2]},
 "upper":    {"room": 4, "name": "The Miser's Needle", "kind": "container", "object": "the chest at the foot of the four-poster bed", "save": "con", "dc": 15, "dice": "10d10", "type": "poison", "effect": "poisoned",
              "flavor": "The Miser's Needle: a needle black with old poison jabs out of the chest's lock.", "abs": [3, 7.6, 2, 0.9]},
 "upper3":   {"room": 3, "name": "The Watching Portraits", "kind": "wall", "save": "wis", "dc": 15, "dice": "10d10", "type": "psychic", "effect": "frightened",
              "flavor": "The Watching Portraits: every painted face along the east wall turns to stare, and their eyes burn cold.", "abs": [3, 18, 1, 5]},
 "attic":    {"room": 3, "name": "Rotten Boards", "kind": "hall", "save": "dex", "dc": 15, "dice": "10d10", "type": "bludgeoning", "effect": "prone",
              "flavor": "Rotten Boards: the sagging floor gives way and drops you hard onto the joists below.", "abs": [11, 23.5, 2, 1.5]},
}

R = {}
R["ground"] = [
 dict(n=1, code="G1", name="Entrance Hall", read=(
  "The front door swings open on a cold, dark hall that smells of candle smoke and old paper. Snow-dusted cloaks hang on a coat stand by the door, and a long side table under a dead candelabrum runs along the north wall of a narrow west wing. "
  "In the main hall, a tall grandfather clock stands against the east wall, its hands stopped at a quarter to midnight. Iron chains snake across the floorboards between padlocked cashboxes and drifts of ledger pages. "
  "Somewhere in the walls, chains drag and a voice counts slowly: one shilling, two shillings, three..."),
  notes=("<p>Christmas Eve, a quarter to midnight, forever. The front door (north) opens from the snowy porch. The hall runs west (a narrow wing with the coat stand, side table and an easel portrait of a young Ambrose Marrowley) and south to a doorway into the passage to the Banquet Hall.</p>"
         "<p>The cashboxes hold IOUs, not coin: hundreds of debts owed to Marrowley, each signed by a man now dead.</p>"
         + enc("6 <strong>Chained Debtor</strong>s drift out of the walls when the party is well inside. They want someone to carry their debt; a creature that takes one of the IOUs and promises aloud to pay it is ignored by that debtor (it moans and fades at the end of the fight).")
         + "<h3>Chests</h3><ul>{chests}</ul>")),
 dict(n=2, code="G2", name="Banquet Hall", read=(
  "Warm gold light spills from this hall, and the smell hits you first: roast goose, plum pudding, hot spiced wine. A long banquet table runs down the middle of the room, laden with a goose, puddings, fruit and candles, with high-backed chairs along both sides. "
  "Sideboards of silver platters line the west wall. A staircase climbs from the narrow north end. Along the east arm of the room, a serving table holds a tureen and pies. Every dish steams. Every chair is pulled out, waiting."),
  notes=("<p>The feast of the Ghost of Yule Present: the food is real and delicious, and it never runs out. The stair at the north end goes up to the Library (U1).</p>"
         + enc("<strong>The Ghost of Yule Present</strong> (Epic) sits at the head of the table with 2 <strong>Feast Glutton</strong>s eating beside him. He welcomes the party and insists they sit and eat. A party that eats a bite and raises a toast (DC 15 Charisma (Persuasion) by the speaker) may go upstairs in peace; he tells them that Marrowley's partner Silas, upstairs under the roof, holds the key to the vault and the clock. Refuse his food, or attack a guest, and he fights.")
         + "<p><strong>Set piece:</strong> his Torch of Plenty: while it burns he has Epic Boss Resistance. Dousing it (an action with the wassail bowl, or 20 cold damage to it in one turn; it is held in his hand) removes it.</p>"
         + "<h3>Chests</h3><ul>{chests}</ul>")),
 dict(n=3, code="G3", name="Counting House", read=(
  "A cold office, lit by nothing. A small stone fireplace in the north-west corner holds one unlit lump of coal. A table by the north wall carries a brass money scale and neat towers of coins, and tall clerk's desks with high stools stand against the east and west walls. "
  "A long, narrow passage runs south between shelves of ledgers to a staircase going down into the dark."),
  notes=("<p>Marrowley's office. The coins on the table are counters, not money (brass tokens stamped with an M). The stair at the south end leads down to the Wine Cellar (B1).</p><p>No encounter.</p>"
         "<h3>Chests</h3><ul>{chests}</ul>")),
 dict(n=4, code="G4", name="Scullery", read=(
  "A narrow scullery: a stone sink and a hand pump against the north wall, racks of dirty plates and hanging pans, buckets, a broom and a sack of potatoes. Everything is coated in a skin of frost."),
  notes="<p>The servants' scullery. The plates are clean under the frost; nobody has eaten here in seven years.</p><p>No encounter.</p>"),
]
R["upper"] = [
 dict(n=1, code="U1", name="Library", read=(
  "The stair opens into a library of account books. Shelves of ledgers line the walls, and one tall bookcase has fallen against the east wall, spilling books and pages across the floor. Two leather armchairs and a reading lectern stand in the north-east corner; a writing desk with an inkwell stands in the middle of the room. "
  "As you step off the stair, the loose pages on the floor lift and begin to turn, slowly, as if in a wind."),
  notes=("<p>The stair down goes to the Banquet Hall (G2). A narrow south wing of shelves holds a rolling ladder and a reading table.</p>"
         + enc("6 <strong>Ledger Swarm</strong>s rise from the pages. They are mindless and fight until destroyed; fire scatters them (vulnerability).") )),
 dict(n=2, code="U2", name="Parlor", read=(
  "A parlor laid out for a ball that ended long ago. A small table with candles and a velvet armchair stand by the north wall; a marble bust watches from the west wall. Along the east side, armchairs and a round table cluster by the wall, and a music stand waits beside an empty chair near the south. "
  "The middle of the floor is bare and polished for dancing. Faint music plays from nowhere: a fiddle, a reel, the laughter of people who are no longer here. A staircase climbs from the north end."),
  notes=("<p>The stair up goes to the Servants' Garret (A1). The narrow south part of the parlor has a punch table, armchairs and a round table.</p>"
         + enc("<strong>The Ghost of Yule Past</strong> (Epic) and 3 <strong>Phantom Dancer</strong>s are dancing when the party enters. The Ghost invites them to dance; a creature that dances one full round (no attacks) and tells the Ghost a true happy memory of Christmas is left alone for the rest of the fight (the Ghost likes it). Otherwise it pulls them into the memory.")
         + "<p><strong>Set piece:</strong> its candle flame: while it burns it has Epic Boss Resistance. The brass snuffer cap is on the music stand: a creature holding it can take an action to press it over the flame (a Strength contest against the Ghost), or the party can put the flame out with 20 cold damage in one turn.</p>")),
 dict(n=3, code="U3", name="Portrait Gallery", read=(
  "A long, narrow gallery. Family portraits hang the length of the east wall between marble busts, vases and candelabra: Marrowleys, generation after generation, every face thin and watchful. The painted eyes seem to follow you."),
  notes="<p>A dead-end gallery off the parlor.</p>{trap}"),
 dict(n=4, code="U4", name="Bedchamber", read=(
  "A cold, grand bedchamber. A four-poster bed with tattered grey curtains stands against the north wall with a chest at its foot, and a second, plainer bed stands further east. A tiny fire gutters in the fireplace in the east wall beside a dressing screen and a hard chair, and a worn rug lies before it. "
  "A wardrobe stands in the north-east corner. On the nightstand by the great bed: one candle stub and a bowl of cold gruel."),
  notes=("<p>Ambrose Marrowley's room. He is not here: his body lies in the coffin in the Wine Cellar (B1), and his ghost is bound inside the Great Clock. The second bed was his wife's; she left him forty years ago, the Christmas of the ball in the parlor.</p><p>No encounter.</p>"
         "{trap}<h3>Chests</h3><ul>{chests}</ul>")),
]
R["attic"] = [
 dict(n=1, code="A1", name="Servants' Garret", read=(
  "Under the roof beams, narrow cots with thin grey blankets stand in rows against the walls, each with a small trunk at its foot. A clothesline of grey laundry hangs across the east end. Candle stubs, basins and a long writing table cluttered with papers and chains line the south wall. "
  "It is bitterly cold. Every blanket is folded, every cot empty."),
  notes=("<p>The stair down goes to the Parlor (U2). A doorway in the south-east corner leads to a short passage and the Sickroom (A2).</p><p>No encounter.</p><h3>Chests</h3><ul>{chests}</ul>")),
 dict(n=2, code="A2", name="Sickroom", read=(
  "A narrow sickbed with grey sheets stands against the north wall, and heavy iron chains lie heaped across it and over the floor beside it, piled with padlocked cashboxes. A bedside table is crowded with medicine bottles. A writing desk with an unfinished ledger stands against the west wall; a second cot, a bookcase and a cupboard stand in the middle of the room. "
  "The chains move. Something rises out of them."),
  notes=("<p>Silas Grubb died here seven years ago tonight.</p>"
         + enc("<strong>Silas Grubb, the Chained Partner</strong> (Epic). He rises from the heaped chains. He wants Marrowley to suffer as he does. Reading his name aloud from the unfinished ledger on the writing desk (an action) makes him lose his next Response. He carries <strong>Silas Grubb's Vault Key</strong> on his chain.")
         + "<h3>Chests</h3><ul>{chests}</ul>")),
 dict(n=3, code="A3", name="Long Attic", read=(
  "A long, low attic packed with the junk of a hundred years: furniture under white dust sheets, steamer trunks, crates, rolled carpets, a cracked mirror. A broken spinning wheel and a rocking horse stand at the east end. "
  "Halfway along, the floorboards sag and split, black with rot."),
  notes="<p>Reached by a short passage from the Sickroom (A2).</p>{trap}<h3>Chests</h3><ul>{chests}</ul>"),
]
R["basement"] = [
 dict(n=1, code="B1", name="Wine Cellar", read=(
  "Stone stairs lead down into a vaulted cellar. Wine racks line the walls, and barrels are stacked along the east side. In the middle of the floor, a plain pine coffin rests on two trestles. A narrow passage runs east past more wine racks to a heavy iron-bound door. "
  "Three tall figures in black stand around the coffin, hats in their hands."),
  notes=("<p>Marrowley's coffin. His body lies inside, a coin on each eye. The stair goes up to the Counting House (G3). The vault door is at the west end of the passage's south wall: locked (Silas Grubb's Vault Key opens it; DC 20 Thieves' Tools; it cannot be forced).</p>"
         + enc("3 <strong>Pallbearer Wight</strong>s. They attack anyone who touches the coffin or goes near the vault door. They will let the party pass if someone carries the coffin a few steps with them as a pallbearer (DC 15 Strength (Athletics) for the bearer).")
         + "<h3>Chests</h3><ul>{chests}</ul>")),
 dict(n=2, code="B2", name="Vault of the Great Clock", read=(
  "The vault. Sacks and heaps of gold coins and open chests spill across the floor along the south wall, among candelabra and a lectern of ledgers. Along the north wall stands the Great Clock: a wall of brass gears and clockwork, and from it three heavy iron weights hang on chains, motionless. "
  "Beside them, a shape in a black shroud waits. It has no face. It lifts one hand and points at you."),
  notes=("<p>The heart of the curse: Marrowley bound his ghost into the Great Clock so he would never face the end of the night. A small alcove in the north-east corner holds two more chests, a sack of coins and a ledger stand; a door south of it leads to an empty closet.</p>"
         + enc("<strong>The Spirit of Yule Yet to Come</strong> (Epic Boss) and 2 <strong>Shrouded Mourner</strong>s. The Spirit never speaks and never bargains.")
         + "<p><strong>Set piece: the Great Clock.</strong> Three iron weights hang on chains from the clock along the north wall (AC 15, 25 Hit Points each; or an action and a DC 16 Strength (Athletics) check to wrench one off). Each weight that falls deals 2d10 Psychic damage to the Spirit. When the third falls, the clock strikes midnight: the Spirit loses Epic Boss Resistance, Christmas morning breaks over the manor, and when the Spirit falls the ghosts are free.</p>"
         + "{trap}<h3>Chests</h3><ul>{chests}</ul>")),
]
TRAP_TEXT = {
 "basement": ("opening the vault door (it is also the threshold square on the vault side).", "DC 16 Wisdom (Perception) notices a ring of tiny clock faces carved around the frame, all at a quarter to midnight.", "DC 16 Thieves' Tools on the frame, or stand back and open it with a rope or a spell."),
 "upper": ("reaching into or opening the chest at the foot of the four-poster bed (the squares in front of it); the GM can also fire it by clicking when someone opens it from range.", "DC 15 Wisdom (Perception) spots a black needle tip in the lock.", "DC 15 Thieves' Tools, or open it with a pole or a spell."),
 "upper3": ("walking along the east wall of the gallery, under the portraits.", "DC 15 Wisdom (Perception): the portraits' eyes are wet paint, and they move.", "Turn the portraits to the wall (an action each for 5 of them), or walk along the west wall."),
 "attic": ("stepping onto the rotten boards in the middle of the long attic.", "DC 15 Wisdom (Perception) notices the sagging, blackened boards.", "Step around them along the walls, or lay a plank across."),
}
ENC = {
 "ground": {"1": [["chained-debtor", 6]], "2": [["the-ghost-of-yule-present", 1], ["feast-glutton", 2]]},
 "upper": {"1": [["ledger-swarm", 6]], "2": [["the-ghost-of-yule-past", 1], ["phantom-dancer", 3]]},
 "attic": {"2": [["silas-grubb", 1]]},
 "basement": {"1": [["pallbearer-wight", 3]], "2": [["the-spirit-of-yule-yet-to-come", 1], ["shrouded-mourner", 2]]},
}
SIZES = {"chained-debtor": 1, "the-ghost-of-yule-present": 3, "feast-glutton": 1, "ledger-swarm": 1, "the-ghost-of-yule-past": 1, "phantom-dancer": 1,
         "silas-grubb": 2, "pallbearer-wight": 1, "the-spirit-of-yule-yet-to-come": 3, "shrouded-mourner": 1}
LIGHTS = {"ground": [[2, "#ffc070", 30, 10]], "upper": [[2, "#e8e0ff", 25, 5], [4, "#ff9a4a", 10, 3]], "attic": [[2, "#9ec8ff", 15, 5]], "basement": [[2, "#ffd080", 20, 5], [1, "#ffb060", 10, 3]]}

for fl in ["ground", "upper", "attic", "basement"]:
    bb = room_bbox(fl)
    rel = lambda n, a: [round(a[0] - bb[n][0], 2), round(a[1] - bb[n][1], 2), a[2], a[3]]
    tl = []
    for k, t in TRAPS.items():
        if k.rstrip("3") != fl: continue
        tl.append({kk: v for kk, v in t.items() if kk != "abs"} | {"spot": rel(t["room"], t["abs"]), "spotDC": t["dc"]})
    for c in CHESTS:
        cid, cf, n, where, sq, stand, what, locked, trapped = c
        if cf != fl or not trapped or cid == "c5": continue
        nm, ab, dt, cond, fx = CHEST_TRAPS[int(cid[1:]) % 4]
        tl.append({"room": n, "name": f"{nm} ({cid})", "kind": "container", "object": where, "save": ab, "dc": DC, "dice": "5d10", "type": dt, "effect": cond,
                   "flavor": f"{nm}: {fx}.", "spot": rel(n, stand), "spotDC": DC})
    E = {"wall_offset": 35, "sizes": SIZES, "rooms": ENC[fl], "trap_list": tl, "lights": LIGHTS[fl]}
    if fl == "ground": E["entrance"] = [8.5, 3.2]
    json.dump(E, open(os.path.join(HERE, f"encounters-{fl}.json"), "w"), indent=1)
    rooms = []
    for r in R[fl]:
        notes = r["notes"]
        ch = "".join(chest_text(c) for c in CHESTS if c[1] == fl and c[2] == r["n"])
        trap = ""
        for k, t in TRAPS.items():
            if k.rstrip("3") == fl and t["room"] == r["n"]: trap += trap_html(t, *TRAP_TEXT[k])
        notes = notes.replace("{chests}", ch).replace("{trap}", trap)
        rooms.append(dict(n=r["n"], code=r["code"], name=r["name"], read=r["read"], notes=notes))
    json.dump(rooms, open(os.path.join(HERE, f"rooms-{fl}.json"), "w"), indent=1)
json.dump([dict(zip(["id", "floor", "room", "where", "square", "stand", "contents", "locked", "trapped"], c)) for c in CHESTS], open(os.path.join(HERE, "chests.json"), "w"), indent=1)
print("locked", sum(c[7] for c in CHESTS), "trapped", sum(c[8] for c in CHESTS), [c[0] for c in CHESTS if c[8]])
