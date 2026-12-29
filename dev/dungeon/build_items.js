// Makes a dungeon's treasure in the world from <key>/treasure.json (rolled by treasure.py). Run in the Foundry console as GM, before build_scene.js:
//   await run({ key: "vlm", code: "5LKC-1", name: "Vault of the Last Midnight" })
// Compendium items by exact name (2024 equipment first), our own Wonders from treasure_tables.json, scrolls made from the real spell.
// treasure.json "story": [{name, room, floor?, type?, img, text}] adds keys and other story items; they don't count against the economy.
// Every item is flagged {adventure, room, floor?, story?}, so build_scene.js links it from its room journal.
if (!cfg?.key || !cfg?.code || !cfg?.name) throw new Error("build_items.js needs cfg.key, cfg.code and cfg.name");
const MOD = cfg.mod || "faight-beyond-the-last-torch", CODE = cfg.code, NAME = `${cfg.code}: ${cfg.name}`;
const get = async f => { const r = await fetch(`/modules/${MOD}/dev/dungeon/${f}?${Date.now()}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
const roll = await get(`${cfg.key}/treasure.json`), T = await get("treasure_tables.json");
if (roll.code !== CODE) throw new Error(`treasure.json is for ${roll.code}, not ${CODE}`);
const first = ["dnd5e.equipment24", "dnd5e.items"].map(id => game.packs.get(id)).filter(Boolean);
const spellPacks = ["dnd5e.spells24", "dnd5e.spells"].map(id => game.packs.get(id)).filter(Boolean);
const find = async (packs, name) => { for (const p of packs) { const e = (await p.getIndex()).find(x => x.name === name); if (e) return p.getDocument(e._id); } return null; };
const custom = (w, rarity) => ({ type: w.type || (rarity ? "equipment" : "loot"), img: w.img, system: {
  type: { value: rarity ? "trinket" : "treasure" }, ...(rarity ? { rarity, properties: ["mgc"] } : {}),
  description: { value: `<p><em>${rarity ? `Wondrous item, ${rarity}.` : "Story item."}</em> ${w.text}</p>` } } });
// Build everything first; nothing in the world changes if a name is missing.
const made = [], missing = [];
for (const it of [...roll.items, ...(roll.story || []).map(s => ({ ...s, isStory: true }))]) {
  let data = null; const w = T.wonders.find(x => x.name === it.name);
  if (it.isStory) data = custom(it, null);
  else if (w) data = custom(w, it.rarity);
  else if (it.spell) {
    const sp = await find(spellPacks, it.spell);
    const s = sp && await CONFIG.Item.documentClass.createScrollFromSpell(sp.toObject(), {}, { dialog: false, explanation: "reference" });
    data = s?.toObject();
  } else data = (await find(first, it.name))?.toObject();
  if (!data) { missing.push(it.name); continue; }
  delete data._id; data.name = it.name;
  if (data.system) data.system.container = null;
  data.flags = { ...(data.flags || {}), [MOD]: { adventure: CODE, room: it.room, ...(it.floor ? { floor: it.floor } : {}), ...(it.isStory ? { story: true } : {}) } };
  made.push(data);
}
if (missing.length) throw new Error(`Not found: ${missing.join(", ")}`);
const folder = game.folders.find(f => f.type === "Item" && f.name === NAME) ?? await Folder.create({ name: NAME, type: "Item" });
const old = game.items.filter(i => i.getFlag(MOD, "adventure") === CODE).map(i => i.id);
if (old.length) await Item.deleteDocuments(old);
const notes = [];
for (const d of made) { d.folder = folder.id; if (!d.img || !(await fetch("/" + d.img, { method: "HEAD" })).ok) { notes.push(`icon fallback ${d.name}`); d.img = "icons/svg/item-bag.svg"; } }
const docs = await Item.createDocuments(made);
return [...docs.map(i => `${i.name} (${i.getFlag(MOD, "room")}) ${i.system.rarity || "story"}`), ...notes];
