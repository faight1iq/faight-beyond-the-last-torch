"""5LK5-1 furnishing windows: each room is furnished in pieces of at most 8 squares a side, one ChatGPT image per piece.
key = <room n><piece>; rect = [x, y, w, h] in 10-ft squares; art = what goes in that piece."""
W = {
 "ground": {
  "11": ([2, 5, 6, 2], "the west arm of the entrance hall: a coat stand with snow-dusted cloaks, an umbrella stand, a long narrow side table with a cold candelabrum against the north wall, a small portrait on an easel, iron chains and a padlocked cashbox trailing across the floor"),
  "12": ([8, 5, 5, 8], "the main entrance hall inside the front door (north wall): a frost-crusted doormat inside the door, a tall grandfather clock against the east wall, a hall bench, a small table with a silver card tray, heavy iron chains with padlocked cashboxes trailing across the floor, scattered ledger pages"),
  "21": ([8, 14, 2, 6], "the narrow north end of the banquet hall below a staircase (already drawn, at the north end): a sideboard with silver platters against the west wall, a holly garland, a stack of plates; keep the floor in front of the stair clear"),
  "22": ([8, 20, 5, 5], "the banquet hall: a long banquet table made of two tables end to end running north-south, laden with a roast goose, plum puddings, a steaming wassail bowl, fruit and candles, dining chairs on both sides, a sideboard against the west wall"),
  "23": ([13, 23, 6, 2], "the narrow east arm of the banquet hall: a serving table with a tureen and pies against the south wall, a wine cart, a holly garland, two dining chairs"),
  "31": ([2, 8, 5, 5], "a miser's counting house: two tall clerk's desks with high stools against the walls, shelves of ledgers, a heavy iron-bound strongbox against the north wall, a brass money scale, towers of coins on a small table, a coal scuttle beside a small cold fireplace"),
  "32": ([2, 13, 2, 6], "a narrow passage of the counting house lined with ledger shelves against both walls, a stool, a lantern on a hook"),
  "33": ([2, 19, 2, 6], "the narrow south end of the counting house: filing cabinets of ledgers against the walls, a small chest, a staircase going down at the south end (already drawn); keep the floor in front of the stair clear"),
  "41": ([14, 20, 5, 2], "a manor scullery: a stone sink and a pump against the north wall, buckets, a rack of dirty plates and pans, a meat safe, a mop, sacks of potatoes, a small wooden chest at the east end"),
 },
 "upper": {
  "11": ([8, 11, 5, 8], "a manor library: tall bookshelves of ledgers and account books along the walls, two leather reading chairs, a reading lectern, a writing desk with an inkwell, a fallen bookcase spilling books, loose pages on the floor, a staircase going down (already drawn); keep the floor in front of the stair clear"),
  "12": ([11, 19, 2, 6], "the narrow south end of the library: bookshelves against both walls, a rolling library ladder, a small reading table with a candle, stacked books"),
  "21": ([2, 11, 5, 5], "a Victorian parlor set for an old Christmas ball: a tall decorated Christmas tree with old ornaments and candles in the south-west corner, a fiddler's chair and music stand, a settee and armchairs against the walls, the middle a clear dance floor, a staircase going up (already drawn); keep the floor in front of the stair clear"),
  "22": ([5, 16, 2, 9], "the narrow south part of the parlor: a punch-bowl table with cups, two armchairs and a small table against the walls, garlands, a harp"),
  "31": ([2, 17, 2, 8], "a long narrow portrait gallery: framed family portraits hung flat against both long walls (thin dark frames against the walls), two marble busts on small plinths, a velvet bench, a small iron-bound chest at the south end"),
  "41": ([2, 5, 6, 5], "the west half of a miser's cold bedchamber: a four-poster bed with tattered curtains against the north wall, a nightstand with a single candle stub and a bowl of gruel, a wooden chest at the foot of the bed, a washstand with a jug"),
  "42": ([8, 5, 5, 5], "the east half of a miser's bedchamber: a wardrobe, a fireplace with a tiny fire against the east wall, a dressing screen, a hard chair, a worn rug"),
 },
 "attic": {
  "11": ([2, 11, 6, 5], "a servants' garret under the roof: narrow cots with thin blankets against the walls, small trunks at their feet, a washbasin on a stand, candle stubs"),
  "12": ([8, 11, 5, 5], "the east end of a servants' garret: two narrow cots against the walls, a small trunk, a clothes line with grey laundry, a staircase going down (already drawn, near the west edge); keep the floor in front of the stair clear"),
  "21": ([2, 17, 6, 5], "a sickroom where a man died in chains: a narrow sickbed with grey sheets against the north wall, a bedside table crowded with medicine bottles, a hard chair, heavy iron chains heaped beside the bed with padlocked cashboxes"),
  "22": ([8, 17, 5, 5], "the east end of the sickroom: a writing desk with an unfinished ledger and a quill, a small iron chest, a coat on a peg, a chamber pot, a basin"),
  "31": ([2, 23, 7, 2], "the west end of a long dusty attic: old furniture under white dust sheets, steamer trunks and crates, a cracked mirror, rolled carpets, a wooden chest"),
  "32": ([9, 23, 7, 2], "the east end of a long dusty attic: a rocking horse, a broken spinning wheel, crates, a wooden chest, a stretch of rotten sagging floorboards in the middle of the floor"),
 },
 "basement": {
  "11": ([2, 17, 5, 8], "a manor wine cellar: wine racks along the walls, stacked barrels and casks, crates, cobwebs, a plain coffin on two trestles, a staircase going up in the south-west corner (already drawn); keep the floor in front of the stair clear"),
  "12": ([7, 17, 6, 2], "the narrow east passage of the wine cellar: wine racks against the north wall, two barrels, a lantern on a hook, cobwebs"),
  "21": ([8, 20, 8, 5], "a miser's vault: heaps and sacks of gold coins, iron strongboxes and chests stacked along the walls, ledgers, brass gears and clockwork machinery mounted along the north wall, three heavy iron clock weights hanging on chains near the north wall"),
  "22": ([16, 20, 3, 2], "a small side alcove of the vault: two iron chests, a sack of coins, a ledger stand"),
 },
}
