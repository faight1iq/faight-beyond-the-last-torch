// Builds the 5LJW-3 Hall of the Yule Giant monsters (run in the Foundry console as GM).
// Numbers come from BTLT Monster Design (HP, AC, hit, standard damage, alpha damage). Abilities follow claude/monster-design-rules.md:
// no setup, rare reactions that fire most rounds, every charged action has a target.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJW-3", NAME = "5LJW-3: Hall of the Yule Giant";
const ART = `modules/${MOD}/assets/tokens/hall-of-the-yule-giant`;
let folder = game.folders.find(f => f.type === "Actor" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Actor" });
const T = "icons/skills/targeting/crosshair-ringed-gray.webp";
const ICONS = {"Init 10 (Epic Boss)": "icons/svg/clockwork.svg", "Epic Boss Resistance": "icons/magic/defensive/shield-barrier-deflect-teal.webp", "Response": "icons/magic/control/energy-stream-link-white.webp", "Response: Movement": "icons/magic/movement/trail-streak-impact-blue.webp", "Multiattack": "icons/skills/targeting/target-strike-triple-blue.webp", "Disposition: Defender": T, "Icicle Spear": "icons/magic/water/projectile-icecicle-glowing.webp", "Snowball": "icons/magic/water/projectile-ice-shard.webp", "Avalanche Body": "icons/magic/water/projectiles-ice-explosion.webp", "Disposition: Ambusher": T, "Prowl": "icons/creatures/abilities/cougar-pounce-stalk-black.webp", "Claws": "icons/creatures/claws/claw-hooked-curved.webp", "Midwinter Pounce": "icons/creatures/abilities/cougar-pounce-stalk-black.webp", "Disposition: Artillery": T, "Bite": "icons/creatures/abilities/fangs-teeth-bite.webp", "Freezing Breath": "icons/creatures/abilities/dragon-ice-breath-blue.webp", "Disposition: Brute": T, "Greataxe": "icons/weapons/axes/axe-double-engraved-blue.webp", "Hurl Ice Block": "icons/magic/water/barrier-ice-crystal-wall-jagged-blue.webp", "Cleave the Line": "icons/skills/melee/strike-slashes-red.webp", "The Yule Log": "icons/magic/fire/flame-burning-campfire-orange.webp", "Disposition: Host of the Feast": T, "Iron Cleaver": "icons/weapons/axes/axe-broad-black.webp", "Grab for the Larder": "icons/skills/melee/unarmed-punch-fist.webp", "Breath of Midwinter": "icons/magic/water/beam-ice-impact.webp", "Response: Kick": "icons/skills/melee/unarmed-punch-fist.webp"};
const FALLBACK = ["icons/magic/lightning/bolt-strike-blue.webp", "icons/svg/lightning.svg", "icons/svg/skull.svg"];
const iconFor = n => ICONS[n.replace(/\s*\(Recharge[^)]*\)\s*$/, "")];
const rid = () => foundry.utils.randomID();
const P = t => `<p>${t}</p>`;
const uses = r => r ? { max: "1", spent: 0, recovery: [{ period: "recharge", formula: String(r), type: "recoverAll" }] } : {};
const cons = r => r ? { targets: [{ type: "itemUses", target: "", value: "1" }], scaling: { allowed: false } } : undefined;
const act = type => ({ type, value: 1 });
function feat(name, text, activation = "", rech = null) {
  const it = { name, type: "feat", system: { description: { value: P(`<strong><em>${name}.</em></strong> ${text}`) }, type: { value: "monster" }, uses: uses(rech) } };
  if (activation) { const id = rid(); it.system.activities = { [id]: { _id: id, type: "utility", activation: act(activation), name: "", consumption: cons(rech) } }; }
  return it;
}
function attack(name, text, { hit, dice, bonus = "", dtype, range = "melee", reach = 5, rng = null, rech = null, activation = "action", wtype = "natural" }) {
  const id = rid(); const [n, d] = dice.split("d").map(Number);
  return { name, type: "weapon", system: {
    description: { value: P(`<strong><em>${name}.</em></strong> ${text}`) }, type: { value: wtype }, equipped: true, proficient: 1,
    range: range === "melee" ? { reach, units: "ft" } : { value: rng[0], long: rng[1], units: "ft" },
    damage: { base: { number: n, denomination: d, bonus: String(bonus), types: [dtype] } }, uses: uses(rech),
    activities: { [id]: { _id: id, type: "attack", activation: act(activation),
      attack: { flat: true, bonus: String(hit), type: { value: range === "melee" ? "melee" : "ranged", classification: "weapon" } },
      damage: { includeBase: true, parts: [] }, consumption: cons(rech) } } } };
}
function save(name, text, { ability, dc, dice, bonus = "", dtype, onSave = "half", rech = null, activation = "action", tmpl = null }) {
  const id = rid();
  const parts = dice ? [{ number: Number(dice.split("d")[0]), denomination: Number(dice.split("d")[1]), bonus: String(bonus), types: [dtype] }] : [];
  const a = { _id: id, type: "save", activation: act(activation), save: { ability: [ability], dc: { calculation: "", formula: String(dc) } }, damage: { onSave, parts }, consumption: cons(rech) };
  if (tmpl) a.target = { template: tmpl, affects: { type: "creature" } };
  return { name, type: "feat", system: { description: { value: P(`<strong><em>${name}.</em></strong> ${text}`) }, type: { value: "monster" }, uses: uses(rech), activities: { [id]: a } } };
}
const SIZE = { tiny: 0.5, sm: 1, med: 1, lg: 2, huge: 3, grg: 4 };
const HD = { tiny: 4, sm: 6, med: 8, lg: 10, huge: 12, grg: 20 };
function hpf(hp, size, con) {
  const d = HD[size], m = Math.floor((con - 10) / 2), n = Math.max(1, Math.round(hp / (d / 2 + 0.5 + m)));
  const b = hp - Math.floor(n * (d / 2 + 0.5)); return `${n}d${d} ${b >= 0 ? "+" : "-"} ${Math.abs(b)}`;
}
function npc({ name, slug, size, type, cr, ac, hp, speed, burrow = 0, climb = 0, fly = 0, swim = 0, abil, dr = [], di = [], dv = [], ci = [], senses = {}, skills = {}, langs = "", bio, items }) {
  const ab = {}; for (const [k, v] of Object.entries(abil)) ab[k] = { value: v };
  return { name, type: "npc", folder: folder.id, img: `${ART}/${slug}.webp`,
    flags: { [MOD]: { adventure: CODE, role: "monster", slug } },
    system: { abilities: ab,
      attributes: { ac: { flat: ac, calc: "flat" }, hp: { value: hp, max: hp, formula: hpf(hp, size, abil.con) },
        movement: { walk: speed, burrow, climb, fly, swim, hover: fly > 0, units: "ft" }, senses: { units: "ft", ...senses } },
      details: { cr, type: { value: type }, biography: { value: bio } },
      traits: { size, dr: { value: dr }, di: { value: di }, dv: { value: dv }, ci: { value: ci }, languages: { custom: langs } }, skills },
    prototypeToken: { name, alpha: 1, texture: { src: `${ART}/${slug}-token.webp` }, width: SIZE[size], height: SIZE[size],
      actorLink: false, disposition: -1, displayName: 20, displayBars: 20, bar1: { attribute: "attributes.hp" }, sight: { enabled: true, range: 60 } },
    items: items.map(i => ({ ...i, img: iconFor(i.name) || i.img })) };
}

