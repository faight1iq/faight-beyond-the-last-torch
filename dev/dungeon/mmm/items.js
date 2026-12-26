// Builds the 5LK5-1 The Haunting of Marrowley Manor treasure items (run in the Foundry console as GM).
// Items are copied from the dnd5e system compendiums by exact name when they exist, otherwise created here.
// Each is flagged {adventure, floor, room} (and story: true for story items) so build_scene.js links it from its floor's room journal.
const MOD = "faight-beyond-the-last-torch", CODE = "5LK5-1", NAME = "5LK5-1: The Haunting of Marrowley Manor";
let folder = game.folders.find(f => f.type === "Item" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Item" });
for (const i of game.items.filter(i => i.getFlag(MOD, "adventure") === CODE)) await i.delete();
const packs = game.packs.filter(p => p.documentName === "Item" && p.metadata.packageName === "dnd5e");
async function fromPack(name) {
  for (const p of packs) { const e = (await p.getIndex()).find(x => x.name === name); if (e) return (await p.getDocument(e._id)).toObject(); }
  return null;
}
const P = t => `<p>${t}</p>`;
const custom = {
  "Candle of the Deep": { type: "equipment", img: "icons/sundries/lights/candle-unlit-white.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> A thick black counting-house candle. Its flame cannot be put out by water or wind; it burns for 1 hour (Bright Light 5 feet, Dim Light 5 feet more) and works underwater.") } } },
  "Marrowley's Pocket Watch": { type: "equipment", img: "icons/tools/navigation/watch-pocket-gold.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> A gold pocket watch stopped at a quarter to midnight. Once per Long Rest, when you roll Initiative, you can reroll it and use either result.") } } },
  "Silas Grubb's Vault Key": { type: "loot", img: "icons/sundries/misc/key-ornate-iron-black.webp", system: { type: { value: "treasure" }, description: { value: P("<em>Story item.</em> A heavy black iron key that hung on Silas Grubb's chain. It opens the vault door in the Wine Cellar (B1).") } } }
};
// [name, floor, room, story]
const LIST = [["Bag of Holding", "ground", 1], ["Potion of Healing", "ground", 2], ["Candle of the Deep", "ground", 3], ["Cloak of Protection", "upper", 4], ["Marrowley's Pocket Watch", "upper", 4], ["Potion of Healing", "attic", 1], ["Wand of Web", "attic", 2], ["Silas Grubb's Vault Key", "attic", 2, true], ["Potion of Climbing", "attic", 3], ["Potion of Healing", "basement", 1], ["Ring of Spell Storing", "basement", 2]];
const out = [];
for (const [name, floor, room, story] of LIST) {
  let data = custom[name] ? { name, ...foundry.utils.deepClone(custom[name]) } : await fromPack(name);
  if (!data && name === "Moon-Touched Sword") {   // not in this install: a longsword made Moon-Touched
    data = await fromPack("Longsword");
    if (data) { data.name = name; data.system.rarity = "common"; data.system.properties = [...new Set([...(data.system.properties || []), "mgc"])];
      data.system.description.value = P("<em>Weapon (longsword), common.</em> In darkness, the unsheathed blade of this sword sheds moonlight, creating Bright Light in a 15-foot radius and Dim Light for an additional 15 feet. A Crown officer's sword, taken as a trophy and hung on the armory rack.") + (data.system.description.value || ""); }
  }
  if (!data) { out.push(`MISSING ${name}`); continue; }
  delete data._id; data.folder = folder.id;
  data.flags = { ...(data.flags || {}), [MOD]: { adventure: CODE, floor, room, ...(story ? { story: true } : {}) } };
  if (!data.img || !(await fetch('/' + data.img, { method: 'HEAD' })).ok) { out.push(`icon fallback ${name}`); data.img = 'icons/svg/item-bag.svg'; }
  const it = await Item.create(data);
  out.push(`${it.name} (${floor} ${room}) ${it.system.rarity || ""}`);
}
return out;
