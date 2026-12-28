// Builds the 5LKC-1 Vault of the Last Midnight treasure items (run in the Foundry console as GM).
// Items are copied from the dnd5e system compendiums by exact name when they exist, otherwise created here.
// Each is flagged {adventure, room} (and story: true for story items) so build_scene.js links it from its room journal.
const MOD = "faight-beyond-the-last-torch", CODE = "5LKC-1", NAME = "5LKC-1: Vault of the Last Midnight";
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
  "Keymaster's Midnight Key": { type: "loot", img: "icons/sundries/misc/key-ornate-iron-black.webp", system: { type: { value: "treasure" }, description: { value: P("<em>Story item.</em> A black iron key whose bow is a tiny clock face with both hands at twelve. It opens the locked door between the Small Dial (3) and the Great Dial (9), and holding it while turning the lock keeps the Midnight Lock trap from firing.") } } },
  "Minute Glass": { type: "equipment", img: "icons/magic/time/hourglass-tilted-gray.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> A thumb-sized sand timer in a brass frame. Once per Long Rest, when you fail an ability check, you can turn it over and reroll the check. You must use the new roll.") } } },
  "Cuckoo Charm": { type: "equipment", img: "icons/commodities/biological/wing-bird-white.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"], description: { value: P("<em>Wondrous item, common.</em> A carved cuckoo on a cord. As an action you can set it to call out at a time you choose within the next 24 hours. Its call wakes any sleeping creature within 60 feet that you choose, and you always know the exact time while you wear it.") } } }
};
// [name, room, story]
const LIST = [["Potion of Healing", 1], ["Cuckoo Charm", 4], ["Potion of Climbing", 5], ["Gem of Brightness", 7], ["Keymaster's Midnight Key", 8, true], ["Winged Boots", 11], ["Potion of Healing", 11], ["Minute Glass", 12], ["Chime of Opening", 14], ["Lantern of Revealing", 14], ["Potion of Healing", 15]];
const out = [];
for (const [name, room, story] of LIST) {
  let data = custom[name] ? { name, ...foundry.utils.deepClone(custom[name]) } : await fromPack(name);
  if (!data) { out.push(`MISSING ${name}`); continue; }
  data.name = name; delete data._id; data.folder = folder.id;
  data.flags = { ...(data.flags || {}), [MOD]: { adventure: CODE, room, ...(story ? { story: true } : {}) } };
  if (!data.img || !(await fetch('/' + data.img, { method: 'HEAD' })).ok) { out.push(`icon fallback ${name}`); data.img = 'icons/svg/item-bag.svg'; }
  const it = await Item.create(data);
  out.push(`${it.name} (${room}) ${it.system.rarity || ""}`);
}
return out;