const M = [];
const ROW = (r, pl, dur, hit, dmg, role) => P(`<em>BTLT Monster Design row ${r}: Power Level ${pl}, Durability ${dur}, Hit Pct ${hit}, Dmg Pct ${dmg}. Role: ${role}.</em>`);
// ---- Snowman Sentry (defender; PL 8, Dur 4) ----
M.push(npc({ "name": "Snowman Sentry", "slug": "snowman-sentry", "size": "lg", "type": "construct", "cr": 8, "ac": 16, "hp": 143, "speed": 20, "abil": {"str": 18, "dex": 8, "con": 16, "int": 3, "wis": 10, "cha": 1}, "di": ["cold", "poison", "psychic"], "dv": ["fire"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "", bio: P("A hulking snowman packed hard as ice and armored in icy plates, animated by the jarl's winter magic to guard his halls. It plants itself in doorways.") + ROW(106, 8, 4, 45, 20, "defender"),
  items: [
    feat("Disposition: Defender", "The sentry plants itself in a doorway or beside the creature it guards and does not move unless it must."),
    attack("Icicle Spear", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 16 (3d8 + 3) Piercing damage.", {"hit": 8, "dice": "3d8", "bonus": 3, "dtype": "piercing", "reach": 10}),
    attack("Snowball", "<em>Ranged Attack Roll:</em> +8, range 60/120 ft. <em>Hit:</em> 16 (3d8 + 3) Cold damage.", {"hit": 8, "dice": "3d8", "bonus": 3, "dtype": "cold", "range": "ranged", "rng": [60, 120]}),
    save("Avalanche Body (Recharge 5\u20136)", "The sentry bursts outward in packed snow. Each creature within 10 feet of it makes a DC 14 Strength saving throw. <em>Failure:</em> 32 (5d8 + 10) Cold damage, and the target has the Restrained condition. It repeats the save at the end of each of its turns, ending the condition on a success. <em>Success:</em> Half damage only.", {"ability": "str", "dc": 14, "dice": "5d8", "bonus": 10, "dtype": "cold", "onSave": "half", "rech": 5})
  ] }));
// ---- Yule Cat (ambusher; PL 9, Dur 5) ----
M.push(npc({ "name": "Yule Cat", "slug": "yule-cat", "size": "lg", "type": "monstrosity", "cr": 9, "ac": 18, "hp": 200, "speed": 50, "climb": 30, "abil": {"str": 20, "dex": 18, "con": 16, "int": 6, "wis": 14, "cha": 8}, "dr": ["cold"], "senses": {"darkvision": 120}, "skills": {"ste": {"value": 2}, "prc": {"value": 1}}, "langs": "", bio: P("The monstrous black Yule Cat of the old tales, which stalks the snow on midwinter night and eats anyone who got no new clothes for Yule. The jarl keeps it as a pet.") + ROW(107, 9, 5, 55, 30, "ambusher"),
  items: [
    feat("Disposition: Ambusher", "The cat pounces on whoever is at the back of the party, then slinks away to pounce again."),
    feat("Prowl", "The cat moves up to 20 feet. This movement doesn't provoke Opportunity Attacks.", "bonus"),
    attack("Claws", "<em>Melee Attack Roll:</em> +10, reach 5 ft. <em>Hit:</em> 25 (3d10 + 9) Slashing damage.", {"hit": 10, "dice": "3d10", "bonus": 9, "dtype": "slashing", "reach": 5}),
    attack("Midwinter Pounce (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +10, reach 5 ft. <em>Hit:</em> 50 (7d10 + 12) Piercing damage. Before the attack, the cat can move up to 20 feet straight toward the target. On a hit, the target has the Prone condition.", {"hit": 10, "dice": "7d10", "bonus": 12, "dtype": "piercing", "reach": 5, "rech": 5})
  ] }));
// ---- Winter Wolf (artillery; PL 10, Dur 6) ----
M.push(npc({ "name": "Winter Wolf", "slug": "winter-wolf", "size": "lg", "type": "monstrosity", "cr": 10, "ac": 20, "hp": 270, "speed": 50, "abil": {"str": 18, "dex": 14, "con": 16, "int": 7, "wis": 12, "cha": 8}, "di": ["cold"], "senses": {"darkvision": 60}, "langs": "Giant, Winter Wolf", bio: P("A great white wolf from the jarl's kennels whose breath is a blast of freezing wind. Winter wolves are cunning and speak Giant; they hate the cat.") + ROW(108, 10, 6, 55, 25, "artillery"),
  items: [
    feat("Disposition: Artillery", "The wolf hangs back and breathes on as many enemies as it can catch, and bites only those who reach it."),
    attack("Bite", "<em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 23 (3d10 + 7) Piercing damage.", {"hit": 11, "dice": "3d10", "bonus": 7, "dtype": "piercing", "reach": 5}),
    save("Freezing Breath (Recharge 5\u20136)", "The wolf exhales a 45-foot Cone of freezing wind. Each creature in it makes a DC 15 Constitution saving throw. <em>Failure:</em> 46 (6d10 + 13) Cold damage, and the target gains 1 Exhaustion level. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 15, "dice": "6d10", "bonus": 13, "dtype": "cold", "onSave": "half", "rech": 5, "tmpl": {"type": "cone", "size": "45", "units": "ft"}})
  ] }));
// ---- Frost Giant Reaver (brute; PL 11, Dur 9) ----
M.push(npc({ "name": "Frost Giant Reaver", "slug": "frost-giant-reaver", "size": "huge", "type": "giant", "cr": 11, "ac": 20, "hp": 450, "speed": 40, "abil": {"str": 25, "dex": 9, "con": 21, "int": 9, "wis": 10, "cha": 12}, "di": ["cold"], "senses": {}, "langs": "Giant", bio: P("One of the Yule Giant's huscarls, in iron and wolf fur with a greataxe rimed in frost. Reavers are proud: they will take a challenge to single combat.") + ROW(109, 11, 9, 40, 33, "brute"),
  items: [
    feat("Disposition: Brute", "The reaver strides into the thick of the party and cleaves at whoever stands closest."),
    feat("Multiattack", "The reaver makes two attacks, using Greataxe or Hurl Ice Block in any combination."),
    attack("Greataxe", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 32 (4d12 + 6) Slashing damage.", {"hit": 8, "dice": "4d12", "bonus": 6, "dtype": "slashing", "reach": 10}),
    attack("Hurl Ice Block", "<em>Ranged Attack Roll:</em> +8, range 60/240 ft. <em>Hit:</em> 32 (4d10 + 10) Bludgeoning damage.", {"hit": 8, "dice": "4d10", "bonus": 10, "dtype": "bludgeoning", "range": "ranged", "rng": [60, 240]}),
    save("Cleave the Line (Recharge 5\u20136)", "The reaver swings its axe in a full circle. Each creature within 10 feet of it makes a DC 17 Dexterity saving throw. <em>Failure:</em> 64 (7d12 + 19) Slashing damage, and the target has the Prone condition. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 17, "dice": "7d12", "bonus": 19, "dtype": "slashing", "onSave": "half", "rech": 5})
  ] }));
// ---- Jarl Hrimgrim, the Yule Giant (Epic Boss; PL 12, Dur 12) ----
M.push(npc({ "name": "Jarl Hrimgrim, the Yule Giant", "slug": "jarl-hrimgrim", "size": "huge", "type": "giant", "cr": 12, "ac": 20, "hp": 660, "speed": 40, "abil": {"str": 27, "dex": 10, "con": 23, "int": 12, "wis": 14, "cha": 16}, "di": ["cold"], "senses": {"darkvision": 60}, "langs": "Common, Giant", bio: P("A frost giant jarl who holds a great feast every Yule and stocks his larder with travelers. The great Yule Log burning in his hearth keeps him strong through midwinter. He loves a boast, a riddle and a drinking contest, and he keeps the old guest-right: anyone who shares his bread unharmed is his guest until dawn.") + ROW(110, 12, 12, 55, 35, "Epic Boss"),
  items: [
    feat("Init 10 (Epic Boss)", "Hrimgrim never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While the Yule Log burns in his hearth, if Hrimgrim fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, Hrimgrim takes one Response (one only, not one per enemy). Each Response other than Movement deals 18 (4d8) damage, half a standard hit, to its target."),
    feat("Response: Movement", "Hrimgrim moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("The Yule Log", "A creature within 5 feet of the great hearth can take an action to scatter the burning Yule Log (DC 16 Strength (Athletics) check; on a failure the fire deals 11 (2d10) Fire damage). When the Log is scattered, Hrimgrim loses Epic Boss Resistance."),
    feat("Disposition: Host of the Feast", "Hrimgrim fights to keep enemies away from his hearth and his table, and goes first for anyone who insults his feast."),
    attack("Iron Cleaver", "<em>Melee Attack Roll:</em> +12, reach 15 ft. <em>Hit:</em> 37 (4d12 + 11) Slashing damage.", {"hit": 12, "dice": "4d12", "bonus": 11, "dtype": "slashing", "reach": 15}),
    attack("Grab for the Larder", "<em>Melee Attack Roll:</em> +12, reach 15 ft. <em>Hit:</em> 37 (5d10 + 10) Bludgeoning damage. The target has the Grappled condition (escape DC 19).", {"hit": 12, "dice": "5d10", "bonus": 10, "dtype": "bludgeoning", "reach": 15}),
    save("Breath of Midwinter (Recharge 5\u20136)", "Hrimgrim breathes a 60-foot Line of freezing wind 10 feet wide. Each creature in it makes a DC 19 Constitution saving throw. <em>Failure:</em> 74 (9d12 + 16) Cold damage, and the target has the Restrained condition. It repeats the save at the end of each of its turns, ending the condition on a success. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 19, "dice": "9d12", "bonus": 16, "dtype": "cold", "onSave": "half", "rech": 5, "tmpl": {"type": "rect", "size": "60", "width": "10", "units": "ft"}}),
    save("Response: Kick", "Hrimgrim kicks one creature within 10 feet of him. The target makes a DC 19 Strength saving throw. <em>Failure:</em> 18 (3d8 + 5) Bludgeoning damage, and the target is pushed 15 feet away. <em>Success:</em> No effect.", {"ability": "str", "dc": 19, "dice": "3d8", "bonus": 5, "dtype": "bludgeoning", "onSave": "none", "activation": "special"})
  ] }));
const exists = async p => p && (await fetch("/" + p, { method: "HEAD" })).ok;
let fb = "icons/svg/skull.svg"; for (const s of FALLBACK) if (await exists(s)) { fb = s; break; }
for (const m of M) for (const it of m.items) if (!(await exists(it.img))) it.img = fb;
const made = [];
for (const data of M) {
  const old = game.actors.find(a => a.getFlag(MOD, "slug") === data.flags[MOD].slug);
  if (old) await old.delete();
  const a = await Actor.create(data);
  made.push(`${a.name}: HP ${a.system.attributes.hp.max} AC ${a.system.attributes.ac.value} items ${a.items.size}`);
}
console.log(made.join("\n"));
