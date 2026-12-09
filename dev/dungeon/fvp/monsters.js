// Builds the 5LJS-1 Frozen Vault of the Proud Leaf monsters (run in the Foundry console as GM).
// Numbers come from BTLT Monster Design rows 89-95 (HP, AC, hit, standard damage, alpha damage), with role-based
// Hit Pct / Dmg Pct dials. Each creature has its own role and mechanic.
const MOD = "faight-beyond-the-last-torch", CODE = "5LJS-1", NAME = "5LJS-1: Frozen Vault of the Proud Leaf";
const ART = `modules/${MOD}/assets/tokens/frozen-vault-of-the-proud-leaf`;
let folder = game.folders.find(f => f.type === "Actor" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Actor" });
const T = "icons/skills/targeting/crosshair-ringed-gray.webp";
const ICONS = {
  "Init 10 (Epic Boss)": "icons/svg/clockwork.svg",
  "Epic Boss Resistance": "icons/magic/defensive/shield-barrier-deflect-teal.webp",
  "Response": "icons/magic/control/energy-stream-link-white.webp",
  "Response: Movement": "icons/magic/movement/trail-streak-impact-blue.webp",
  "Disposition: Swarm": T, "Disposition: Defender": T, "Disposition: Artillery": T, "Disposition: Leader": T, "Disposition: Ambusher": T, "Disposition: Brute": T, "Disposition: Vain Collector": T,
  "Greedy": "icons/commodities/currency/coins-plain-stack-gold.webp", "Icy Claws": "icons/creatures/claws/claw-hooked-curved.webp",
  "Frost Breath": "icons/creatures/abilities/dragon-ice-breath-blue.webp", "Frost Spit": "icons/magic/water/projectile-ice-shard.webp",
  "Shatter": "icons/magic/water/projectiles-ice-explosion.webp",
  "Bound to the Leaf": "icons/magic/nature/leaf-glow-maple-orange-purple.webp", "Leaf Glaive": "icons/skills/melee/strike-slashes-red.webp",
  "Pinning Strike": "icons/magic/control/debuff-chains-ropes-blue.webp", "Intercept": "icons/magic/defensive/shield-barrier-glowing-blue.webp",
  "Cold Lance": "icons/magic/water/projectile-icecicle-glowing.webp", "Freezing Beam": "icons/magic/water/beam-ice-impact.webp",
  "Guttering Light": "icons/svg/invisible.svg", "Flicker": "icons/svg/teleport.svg", "Magic-Drawn": "icons/magic/water/snowflake-ice-blue-white.webp",
  "Black-Nail Staff": "icons/magic/water/strike-weapon-blade-ice-blue.webp", "Rime Bolt": "icons/magic/water/projectile-ice-shard.webp",
  "Winter's Embrace": "icons/magic/water/heart-ice-freeze.webp", "Hunting Call": "icons/magic/control/energy-stream-link-spiral-blue.webp",
  "Fade into Snow": "icons/magic/defensive/illusion-evasion-echo-purple.webp", "Mother of Cats": "icons/creatures/abilities/cougar-pounce-stalk-black.webp",
  "Snow Camouflage": "icons/svg/invisible.svg", "Raking Claws": "icons/creatures/claws/claw-bear-paw-swipe-brown.webp",
  "Pounce": "icons/creatures/abilities/cougar-pounce-stalk-black.webp", "Vanish into the Drifts": "icons/magic/defensive/illusion-evasion-echo-purple.webp",
  "Skittish": "icons/skills/movement/figure-running-gray.webp",
  "Multiattack": "icons/skills/targeting/target-strike-triple-blue.webp", "Tusk": "icons/creatures/abilities/fangs-teeth-bite.webp",
  "Trunk Slam": "icons/skills/melee/unarmed-punch-fist.webp", "Trample": "icons/environment/people/charge.webp", "Herd Fury": "icons/skills/wounds/blood-drip-droplet-red.webp",
  "The Proud Leaf": "icons/magic/nature/leaf-glow-maple-orange-purple.webp", "Wounded Pride": "icons/magic/sonic/scream-wail-shout-teal.webp",
  "Gilded Tusk": "icons/creatures/abilities/fangs-teeth-bite.webp", "Trunk Lash": "icons/magic/control/debuff-chains-ropes-blue.webp",
  "Glacial Bellow": "icons/magic/sonic/scream-wail-shout-teal.webp", "Response: Stamp": "icons/magic/control/silhouette-fall-slip-prone.webp",
  "Silver Tongue": "icons/skills/social/intimidation-impressing.webp"
};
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
// ---- Rime Mephit (swarm; PL 8, Dur 4, Hit 60, Dmg 15): HP 143, AC 16, hit +11, std 12, alpha 24 ----
M.push(npc({ name: "Rime Mephit", slug: "rime-mephit", size: "sm", type: "elemental", cr: 8, ac: 16, hp: 143, speed: 30, fly: 40,
  abil: { str: 8, dex: 16, con: 14, int: 9, wis: 11, cha: 12 }, di: ["cold", "poison"], dv: ["fire"], ci: ["poisoned", "exhaustion"],
  senses: { darkvision: 60 }, langs: "Primordial (Aquan), Common",
  bio: P("Spiteful little imps of jagged ice that nest among the frozen books of the scriptorium. They are cowards and thieves: they mob the weakest-looking intruder, and a fair bribe of coin or shiny things buys them off.") + ROW(89, 8, 4, 60, 15, "swarm"),
  items: [
    feat("Disposition: Swarm", "The mephits gang up on one creature at a time, the one that looks weakest or carries the most gold, and flee when two of them are destroyed."),
    feat("Greedy", "A mephit offered at least 25 gp or a shiny magic trinket must succeed on a DC 14 Wisdom saving throw or stop fighting to grab it and fly off for 1 minute."),
    feat("Shatter", "When the mephit dies, it bursts into razor frost. Each creature within 5 feet makes a DC 14 Dexterity saving throw, taking 6 (1d6 + 3) Cold damage on a failure."),
    attack("Icy Claws", "<em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 12 (2d6 + 5) Slashing damage.", { hit: 11, dice: "2d6", bonus: 5, dtype: "slashing" }),
    save("Frost Breath (Recharge 5–6)", "The mephit exhales a 15-foot Cone of freezing mist. Each creature in it makes a DC 14 Constitution saving throw. <em>Failure:</em> 24 (4d6 + 10) Cold damage, and the target's Speed is halved until the end of its next turn. <em>Success:</em> Half damage only.", { ability: "con", dc: 14, dice: "4d6", bonus: 10, dtype: "cold", rech: 5, tmpl: { type: "cone", size: "15", units: "ft" } }),
    attack("Frost Spit", "<em>Ranged Attack Roll:</em> +11, range 30 ft. <em>Hit:</em> 6 (1d6 + 3) Cold damage.", { hit: 11, dice: "1d6", bonus: 3, dtype: "cold", range: "ranged", rng: [30, 30], activation: "bonus" })
  ] }));
// ---- Leafguard Sentinel (defender; PL 9, Dur 6, Hit 45, Dmg 20): HP 240, AC 19, hit +8, std 17, alpha 34 ----
M.push(npc({ name: "Leafguard Sentinel", slug: "leafguard-sentinel", size: "med", type: "construct", cr: 9, ac: 19, hp: 240, speed: 30,
  abil: { str: 18, dex: 12, con: 18, int: 6, wis: 12, cha: 3 }, di: ["poison", "psychic"], dr: ["cold"],
  ci: ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], senses: { darkvision: 120 }, langs: "understands Elvish but can't speak",
  bio: P("A slender elven guardian of gilded steel leaves over a frosted crystal core, made to guard the Vault of the Proud Leaf. It obeys whoever holds the Proud Leaf, and Proudtusk holds it now.") + ROW(90, 9, 6, 45, 20, "defender"),
  items: [
    feat("Disposition: Defender", "The sentinel stands beside the creature or door it guards and takes the blows meant for it."),
    feat("Bound to the Leaf", "The sentinel obeys whoever holds the Proud Leaf. A creature holding the Leaf can use a Bonus Action to command it in Elvish; it stops fighting and follows that creature's orders."),
    attack("Leaf Glaive", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 17 (2d10 + 6) Slashing damage.", { hit: 8, dice: "2d10", bonus: 6, dtype: "slashing", reach: 10 }),
    attack("Pinning Strike (Recharge 5–6)", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 34 (4d10 + 12) Piercing damage, and the glaive pins the target: it has the Restrained condition until the end of its next turn.", { hit: 8, dice: "4d10", bonus: 12, dtype: "piercing", reach: 10, rech: 5 }),
    feat("Intercept", "When a creature within 5 feet of the sentinel is hit by an attack, the sentinel steps in front of the blow and becomes the target of that attack instead, taking its damage.", "reaction")
  ] }));
// ---- Frost Wisp (artillery; PL 10, Dur 6, Hit 55, Dmg 25): HP 270, AC 20, hit +11, std 23, alpha 46 ----
M.push(npc({ name: "Frost Wisp", slug: "frost-wisp", size: "sm", type: "elemental", cr: 10, ac: 20, hp: 270, speed: 0, fly: 50,
  abil: { str: 1, dex: 22, con: 16, int: 6, wis: 14, cha: 10 }, di: ["cold", "poison"], dr: ["lightning", "bludgeoning", "piercing", "slashing"],
  ci: ["exhaustion", "grappled", "paralyzed", "poisoned", "prone", "restrained", "unconscious"], senses: { darkvision: 120 },
  bio: P("A drifting mote of freezing light drawn to stray magic. Three of them circle the hovering wand in the study hall, feeding on its glow, and lance anything that comes near it.") + ROW(91, 10, 6, 55, 25, "artillery"),
  items: [
    feat("Disposition: Artillery", "The wisp hangs near the ceiling 40 feet or more from its prey and lances whoever carries the brightest light or casts spells."),
    feat("Magic-Drawn", "The wisp has Advantage on attack rolls against a creature that cast a spell since the end of the wisp's last turn."),
    feat("Guttering Light", "While Bloodied, the wisp's light gutters out: it has the Invisible condition while it is in Dim Light or darkness."),
    attack("Cold Lance", "<em>Ranged Attack Roll:</em> +11, range 60/120 ft. <em>Hit:</em> 23 (4d8 + 5) Cold damage.", { hit: 11, dice: "4d8", bonus: 5, dtype: "cold", range: "ranged", rng: [60, 120] }),
    attack("Freezing Beam (Recharge 5–6)", "<em>Ranged Attack Roll:</em> +11, range 120 ft. <em>Hit:</em> 46 (8d8 + 10) Cold damage, and frost covers the target's eyes: it has the Blinded condition until the end of its next turn.", { hit: 11, dice: "8d8", bonus: 10, dtype: "cold", range: "ranged", rng: [120, 120], rech: 5 }),
    feat("Flicker", "The wisp teleports up to 30 feet to an unoccupied space it can see.", "bonus")
  ] }));
// ---- Mother Hoarfrost (leader; PL 11, Dur 10, Hit 50, Dmg 25): HP 500, AC 20, hit +10, std 25, alpha 50 ----
M.push(npc({ name: "Mother Hoarfrost", slug: "mother-hoarfrost", size: "med", type: "fey", cr: 11, ac: 20, hp: 500, speed: 30,
  abil: { str: 14, dex: 12, con: 18, int: 16, wis: 18, cha: 16 }, dr: ["cold"], senses: { darkvision: 120 }, skills: { dec: { value: 1 }, ins: { value: 1 } },
  langs: "Common, Elvish, Sylvan",
  bio: P("A patient winter hag who came to the vault for the Proud Leaf and found a mammoth sitting on it. She rests by her fire with her snow cats and waits for someone to weaken Proudtusk for her. She would rather bargain than fight: she wants the Leaf, she fears Proudtusk, and she keeps the letter of every promise.") + ROW(92, 11, 10, 50, 25, "leader (with 2 Snow Stalkers)"),
  items: [
    feat("Disposition: Leader", "Mother Hoarfrost keeps her cats between herself and her foes, curses from range and sends the cats onto whoever she has hurt."),
    feat("Mother of Cats", "Snow Stalkers within 60 feet of Mother Hoarfrost that can see her have Advantage on attack rolls against any creature she has hit since the start of her last turn."),
    attack("Black-Nail Staff", "<em>Melee Attack Roll:</em> +10, reach 5 ft. <em>Hit:</em> 25 (4d8 + 7) Cold damage.", { hit: 10, dice: "4d8", bonus: 7, dtype: "cold" }),
    attack("Rime Bolt", "<em>Ranged Attack Roll:</em> +10, range 60/120 ft. <em>Hit:</em> 25 (4d8 + 7) Cold damage.", { hit: 10, dice: "4d8", bonus: 7, dtype: "cold", range: "ranged", rng: [60, 120] }),
    save("Winter's Embrace (Recharge 5–6)", "A 20-foot-radius Sphere of killing cold blooms at a point within 90 feet. Each creature in it makes a DC 17 Constitution saving throw. <em>Failure:</em> 50 (9d8 + 10) Cold damage, and the target has the Frightened condition (of Mother Hoarfrost) until the end of its next turn. <em>Success:</em> Half damage only.", { ability: "con", dc: 17, dice: "9d8", bonus: 10, dtype: "cold", rech: 5, tmpl: { type: "sphere", size: "20", units: "ft" } }),
    feat("Hunting Call", "One Snow Stalker within 60 feet that can hear Mother Hoarfrost moves up to its Speed and makes one Raking Claws attack, using none of its own actions.", "bonus"),
    feat("Fade into Snow", "When a creature Mother Hoarfrost can see targets her with an attack, she imposes Disadvantage on the attack roll, then teleports up to 10 feet to an unoccupied space she can see.", "reaction")
  ] }));
// ---- Snow Stalker (ambusher; PL 10, Dur 4, Hit 55, Dmg 30): HP 180, AC 18, hit +11, std 27, alpha 54 ----
M.push(npc({ name: "Snow Stalker", slug: "snow-stalker", size: "med", type: "beast", cr: 10, ac: 18, hp: 180, speed: 50, climb: 30,
  abil: { str: 18, dex: 20, con: 14, int: 3, wis: 14, cha: 6 }, dr: ["cold"], senses: { darkvision: 60 }, skills: { ste: { value: 2 }, prc: { value: 1 } },
  bio: P("A lean white snow cat with frosted rosettes, one of Mother Hoarfrost's hunting cats. Stalkers den among the vault's colonnades and hunt from the snowdrifts.") + ROW(93, 10, 4, 55, 30, "ambusher"),
  items: [
    feat("Disposition: Ambusher", "The stalker waits hidden in a drift, pounces on a creature at the edge of the group and drags it down."),
    feat("Snow Camouflage", "The stalker has Advantage on Dexterity (Stealth) checks, and it can take the Hide action while in snow or a snowdrift even if it is only Lightly Obscured."),
    feat("Skittish", "While Bloodied, the stalker doesn't provoke Opportunity Attacks."),
    attack("Raking Claws", "<em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 27 (4d10 + 5) Slashing damage.", { hit: 11, dice: "4d10", bonus: 5, dtype: "slashing" }),
    attack("Pounce (Recharge 5–6)", "The stalker moves up to 30 feet in a straight line and attacks a creature at the end of the move. <em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 54 (8d10 + 10) Slashing damage, and the target has the Prone condition.", { hit: 11, dice: "8d10", bonus: 10, dtype: "slashing", rech: 5 }),
    feat("Vanish into the Drifts", "The stalker takes the Hide action.", "bonus")
  ] }));
// ---- Frostback Mammoth (brute, Large; PL 11, Dur 9, Hit 40, Dmg 33): HP 450, AC 20, hit +8, std 32, alpha 64 ----
M.push(npc({ name: "Frostback Mammoth", slug: "frostback-mammoth", size: "lg", type: "beast", cr: 11, ac: 20, hp: 450, speed: 40,
  abil: { str: 24, dex: 8, con: 21, int: 4, wis: 11, cha: 6 }, dr: ["cold"], senses: {},
  bio: P("A shaggy war mammoth of Proudtusk's herd, frost crusted in its brown hair. The herd sleeps in the old stables and tramples anything Proudtusk tells it to.") + ROW(94, 11, 9, 40, 33, "brute"),
  items: [
    feat("Disposition: Brute", "The mammoth charges into the thickest knot of enemies and gores whatever is still standing."),
    feat("Herd Fury", "The first time the mammoth is Bloodied, it trumpets in rage and Trample recharges."),
    feat("Multiattack", "The mammoth makes two attacks, using Tusk or Trunk Slam in any combination."),
    attack("Tusk", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 32 (4d12 + 6) Piercing damage.", { hit: 8, dice: "4d12", bonus: 6, dtype: "piercing", reach: 10 }),
    attack("Trunk Slam", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 32 (5d10 + 4) Bludgeoning damage, and the target is pushed 10 feet away from the mammoth.", { hit: 8, dice: "5d10", bonus: 4, dtype: "bludgeoning", reach: 10 }),
    save("Trample (Recharge 5–6)", "The mammoth moves up to 40 feet in a straight line and can move through the spaces of Medium or smaller creatures. Each creature whose space it enters makes a DC 17 Dexterity saving throw. <em>Failure:</em> 64 (10d10 + 9) Bludgeoning damage, and the target has the Prone condition. <em>Success:</em> Half damage only.", { ability: "dex", dc: 17, dice: "10d10", bonus: 9, dtype: "bludgeoning", rech: 5 })
  ] }));
// ---- Proudtusk (Epic Boss, Huge; PL 12, Dur 12, Hit 60, Dmg 35): HP 660, AC 20, hit +13, std 37, alpha 74 ----
M.push(npc({ name: "Proudtusk", slug: "proudtusk", size: "huge", type: "beast", cr: 12, ac: 20, hp: 660, speed: 40,
  abil: { str: 26, dex: 8, con: 22, int: 16, wis: 14, cha: 18 }, dr: ["cold"], senses: { darkvision: 60 }, skills: { per: { value: 1 }, ins: { value: 1 } },
  langs: "Common, Elvish, Giant",
  bio: P("An ancient woolly mammoth with white frost-rimed hair, gold bands on its huge curling tusks and a cold, clever mind. Proudtusk broke into the lost vault, took the Proud Leaf from the Leaf Seal and set it on a frost altar in its lair, where the Leaf's magic armours it and binds the vault's sentinels to it. It is vain: it collects and stuffs the creatures and adventurers who displease it, and it can be flattered, bargained with or tricked. It keeps its word to anyone who amuses it.") + P("<em>BTLT Monster Design row 95: Power Level 12, Durability 12, Hit Pct 60, Dmg Pct 35, Epic Boss. Fights with one Leafguard Sentinel.</em>"),
  items: [
    feat("Init 10 (Epic Boss)", "Proudtusk never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While the Proud Leaf rests on the frost altar, if Proudtusk fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, Proudtusk takes one Response (one only, not one per enemy). Each Response other than Movement deals 18 (4d8) damage, half a standard hit, to its target."),
    feat("Response: Movement", "Proudtusk moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("Disposition: Vain Collector", "Proudtusk fights to keep its trophies and the altar intact, goes first for whoever insults it or touches the Leaf, and tries to knock enemies down whole rather than tear them apart."),
    feat("The Proud Leaf", "A creature within 5 feet of the frost altar can take an action to pull the Proud Leaf free (DC 16 Strength (Athletics) check; on a failure the altar's cold deals 11 (2d10) Cold damage). When the Leaf is pulled, Proudtusk loses its Epic Boss Resistance and the Leafguard Sentinel stops fighting and obeys the new holder."),
    feat("Wounded Pride", "The first time Proudtusk is Bloodied, it bellows in outrage: Glacial Bellow recharges, and until the fight ends it has Advantage on attack rolls against the creature that holds the Proud Leaf."),
    attack("Gilded Tusk", "<em>Melee Attack Roll:</em> +13, reach 15 ft. <em>Hit:</em> 37 (6d10 + 4) Piercing damage.", { hit: 13, dice: "6d10", bonus: 4, dtype: "piercing", reach: 15 }),
    attack("Trunk Lash", "<em>Melee Attack Roll:</em> +13, reach 15 ft. <em>Hit:</em> 37 (6d10 + 4) Bludgeoning damage, and the target has the Grappled condition (escape DC 19). Proudtusk can grapple one creature with its trunk at a time.", { hit: 13, dice: "6d10", bonus: 4, dtype: "bludgeoning", reach: 15 }),
    save("Glacial Bellow (Recharge 5–6)", "Proudtusk bellows a 60-foot Cone of freezing sound. Each creature in it makes a DC 19 Constitution saving throw. <em>Failure:</em> 74 (12d10 + 8) Thunder damage, and the target is pushed 20 feet away from Proudtusk and has the Prone condition. <em>Success:</em> Half damage only.", { ability: "con", dc: 19, dice: "12d10", bonus: 8, dtype: "thunder", rech: 5, tmpl: { type: "cone", size: "60", units: "ft" } }),
    save("Response: Stamp", "One creature within 10 feet of Proudtusk makes a DC 19 Dexterity saving throw. <em>Failure:</em> 18 (4d8) Bludgeoning damage, and the target has the Prone condition.", { ability: "dex", dc: 19, dice: "4d8", bonus: "", dtype: "bludgeoning", onSave: "none", activation: "special" })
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
