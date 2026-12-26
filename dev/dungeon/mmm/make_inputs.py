"""5LK5-1 The Haunting of Marrowley Manor: plan-<floor>.json for the four floors (art text per room)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
CODE, NAME, SLUG = "5LK5-1", "The Haunting of Marrowley Manor", "the-haunting-of-marrowley-manor"
STYLE = ("Objects are modeled 3D assets from a modern dark-fantasy video game (Unreal Engine 5), seen from directly above, each casting a soft dark contact shadow onto the floor. "
         "A dead miser's snowbound Victorian-era manor on a haunted Christmas Eve: dark wood furniture, cold candles and candelabra, faded holly and ivy garlands, cobwebs, "
         "a light rime of frost on everything, scattered ledger pages, iron cashboxes and coiled iron chains. Use many small objects (a dozen or more) rather than a few large ones; "
         "nothing larger than the sizes given. Furniture stands against the walls; the middle of the room stays mostly open.")
WALLS = ("The frost-rimed grey brick bands around the floor are the tops of the manor's walls and the near-black is outside the building: keep them exactly as they are; "
         "do not move, redraw or extend any wall. ")
ROOMS = {
 "ground": {
  "1": ("G1", "Entrance Hall", "an L-shaped entrance hall of a cold manor: a coat stand with snow-dusted cloaks and an umbrella stand by the front door, a long side table with a cold candelabrum, a tall grandfather clock against a wall, two small portraits on easels, a frost-crusted doormat inside the door, heavy iron chains with padlocked cashboxes trailing across the floor, scattered ledger pages"),
  "2": ("G2", "Banquet Hall", "a manor banquet hall: a long banquet table made of three tables end to end along the long south arm, laden with a roast goose, plum puddings, a steaming wassail bowl, fruit and candles, dining chairs along both sides, two sideboards with silver platters against the walls, holly garlands, a staircase going up at the north end (already drawn)"),
  "3": ("G3", "Counting House", "a miser's counting house: two tall clerk's desks with high stools, shelves of ledgers against the walls, a heavy iron-bound strongbox against the north wall, a brass money scale, stacks of coins in neat towers on a small table, a coal scuttle beside a small cold fireplace, a staircase going down at the south end (already drawn)"),
  "4": ("G4", "Scullery", "a manor scullery: a stone sink and a pump against the wall, buckets, a rack of dirty plates and pans, a meat safe, a mop, sacks of potatoes, a small wooden chest in the east end"),
 },
 "upper": {
  "1": ("U1", "Library", "a manor library: tall bookshelves of ledgers and account books along every wall, two leather reading chairs, a reading lectern, a writing desk with an inkwell, a fallen bookcase spilling books, loose pages drifting on the floor, a staircase going down (already drawn)"),
  "2": ("U2", "Parlor", "a Victorian parlor set for an old Christmas ball: a tall decorated Christmas tree with old ornaments and candles in one corner, a fiddler's chair and music stand, two settees and armchairs against the walls, a punch-bowl table, garlands, the middle of the room a clear dance floor, a staircase going up (already drawn)"),
  "3": ("U3", "Portrait Gallery", "a long narrow portrait gallery: framed family portraits hung flat against both long walls (drawn as thin dark frames against the walls), marble busts on small plinths, a velvet bench, a small iron-bound chest at the far end"),
  "4": ("U4", "Bedchamber", "a miser's cold bedchamber: a four-poster bed with tattered curtains against the north wall, a nightstand with a single candle stub and a bowl of gruel, a wardrobe, a washstand with a jug, a fireplace with a tiny fire, a dressing screen, a wooden chest at the foot of the bed"),
 },
 "attic": {
  "1": ("A1", "Servants' Garret", "a servants' garret under the roof: narrow cots with thin blankets against the walls, small trunks at their feet, a washbasin on a stand, candle stubs, roof beams, a staircase going down (already drawn)"),
  "2": ("A2", "Sickroom", "a sickroom where a man died in chains: a narrow sickbed with grey sheets, a bedside table crowded with medicine bottles, a hard chair, heavy iron chains heaped beside the bed with padlocked cashboxes, a writing desk with an unfinished ledger, a small iron chest"),
  "3": ("A3", "Long Attic", "a long dusty attic: old furniture under white dust sheets, steamer trunks and crates, a rocking horse, a cracked mirror, rolled carpets, a broken spinning wheel, two wooden chests, a stretch of rotten sagging floorboards in the middle"),
 },
 "basement": {
  "1": ("B1", "Wine Cellar", "a manor wine cellar: wine racks along the walls, stacked barrels and casks, crates, cobwebs, a plain coffin on two trestles, a staircase going up in the south-west corner (already drawn)"),
  "2": ("B2", "Vault of the Great Clock", "a miser's vault: sacks and heaps of gold coins, iron strongboxes and chests stacked along the walls, ledgers, brass gears and clockwork machinery mounted along the north wall, three heavy iron clock weights hanging on chains near the north wall"),
 },
}
for f, rooms in ROOMS.items():
    plan = dict(code=CODE, name=NAME, slug=SLUG, floor=f, theme="manor",
                override="John, 2026-12-21: Watabou Dwellings house (seed 1226202601), concept The Haunting of Marrowley Manor (Christmas, after A Christmas Carol).",
                wall_text=WALLS, prompt_style=STYLE,
                rooms={n: dict(code=c, name=nm, art=art) for n, (c, nm, art) in rooms.items()})
    json.dump(plan, open(os.path.join(HERE, f"plan-{f}.json"), "w"), indent=1)
print("ok")
