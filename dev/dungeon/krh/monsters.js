// Builds the 5LJW-2 Krampus Hollow monsters (run in the Foundry console as GM).
// Numbers come from BTLT Monster Design (HP, AC, hit, standard damage, alpha damage). Abilities follow claude/monster-design-rules.md:
// Damage cut by 30% on 2026-12-28 (John); every roll is about half dice, half flat bonus.
// no setup, rare reactions that fire most rounds, every charged action has a target.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJW-2", NAME = "5LJW-2: Krampus Hollow";
const ART = `modules/${MOD}/assets/tokens/krampus-hollow`;
let folder = game.folders.find(f => f.type === "Actor" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Actor" });
const T = "icons/skills/targeting/crosshair-ringed-gray.webp";
const ICONS = {"Init 10 (Epic Boss)": "icons/svg/clockwork.svg", "Epic Boss Resistance": "icons/magic/defensive/shield-barrier-deflect-teal.webp", "Response": "icons/magic/control/energy-stream-link-white.webp", "Response: Movement": "icons/magic/movement/trail-streak-impact-blue.webp", "Multiattack": "icons/skills/targeting/target-strike-triple-blue.webp", "Disposition: Swarm": T, "Burning Claws": "icons/creatures/claws/claw-hooked-curved.webp", "Hurl Coal": "icons/magic/fire/projectile-fireball-orange-yellow.webp", "Soot Spray": "icons/magic/fire/flame-burning-skeleton-explosion.webp", "Ember Burst": "icons/magic/fire/explosion-embers-orange.webp", "Disposition: Controller": T, "Thicket Stride": "icons/magic/nature/root-vine-entangled-hand.webp", "Switch Lash": "icons/magic/nature/root-vine-barrier-wall-brown.webp", "Tangling Switches": "icons/magic/nature/root-vine-entangle-foot-green.webp", "Disposition: Skirmisher": T, "Bound Away": "icons/skills/movement/figure-running-gray.webp", "Bite": "icons/creatures/abilities/fangs-teeth-bite.webp", "Chain Flail": "icons/magic/control/debuff-chains-ropes-blue.webp", "Disposition: Brute": T, "Switch-Club": "icons/weapons/clubs/club-banded-brown.webp", "Into the Sack": "icons/containers/bags/sack-simple-leather-brown.webp", "The Naughty List": "icons/sundries/books/book-red-exclamation.webp", "Disposition: Punisher": T, "Birch Switches": "icons/magic/nature/root-vine-barrier-wall-brown.webp", "Chains": "icons/magic/control/debuff-chains-ropes-blue.webp", "Yule Terror": "icons/magic/control/fear-fright-shadow-monster-purple.webp", "Response: Lash": "icons/magic/nature/root-vine-barrier-wall-brown.webp"};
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
      // includeBase false: dnd5e adds the ability modifier to base weapon damage, on top of the sheet's number (found 2026-12-28).
      damage: { includeBase: false, parts: [{ number: n, denomination: d, bonus: String(bonus), types: [dtype] }] }, consumption: cons(rech) } } } };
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
// ---- Coal Imp (swarm; PL 8, Dur 3) ----
M.push(npc({ "name": "Coal Imp", "slug": "coal-imp", "size": "sm", "type": "fiend", "cr": 8, "ac": 15, "hp": 107, "speed": 20, "fly": 40, "abil": {"str": 8, "dex": 17, "con": 13, "int": 10, "wis": 10, "cha": 12}, "di": ["fire", "poison"], "ci": ["poisoned"], "senses": {"darkvision": 120}, "langs": "Infernal, Common", bio: P("A soot-black imp that Krampus feeds on the coal of naughty stockings. Imps mob in flocks, pelt intruders with burning coal and cackle at every miss.") + ROW(101, 8, 3, 60, 10, "swarm"),
  items: [
    feat("Disposition: Swarm", "The imps fly above reach and all pelt the same target, the one carrying the brightest light."),
    attack("Burning Claws", "<em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 8 (1d8 + 4) Fire damage.", {"hit": 11, "dice": "1d8", "bonus": 4, "dtype": "fire", "reach": 5}),
    attack("Hurl Coal", "<em>Ranged Attack Roll:</em> +11, range 60/120 ft. <em>Hit:</em> 8 (1d8 + 4) Fire damage.", {"hit": 11, "dice": "1d8", "bonus": 4, "dtype": "fire", "range": "ranged", "rng": [60, 120]}),
    save("Soot Spray (Recharge 5\u20136)", "The imp blows a 15-foot Cone of burning soot. Each creature in it makes a DC 14 Dexterity saving throw. <em>Failure:</em> 16 (2d6 + 9) Fire damage, and the target has the Blinded condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 14, "dice": "2d6", "bonus": 9, "dtype": "fire", "onSave": "half", "rech": 5, "tmpl": {"type": "cone", "size": "15", "units": "ft"}}),
    save("Ember Burst", "When the imp dies, it bursts into embers. Each creature within 5 feet of it makes a DC 14 Dexterity saving throw. <em>Failure:</em> 4 (1d4 + 2) Fire damage. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 14, "dice": "1d4", "bonus": 2, "dtype": "fire", "onSave": "half", "activation": "special"})
  ] }));
// ---- Birch Switch Blight (controller; PL 9, Dur 6) ----
M.push(npc({ "name": "Birch Switch Blight", "slug": "birch-switch-blight", "size": "med", "type": "plant", "cr": 9, "ac": 19, "hp": 240, "speed": 30, "abil": {"str": 18, "dex": 12, "con": 16, "int": 4, "wis": 10, "cha": 3}, "dr": ["bludgeoning", "piercing"], "dv": ["fire"], "ci": ["blinded", "deafened", "exhaustion"], "senses": {"blindsight": 60}, "langs": "", bio: P("A bundle of Krampus's birch switches grown into a walking thicket of whip-thin branches, bound with rusted chain and red ribbon.") + ROW(102, 9, 6, 45, 14, "controller"),
  items: [
    feat("Disposition: Controller", "The blight lashes the fastest enemy, binds it, and holds it for its allies."),
    feat("Thicket Stride", "The blight moves up to 15 feet. Difficult terrain doesn't cost it extra movement.", "bonus"),
    attack("Switch Lash", "<em>Melee Attack Roll:</em> +8, reach 15 ft. <em>Hit:</em> 12 (2d6 + 5) Slashing damage.", {"hit": 8, "dice": "2d6", "bonus": 5, "dtype": "slashing", "reach": 15}),
    save("Tangling Switches (Recharge 5\u20136)", "The blight wraps one creature within 15 feet in lashing switches. The target makes a DC 14 Strength saving throw. <em>Failure:</em> 24 (3d8 + 11) Slashing damage, and the target has the Restrained condition. It repeats the save at the end of each of its turns, ending the condition on a success. <em>Success:</em> Half damage only.", {"ability": "str", "dc": 14, "dice": "3d8", "bonus": 11, "dtype": "slashing", "onSave": "half", "rech": 5})
  ] }));
// ---- Chain Hound (skirmisher; PL 10, Dur 5) ----
M.push(npc({ "name": "Chain Hound", "slug": "chain-hound", "size": "med", "type": "fiend", "cr": 10, "ac": 19, "hp": 225, "speed": 50, "abil": {"str": 18, "dex": 18, "con": 16, "int": 6, "wis": 14, "cha": 6}, "di": ["fire", "cold"], "senses": {"darkvision": 120}, "langs": "understands Infernal but can't speak", bio: P("One of Krampus's black hounds, horned like a goat and wrapped in rusted chain and sleigh bells that it swings like a flail. The bells give it away; nothing else does.") + ROW(103, 10, 5, 55, 21, "skirmisher"),
  items: [
    feat("Disposition: Skirmisher", "The hound darts in, bites or lashes, and bounds away before it can be surrounded."),
    feat("Bound Away", "The hound takes the Disengage action and moves up to 20 feet.", "bonus"),
    attack("Bite", "<em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 19 (2d8 + 10) Piercing damage.", {"hit": 11, "dice": "2d8", "bonus": 10, "dtype": "piercing", "reach": 5}),
    attack("Chain Flail (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +11, reach 15 ft. <em>Hit:</em> 38 (4d8 + 20) Bludgeoning damage. The target is pulled up to 10 feet toward the hound and has the Prone condition.", {"hit": 11, "dice": "4d8", "bonus": 20, "dtype": "bludgeoning", "reach": 15, "rech": 5})
  ] }));
// ---- Belsnickel (brute; PL 11, Dur 9) ----
M.push(npc({ "name": "Belsnickel", "slug": "belsnickel", "size": "lg", "type": "fey", "cr": 11, "ac": 20, "hp": 450, "speed": 40, "abil": {"str": 22, "dex": 10, "con": 20, "int": 10, "wis": 12, "cha": 10}, "dr": ["cold"], "senses": {"darkvision": 60}, "langs": "Common, Sylvan", bio: P("Krampus's fur-clad enforcer, a huge soot-faced man-beast who carries the sack. He is gruff rather than cruel, and he can be bribed with sweets and a good story.") + ROW(104, 11, 9, 40, 23, "brute"),
  items: [
    feat("Disposition: Brute", "Belsnickel wades at the biggest enemy, swinging his club, and sacks the smallest one he can reach."),
    feat("Multiattack", "Belsnickel makes two Switch-Club attacks."),
    attack("Switch-Club", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 23 (2d10 + 12) Bludgeoning damage.", {"hit": 8, "dice": "2d10", "bonus": 12, "dtype": "bludgeoning", "reach": 10}),
    attack("Into the Sack (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 46 (6d6 + 25) Bludgeoning damage. If the target is Medium or smaller, it is stuffed into the sack: it has the Grappled condition (escape DC 17) and the Blinded condition while Grappled this way. Belsnickel can sack one creature at a time.", {"hit": 8, "dice": "6d6", "bonus": 25, "dtype": "bludgeoning", "reach": 10, "rech": 5})
  ] }));
// ---- Krampus (Epic Boss; PL 12, Dur 12) ----
M.push(npc({ "name": "Krampus", "slug": "krampus", "size": "lg", "type": "fiend", "cr": 12, "ac": 20, "hp": 660, "speed": 40, "climb": 30, "abil": {"str": 24, "dex": 16, "con": 20, "int": 16, "wis": 16, "cha": 20}, "di": ["fire", "cold", "poison"], "ci": ["poisoned"], "senses": {"darkvision": 120, "truesight": 30}, "langs": "Common, Infernal, Sylvan", bio: P("The horned Yule demon who punishes the wicked. Every year he copies the Naughty List and comes for the names on it. The List on his lectern is the source of his power. He wants fear and obedience, he hates being laughed at, and he respects anyone who stands up to him without flinching.") + ROW(105, 12, 12, 60, 25, "Epic Boss"),
  items: [
    feat("Init 10 (Epic Boss)", "Krampus never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While the Naughty List is whole, if Krampus fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, Krampus takes one Response (one only, not one per enemy). Each Response other than Movement deals 13 (2d6 + 6) damage, half a standard hit, to its target."),
    feat("Response: Movement", "Krampus moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("The Naughty List", "A creature within 5 feet of the iron lectern can take an action to tear or burn the Naughty List (no check). When it is destroyed, Krampus loses Epic Boss Resistance."),
    feat("Disposition: Punisher", "Krampus goes for whoever has dealt him the most damage, and for anyone who touches the Naughty List."),
    attack("Birch Switches", "<em>Melee Attack Roll:</em> +13, reach 10 ft. <em>Hit:</em> 26 (4d6 + 12) Slashing damage.", {"hit": 13, "dice": "4d6", "bonus": 12, "dtype": "slashing", "reach": 10}),
    attack("Chains", "<em>Melee Attack Roll:</em> +13, reach 15 ft. <em>Hit:</em> 26 (4d6 + 12) Bludgeoning damage. The target has the Grappled condition (escape DC 19).", {"hit": 13, "dice": "4d6", "bonus": 12, "dtype": "bludgeoning", "reach": 15}),
    save("Yule Terror (Recharge 5\u20136)", "Krampus lets out a bleating roar and rattles his chains. Each creature within 45 feet of him makes a DC 19 Wisdom saving throw. <em>Failure:</em> 52 (8d6 + 24) Psychic damage, and the target has the Frightened condition. It repeats the save at the end of each of its turns, ending the condition on a success. <em>Success:</em> Half damage only.", {"ability": "wis", "dc": 19, "dice": "8d6", "bonus": 24, "dtype": "psychic", "onSave": "half", "rech": 5}),
    save("Response: Lash", "Krampus moves up to 10 feet and lashes his switches. One creature within 15 feet of him makes a DC 19 Dexterity saving throw. <em>Failure:</em> 13 (2d6 + 6) Slashing damage, and the target is pulled up to 10 feet toward Krampus. <em>Success:</em> No effect.", {"ability": "dex", "dc": 19, "dice": "2d6", "bonus": 6, "dtype": "slashing", "onSave": "none", "activation": "special"})
  ] }));
const exists = async p => p && (await fetch("/" + p, { method: "HEAD" })).ok;
let fb = "icons/svg/skull.svg"; for (const s of FALLBACK) if (await exists(s)) { fb = s; break; }
for (const m of M) for (const it of m.items) if (!(await exists(it.img))) it.img = fb;
const made = [];
for (const data of M) {
  const old = game.actors.find(a => a.getFlag(MOD, "slug") === data.flags[MOD].slug);
  // Rebuild in place, so placed tokens and journal links keep working.
  let a = old;
  if (old) {
    const { items, ...rest } = data;
    await old.deleteEmbeddedDocuments("Item", old.items.map(i => i.id));
    await old.update(rest);
    await old.createEmbeddedDocuments("Item", items);
  } else a = await Actor.create(data);
  made.push(`${a.name}: HP ${a.system.attributes.hp.max} AC ${a.system.attributes.ac.value} items ${a.items.size}`);
}
console.log(made.join("\n"));
