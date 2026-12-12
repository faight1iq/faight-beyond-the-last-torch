// Builds the 5LJW-3 Hall of the Yule Giant treasure items (run in the Foundry console as GM).
// Items are copied from the dnd5e system compendiums by exact name when they exist, otherwise created here.
// Each is flagged {adventure, room} (and story: true for story items) so build_scene.js links it from the room journal.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJW-3", NAME = "5LJW-3: Hall of the Yule Giant";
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
  "Everwarm Mittens": { type: "equipment", img: "icons/equipment/hand/glove-leather-red.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> Red wool mittens from the Kettlemere market, knitted with a pattern of holly. While you wear them your hands never freeze, and you have Advantage on saving throws against extreme cold. A Yule Cat treats a creature wearing them as wearing new clothes.") } } },
  "Yule Candle": { type: "equipment", img: "icons/sundries/lights/candle-lit-yellow.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> A fat red candle ringed with pine. When lit (an action), it burns for 1 hour, sheds Bright Light in a 10-foot radius and Dim Light for 10 feet more, and keeps the area of its light at a comfortable warmth. It can be relit until it has burned for 24 hours in all.") } } },
  "Golden Key": { type: "loot", img: "icons/sundries/misc/key-ornate-gold.webp", system: { type: { value: "treasure" }, rarity: "common", description: { value: P("<em>Story item.</em> A giant's golden key as long as a sword. It opens the locked iron door between the Hall of the Iron Door and the West Crossing.") } } }
};
// [name, room, story]
const LIST = [
  ["Potion of Healing", 2],
  ["Potion of Healing", 6],
  ["Golden Key", 7, true],
  ["Everwarm Mittens", 7],
  ["Gauntlets of Ogre Power", 8],
  ["Belt of Hill Giant Strength", 11],
  ["Ring of Warmth", 12],
  ["Potion of Healing", 12],
  ["Potion of Climbing", 14],
  ["Yule Candle", 14],
  ["Elemental Gem (Blue Sapphire)", 15]];
Object.assign(ALT, {"Elemental Gem (Blue Sapphire)": ["Elemental Gem (Blue Sapphire)", "Elemental Gem, Blue Sapphire", "Elemental Gem: Blue Sapphire", "Elemental Gem"]});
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
