// Builds the 5LJW-1 The Toymaker's Undercroft treasure items (run in the Foundry console as GM).
// Items are copied from the dnd5e system compendiums by exact name when they exist, otherwise created here.
// Each is flagged {adventure, room} (and story: true for story items) so build_scene.js links it from the room journal.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJW-1", NAME = "5LJW-1: The Toymaker's Undercroft";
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
  "Moon-Touched Sword": { type: "weapon", img: "icons/weapons/swords/sword-guard-blue.webp", system: { type: { value: "martialM", baseItem: "scimitar" }, rarity: "common", properties: ["mgc", "fin", "lgt"],
    damage: { base: { number: 1, denomination: 6, types: ["slashing"] } },
    description: { value: P("<em>Weapon (scimitar), common.</em> A nutcracker soldier's curved sabre, its guard painted red and gold. In darkness, the unsheathed blade sheds moonlight: Bright Light in a 15-foot radius and Dim Light for an additional 15 feet.") } } },
  "Clockwork Amulet": { type: "equipment", img: "icons/equipment/neck/amulet-round-engraved-gold.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> Master Gilderwick's watch-chain amulet, a tiny brass clockwork that ticks when held to the ear. When you make an attack roll while wearing it, you can forgo rolling the d20 to get a 10 on the die. Once used, this property can't be used again until the next dawn.") } } },
  "Candy-Cane Key": { type: "loot", img: "icons/sundries/misc/key-ornate-iron-red.webp", system: { type: { value: "treasure" }, rarity: "common", description: { value: P("<em>Story item.</em> A candy-cane key as long as a forearm, striped red and white and hard as iron. It opens the locked door between the Gingerbread Kitchen and the Toymaker's Study.") } } }
};
// [name, room, story]
const LIST = [
  ["Potion of Healing", 1],
  ["Moon-Touched Sword", 3],
  ["Potion of Climbing", 5],
  ["Wand of Web", 5],
  ["Potion of Healing", 6],
  ["Bag of Holding", 6],
  ["Cloak of Protection", 7],
  ["Clockwork Amulet", 8],
  ["Potion of Healing", 10],
  ["Ring of Spell Storing", 13],
  ["Candy-Cane Key", 14, true]];
Object.assign(ALT, {"Moon-Touched Sword": ["Moon-Touched Sword", "Moon-Touched Longsword", "Moon-Touched Shortsword"]});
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
