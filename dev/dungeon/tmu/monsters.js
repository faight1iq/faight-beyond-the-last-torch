// Builds the 5LJW-1 The Toymaker's Undercroft monsters (run in the Foundry console as GM).
// Numbers come from BTLT Monster Design (HP, AC, hit, standard damage, alpha damage). Abilities follow claude/monster-design-rules.md:
// no setup, rare reactions that fire most rounds, every charged action has a target.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJW-1", NAME = "5LJW-1: The Toymaker's Undercroft";
const ART = `modules/${MOD}/assets/tokens/the-toymakers-undercroft`;
let folder = game.folders.find(f => f.type === "Actor" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Actor" });
const T = "icons/skills/targeting/crosshair-ringed-gray.webp";
const ICONS = {"Init 10 (Epic Boss)": "icons/svg/clockwork.svg", "Epic Boss Resistance": "icons/magic/defensive/shield-barrier-deflect-teal.webp", "Response": "icons/magic/control/energy-stream-link-white.webp", "Response: Movement": "icons/magic/movement/trail-streak-impact-blue.webp", "Multiattack": "icons/skills/targeting/target-strike-triple-blue.webp", "Disposition: Rank and File": T, "Bayonet": "icons/skills/melee/strike-sword-slashing-red.webp", "Toy Musket": "icons/skills/targeting/crosshair-pointed-orange.webp", "Powder Volley": "icons/magic/fire/explosion-embers-orange.webp", "Disposition: Ambusher": T, "Spring Leap": "icons/creatures/mammals/deer-movement-leap-green.webp", "Snapping Head": "icons/skills/melee/unarmed-punch-fist.webp", "Pop Goes the Jack": "icons/magic/control/silhouette-fall-slip-prone.webp", "Disposition: Duelist": T, "Blade Skirt": "icons/skills/melee/strike-slashes-red.webp", "Music Box Pirouette": "icons/magic/control/hypnosis-mesmerism-swirl.webp", "Pirouette Away": "icons/magic/defensive/illusion-evasion-echo-purple.webp", "Disposition: Brute": T, "Slam": "icons/skills/melee/unarmed-punch-fist.webp", "Crushing Hug": "icons/magic/control/debuff-chains-ropes-blue.webp", "Crumb Burst": "icons/magic/earth/explosion-lava-stone-orange.webp", "The Great Mainspring": "icons/svg/clockwork.svg", "Disposition: Tyrant": T, "Sabre": "icons/skills/melee/strike-sword-slashing-red.webp", "Nutcracker Jaw": "icons/creatures/abilities/fangs-teeth-bite.webp", "Crack the Shell": "icons/skills/wounds/bone-broken-marrow-red.webp", "Response: Sabre Lunge": "icons/skills/melee/strike-sword-slashing-red.webp"};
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
// ---- Tin Soldier (artillery; PL 8, Dur 4) ----
M.push(npc({ "name": "Tin Soldier", "slug": "tin-soldier", "size": "med", "type": "construct", "cr": 8, "ac": 16, "hp": 143, "speed": 30, "abil": {"str": 14, "dex": 16, "con": 14, "int": 6, "wis": 10, "cha": 3}, "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "understands Common but can't speak", bio: P("A wind-up toy soldier grown to the height of a man, painted cheeks fixed in a smile and a brass key turning in its back. The soldiers march in step, keep their distance and fire their toy muskets in volleys at whoever looks most dangerous.") + ROW(96, 8, 4, 55, 25, "artillery"),
  items: [
    feat("Disposition: Rank and File", "The soldier keeps 20 feet or more from its enemies and fires each turn, closing to use its bayonet only on a creature that has come next to it."),
    attack("Bayonet", "<em>Melee Attack Roll:</em> +10, reach 5 ft. <em>Hit:</em> 19 (3d8 + 6) Piercing damage.", {"hit": 10, "dice": "3d8", "bonus": 6, "dtype": "piercing", "reach": 5}),
    attack("Toy Musket", "<em>Ranged Attack Roll:</em> +10, range 60/120 ft. <em>Hit:</em> 19 (3d8 + 6) Piercing damage.", {"hit": 10, "dice": "3d8", "bonus": 6, "dtype": "piercing", "range": "ranged", "rng": [60, 120]}),
    save("Powder Volley (Recharge 5\u20136)", "The soldier fires a blast of black powder smoke and cork shot in a 30-foot Cone. Each creature in it makes a DC 14 Dexterity saving throw. <em>Failure:</em> 38 (5d10 + 11) Thunder damage, and the target has the Blinded condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 14, "dice": "5d10", "bonus": 11, "dtype": "thunder", "onSave": "half", "rech": 5, "tmpl": {"type": "cone", "size": "30", "units": "ft"}})
  ] }));
// ---- Jack-in-the-Box (ambusher; PL 9, Dur 4) ----
M.push(npc({ "name": "Jack-in-the-Box", "slug": "jack-in-the-box", "size": "sm", "type": "construct", "cr": 9, "ac": 17, "hp": 160, "speed": 20, "abil": {"str": 16, "dex": 18, "con": 14, "int": 5, "wis": 10, "cha": 8}, "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "", bio: P("A painted toy box with a leering clown head on a coil of steel spring. It sits shut and still among the crates until something walks past, then bursts open and snaps.") + ROW(97, 9, 4, 55, 30, "ambusher"),
  items: [
    feat("Disposition: Ambusher", "The jack springs at the nearest creature that is not wearing heavy armor, snaps at it, then bounces away to another target."),
    feat("Spring Leap", "The jack leaps up to 30 feet. This movement doesn't provoke Opportunity Attacks.", "bonus"),
    attack("Snapping Head", "<em>Melee Attack Roll:</em> +10, reach 10 ft. <em>Hit:</em> 25 (3d10 + 9) Bludgeoning damage.", {"hit": 10, "dice": "3d10", "bonus": 9, "dtype": "bludgeoning", "reach": 10}),
    attack("Pop Goes the Jack (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +10, reach 15 ft. <em>Hit:</em> 50 (7d10 + 12) Bludgeoning damage. The target is pushed 10 feet away from the jack and has the Prone condition.", {"hit": 10, "dice": "7d10", "bonus": 12, "dtype": "bludgeoning", "reach": 15, "rech": 5})
  ] }));
// ---- Clockwork Ballerina (duelist; PL 10, Dur 6) ----
M.push(npc({ "name": "Clockwork Ballerina", "slug": "clockwork-ballerina", "size": "med", "type": "construct", "cr": 10, "ac": 20, "hp": 270, "speed": 40, "abil": {"str": 12, "dex": 22, "con": 14, "int": 8, "wis": 12, "cha": 16}, "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "understands Common but can't speak", bio: P("A life-sized porcelain dancer on brass joints, its tutu a ring of thin steel blades. It dances to a music box tune only it can hear and cuts anyone who comes onto its stage.") + ROW(98, 10, 6, 60, 30, "duelist"),
  items: [
    feat("Disposition: Duelist", "The ballerina picks one partner, dances in close to cut it, and spins away when struck."),
    feat("Multiattack", "The ballerina makes two Blade Skirt attacks."),
    attack("Blade Skirt", "<em>Melee Attack Roll:</em> +12, reach 5 ft. <em>Hit:</em> 27 (4d8 + 9) Slashing damage.", {"hit": 12, "dice": "4d8", "bonus": 9, "dtype": "slashing", "reach": 5}),
    save("Music Box Pirouette (Recharge 5\u20136)", "The ballerina spins on one toe while a music box tune swells. Each creature within 10 feet of it makes a DC 15 Wisdom saving throw. <em>Failure:</em> 54 (7d10 + 16) Slashing damage, and the target has the Charmed condition (it can't attack the ballerina) until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "wis", "dc": 15, "dice": "7d10", "bonus": 16, "dtype": "slashing", "onSave": "half", "rech": 5}),
    feat("Pirouette Away", "When the ballerina is hit by an attack, it spins up to 15 feet away. This movement doesn't provoke Opportunity Attacks.", "reaction")
  ] }));
// ---- Gingerbread Brute (brute; PL 11, Dur 9) ----
M.push(npc({ "name": "Gingerbread Brute", "slug": "gingerbread-brute", "size": "lg", "type": "construct", "cr": 11, "ac": 20, "hp": 450, "speed": 30, "abil": {"str": 22, "dex": 8, "con": 20, "int": 4, "wis": 8, "cha": 3}, "di": ["poison", "psychic"], "dv": ["thunder"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "", bio: P("A gingerbread man the size of an ogre, baked hard as brick in the great ovens, with icing eyes and gumdrop buttons. It lumbers at the nearest enemy and hugs.") + ROW(99, 11, 9, 40, 33, "brute"),
  items: [
    feat("Disposition: Brute", "The brute walks straight at the nearest enemy and keeps pounding it until it drops."),
    feat("Multiattack", "The brute makes two Slam attacks."),
    attack("Slam", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 32 (4d10 + 10) Bludgeoning damage.", {"hit": 8, "dice": "4d10", "bonus": 10, "dtype": "bludgeoning", "reach": 10}),
    attack("Crushing Hug (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +8, reach 5 ft. <em>Hit:</em> 64 (9d10 + 15) Bludgeoning damage. The target has the Grappled condition (escape DC 17), and it has the Restrained condition while Grappled this way.", {"hit": 8, "dice": "9d10", "bonus": 15, "dtype": "bludgeoning", "reach": 5, "rech": 5}),
    save("Crumb Burst", "When the brute drops to 0 Hit Points, it bursts into rock-hard crumbs. Each creature within 10 feet of it makes a DC 17 Dexterity saving throw. <em>Failure:</em> 16 (3d8 + 3) Bludgeoning damage. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 17, "dice": "3d8", "bonus": 3, "dtype": "bludgeoning", "onSave": "half", "activation": "special"})
  ] }));
// ---- The Nutcracker King (Epic Boss; PL 12, Dur 12) ----
M.push(npc({ "name": "The Nutcracker King", "slug": "the-nutcracker-king", "size": "huge", "type": "construct", "cr": 12, "ac": 20, "hp": 660, "speed": 40, "abil": {"str": 24, "dex": 12, "con": 20, "int": 14, "wis": 14, "cha": 18}, "dr": ["cold"], "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "poisoned"], "senses": {"darkvision": 120}, "langs": "Common, Sylvan", bio: P("Master Gilderwick's greatest creation, a towering nutcracker made to guard the workshop, and the vessel a winter spirit seized on the longest night. The spirit rules the toys from the nutcracker's throne. Its strength comes from the Great Mainspring beside the throne. It wants every toy to obey it forever and fears the spring running down; it will bargain with anyone who offers to wind it.") + ROW(100, 12, 12, 60, 35, "Epic Boss"),
  items: [
    feat("Init 10 (Epic Boss)", "The Nutcracker King never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While the Great Mainspring is turning, if The Nutcracker King fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, The Nutcracker King takes one Response (one only, not one per enemy). Each Response other than Movement deals 18 (4d8) damage, half a standard hit, to its target."),
    feat("Response: Movement", "The Nutcracker King moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("The Great Mainspring", "A creature within 5 feet of the huge brass mainspring beside the throne can take an action to jam it (DC 17 Strength (Athletics) check), or the party can stop it by dealing 30 damage to it (AC 15). When it stops, the Nutcracker King loses Epic Boss Resistance."),
    feat("Disposition: Tyrant", "The King strides at whoever is nearest the Great Mainspring and fights to keep everyone away from it."),
    attack("Sabre", "<em>Melee Attack Roll:</em> +13, reach 15 ft. <em>Hit:</em> 37 (5d10 + 10) Slashing damage.", {"hit": 13, "dice": "5d10", "bonus": 10, "dtype": "slashing", "reach": 15}),
    attack("Nutcracker Jaw", "<em>Melee Attack Roll:</em> +13, reach 10 ft. <em>Hit:</em> 37 (5d10 + 10) Piercing damage. The target has the Grappled condition (escape DC 19).", {"hit": 13, "dice": "5d10", "bonus": 10, "dtype": "piercing", "reach": 10}),
    save("Crack the Shell (Recharge 5\u20136)", "The King bites down on one creature within 10 feet. The target makes a DC 19 Constitution saving throw. <em>Failure:</em> 74 (9d12 + 16) Bludgeoning damage, and the target has the Stunned condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 19, "dice": "9d12", "bonus": 16, "dtype": "bludgeoning", "onSave": "half", "rech": 5}),
    save("Response: Sabre Lunge", "The King lunges up to 10 feet. One creature within 15 feet of it makes a DC 19 Dexterity saving throw. <em>Failure:</em> 18 (3d8 + 5) Slashing damage. <em>Success:</em> No effect.", {"ability": "dex", "dc": 19, "dice": "3d8", "bonus": 5, "dtype": "slashing", "onSave": "none", "activation": "special"})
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
