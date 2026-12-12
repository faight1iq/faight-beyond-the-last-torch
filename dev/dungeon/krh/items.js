// Builds the 5LJW-2 Krampus Hollow treasure items (run in the Foundry console as GM).
// Items are copied from the dnd5e system compendiums by exact name when they exist, otherwise created here.
// Each is flagged {adventure, room} (and story: true for story items) so build_scene.js links it from the room journal.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJW-2", NAME = "5LJW-2: Krampus Hollow";
let folder = game.folders.find(f => f.type === "Item" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Item" });
for (const i of game.items.filter(i => i.getFlag(MOD, "adventure") === CODE)) await i.delete();
const packs = game.packs.filter(p => p.documentName === "Item" && p.metadata.packageName === "dnd5e");
async function fromPack(name) {
  for (const p of packs) { const e = (await p.getIndex()).find(x => x.name === name); if (e) return (await p.getDocument(e._id)).toObject(); }
  return null;
}
const P = t => `<p>${t}</p>`;
async function fromPackAny(names) { for (const n of names) { const d = await fromPack(n); if (d) return d; } return null; }
const ALT = {};
const custom = {
  "Sleigh Bell of Warning": { type: "equipment", img: "icons/tools/instruments/bell-brass-gold.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> The one sleigh bell in the Bell Hall that never rusted. As an action you can hang it on a door, chest or string; for 8 hours it rings loudly whenever a creature you have not touched it with comes within 5 feet of it, waking you if you are asleep. It cannot be used again until the next dawn.") } } },
  "Candle of the Deep": { type: "equipment", img: "icons/sundries/lights/candle-unlit-white.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> A thick black ledger-room candle. Its flame cannot be put out by water or wind; it burns for 1 hour (Bright Light 5 feet, Dim Light 5 feet more) and works underwater.") } } },
  "Iron Bell Key": { type: "loot", img: "icons/sundries/misc/key-steel.webp", system: { type: { value: "treasure" }, rarity: "common", description: { value: P("<em>Story item.</em> A black iron key with a little bell for a bow. It opens the locked door between the Chain Kennel and the Bell Antechamber.") } } },
  "The Naughty List": { type: "loot", img: "icons/sundries/books/book-red-exclamation.webp", system: { type: { value: "treasure" }, rarity: "common", description: { value: P("<em>Story item.</em> A huge red book of names, warm as a coal. While it lies whole on its lectern, Krampus has Epic Boss Resistance. A creature within 5 feet of the lectern can tear or burn it as an action.") } } }
};
// [name, room, story]
const LIST = [
  ["Sleigh Bell of Warning", 1],
  ["Potion of Healing", 2],
  ["Gloves of Missile Snaring", 4],
  ["Bag of Tricks (Gray)", 6],
  ["Potion of Climbing", 6],
  ["Potion of Healing", 9],
  ["Iron Bell Key", 10, true],
  ["Candle of the Deep", 10],
  ["Boots of the Winterlands", 11],
  ["Potion of Healing", 12],
  ["Flame Tongue", 15],
  ["The Naughty List", 15, true]];
Object.assign(ALT, {"Bag of Tricks (Gray)": ["Bag of Tricks (Gray)", "Bag of Tricks, Gray", "Bag of Tricks: Gray", "Gray Bag of Tricks"], "Flame Tongue": ["Flame Tongue", "Flame Tongue Longsword", "Flame Tongue (Longsword)", "Flame Tongue Greatsword"]});
const out = [];
for (const [name, room, story] of LIST) {
  let data = custom[name] ? { name, ...foundry.utils.deepClone(custom[name]) } : await fromPackAny(ALT[name] || [name]);
  if (!data) { out.push(`MISSING ${name}`); continue; }
  delete data._id; data.folder = folder.id; data.name = name;
  data.flags = { ...(data.flags || {}), [MOD]: { adventure: CODE, room, ...(story ? { story: true } : {}) } };
  if (!data.img || !(await fetch('/' + data.img, { method: 'HEAD' })).ok) data.img = 'icons/svg/item-bag.svg';
  const it = await Item.create(data);
  out.push(`${it.name} (room ${room}) ${it.system.rarity || ""}`);
}
out;
