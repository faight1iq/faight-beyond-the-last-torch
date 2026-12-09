// Builds the 5LJS-1 Frozen Vault of the Proud Leaf treasure items (run in the Foundry console as GM).
// Items are copied from the dnd5e system compendiums by exact name when they exist, otherwise created here.
// Each is flagged {adventure, room} (and story: true for story items) so build_scene.js links it from the room journal.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJS-1", NAME = "5LJS-1: Frozen Vault of the Proud Leaf";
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
  "Moon-Touched Sword": { type: "weapon", img: "icons/weapons/swords/sword-guard-blue.webp", system: { type: { value: "martialM", baseItem: "longsword" }, rarity: "common", properties: ["mgc", "ver"],
    damage: { base: { number: 1, denomination: 8, types: ["slashing"] }, versatile: { number: 1, denomination: 10, types: ["slashing"] } },
    description: { value: P("<em>Weapon (longsword), common.</em> A leaf-bladed elven sword. In darkness, the unsheathed blade sheds moonlight: Bright Light in a 15-foot radius and Dim Light for an additional 15 feet.") } } },
  "Instrument of Illusions": { type: "equipment", img: "icons/tools/instruments/lute-gold-brown.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"],
    description: { value: P("<em>Wondrous item (lute), common, requires attunement.</em> Dorrin Copperlay's lute. While you play it, you can make harmless, purely visual illusions appear within 5 feet of the instrument (15 feet if you are a bard): dancing lights, drifting snowflakes, little ghostly figures that move to the tune. They are obviously illusory and end when you stop playing.") } } },
  "The Proud Leaf": { type: "equipment", img: "icons/magic/nature/leaf-glow-maple-orange-purple.webp", system: { type: { value: "trinket" }, rarity: "common", properties: ["mgc"],
    description: { value: P("<em>Story item. Wondrous item, common.</em> A golden leaf the size of a hand, veined with frost that never melts, the heart-relic of the elven House of the Proud Leaf. It sheds Bright Light in a 20-foot radius and Dim Light for a further 20 feet. The vault's Leafguard Sentinels obey whoever holds it: as a Bonus Action you can command a sentinel within 60 feet in Elvish, and it follows your orders. While the Leaf rested on Proudtusk's frost altar it armoured the mammoth; pulled free, it does not.") } } }
};
// [name, room, story]
const LIST = [["Deck of Illusions", 1], ["Instrument of Illusions", 1], ["Potion of Healing", 2], ["Moon-Touched Sword", 4],
  ["Wand of Magic Missiles", 6], ["Potion of Healing", 6], ["Figurine of Wondrous Power (Silver Raven)", 7], ["The Proud Leaf", 7, true],
  ["Potion of Climbing", 9], ["Boots of Speed", 11], ["Potion of Healing", 12]];
Object.assign(ALT, { "Figurine of Wondrous Power (Silver Raven)": ["Figurine of Wondrous Power (Silver Raven)", "Figurine of Wondrous Power, Silver Raven", "Figurine of Wondrous Power: Silver Raven"],
  "Moon-Touched Sword": ["Moon-Touched Sword", "Moon-Touched Longsword", "Moon-Touched Shortsword"] });
const out = [];
for (const [name, room, story] of LIST) {
  let data = custom[name] ? { name, ...foundry.utils.deepClone(custom[name]) } : await fromPackAny(ALT[name] || [name]);
  if (!data) { out.push(`MISSING ${name}`); continue; }
  delete data._id; data.folder = folder.id;
  data.flags = { ...(data.flags || {}), [MOD]: { adventure: CODE, room, ...(story ? { story: true } : {}) } };
  if (!data.img || !(await fetch('/' + data.img, { method: 'HEAD' })).ok) data.img = 'icons/svg/item-bag.svg';
  const it = await Item.create(data);
  out.push(`${it.name} (room ${room}) ${it.system.rarity || ""}`);
}
out;
