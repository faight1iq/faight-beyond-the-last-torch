// Builds the 5LK5-1 The Haunting of Marrowley Manor monsters (run in the Foundry console as GM).
// Numbers come from BTLT Monster Design (HP, AC, hit, standard damage, alpha damage). Abilities follow claude/monster-design-rules.md:
// no setup, rare reactions that fire most rounds, every charged action has a target.
const MOD = "faight-beyond-the-last-torch", CODE = "5LK5-1", NAME = "5LK5-1: The Haunting of Marrowley Manor";
const ART = `modules/${MOD}/assets/tokens/the-haunting-of-marrowley-manor`;
let folder = game.folders.find(f => f.type === "Actor" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Actor" });
const T = "icons/skills/targeting/crosshair-ringed-gray.webp";
const ICONS = {"Init 10 (Epic Boss)": "icons/svg/clockwork.svg", "Epic Boss Resistance": "icons/magic/defensive/shield-barrier-deflect-teal.webp", "Response": "icons/magic/control/energy-stream-link-white.webp", "Response: Movement": "icons/magic/movement/trail-streak-impact-blue.webp", "Multiattack": "icons/skills/targeting/target-strike-triple-blue.webp", "Disposition: Collector": T, "Ledger Chain": "icons/magic/control/debuff-chains-ropes-blue.webp", "Bind the Debt": "icons/magic/control/debuff-chains-ropes-net-red.webp", "Disposition: Host": T, "Torch of Plenty": "icons/magic/fire/flame-burning-hand-orange.webp", "Feast Without End": "icons/consumables/food/turkey-leg-roasted-brown.webp", "Pass the Plate": "icons/consumables/food/plate-dinner-silver.webp", "Response: Toast": "icons/consumables/drinks/wine-amphora-clay-pink.webp", "Disposition: Brute": T, "Carving Knife": "icons/weapons/daggers/dagger-straight-cracked.webp", "Gorge (Recharge 5\u20136)": "icons/creatures/abilities/mouth-teeth-human.webp", "Bloated Burst": "icons/magic/acid/dissolve-bone-white.webp", "Disposition: Swarm": T, "Paper Cuts": "icons/sundries/documents/document-torn-diagram-tan.webp", "Blinding Pages": "icons/sundries/books/book-open-turquoise.webp", "Disposition: Memory": T, "Candle Touch": "icons/magic/light/explosion-star-glow-silhouette.webp", "Remember the Ball": "icons/magic/control/hypnosis-mesmerism-swirl.webp", "Lose the Years": "icons/magic/time/clock-stopwatch-white-blue.webp", "Response: Flicker": "icons/magic/light/explosion-glow-spiral-yellow.webp", "Disposition: Partner": T, "Rapier": "icons/weapons/swords/rapier-ornate-silver.webp", "Cut In (Recharge 5\u20136)": "icons/skills/melee/strike-sword-slashing-red.webp", "Spin Away": "icons/magic/defensive/illusion-evasion-echo-purple.webp", "Disposition: Drag Them Down": T, "Cashbox Chain": "icons/magic/control/debuff-chains-ropes-net-red.webp", "Weight of Debt": "icons/magic/control/debuff-chains-shackles-gray.webp", "Response: Lash": "icons/magic/control/debuff-chains-ropes-blue.webp", "Disposition: Pallbearers": T, "Coffin Handle": "icons/weapons/maces/mace-round-ornate-steel.webp", "Lay to Rest": "icons/magic/death/grave-tombstone-glow-teal.webp", "The Great Clock": "icons/svg/clockwork.svg", "Disposition: Witness": T, "Disposition: Miser": T, "Call In the Debt": "icons/sundries/documents/document-sealed-signatures-red.webp", "Debtors Gather": "icons/magic/death/skeleton-glow-yellow-black.webp", "Response: Foreclose": "icons/magic/death/projectile-skull-fire-green.webp", "Grave Hand": "icons/magic/death/hand-undead-skeleton-fire-green.webp", "Show the Grave": "icons/magic/death/grave-tombstone-glow-teal.webp", "Mourners Gather": "icons/magic/death/skeleton-glow-yellow-black.webp", "Response: Point": "icons/magic/death/projectile-skull-fire-green.webp", "Disposition: Ambusher": T, "Shadow Step": "icons/magic/perception/shadow-stealth-eyes-purple.webp", "Knife Fingers": "icons/creatures/claws/claw-hooked-curved.webp", "From Behind (Recharge 5\u20136)": "icons/magic/death/hand-withered-gray.webp"};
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
// ---- Chained Debtor (controller; PL 8, Dur 3) ----
M.push(npc({ "name": "Chained Debtor", "slug": "chained-debtor", "size": "med", "type": "undead", "cr": 8, "ac": 15, "hp": 107, "speed": 0, "fly": 40, "abil": {"str": 10, "dex": 14, "con": 12, "int": 10, "wis": 12, "cha": 14}, "dr": ["acid", "fire", "lightning", "thunder", "bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"], "senses": {"darkvision": 60}, "langs": "Common", bio: P("The ghost of a man who owed Ambrose Marrowley money and died owing it. The chain of cashboxes he dragged in life drags him still. Debtors moan their sums aloud and try to chain the living to the house so someone else will carry the debt.") + ROW(111, 8, 3, 45, 14, "controller"),
  items: [
    feat("Disposition: Collector", "The debtors go for whoever is nearest, try to chain them, and hold them for the others."),
    feat("Incorporeal Movement", "The debtor can move through other creatures and objects as if they were Difficult Terrain. It takes 5 (1d10) Force damage if it ends its turn inside an object."),
    attack("Ledger Chain", "<em>Melee Attack Roll:</em> +8, reach 10 ft. <em>Hit:</em> 11 (2d6 + 4) Necrotic damage. The target can't take Reactions until the start of its next turn.", {"hit": 8, "dice": "2d6", "bonus": 4, "dtype": "necrotic", "reach": 10}),
    save("Bind the Debt (Recharge 5\u20136)", "The debtor flings its chain around one creature within 15 feet. The target makes a DC 14 Strength saving throw. <em>Failure:</em> 22 (3d6 + 12) Necrotic damage, and the target has the Restrained condition. It repeats the save at the end of each of its turns, ending the condition on a success. <em>Success:</em> Half damage only.", {"ability": "str", "dc": 14, "dice": "3d6", "bonus": 12, "dtype": "necrotic", "onSave": "half", "rech": 5})
  ] }));
// ---- The Ghost of Yule Present (Epic leader; PL 9, Dur 12) ----
M.push(npc({ "name": "The Ghost of Yule Present", "slug": "the-ghost-of-yule-present", "size": "huge", "type": "undead", "cr": 9, "ac": 20, "hp": 480, "speed": 40, "abil": {"str": 20, "dex": 12, "con": 18, "int": 14, "wis": 16, "cha": 20}, "dr": ["cold", "bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison"], "ci": ["charmed", "exhaustion", "frightened", "poisoned"], "senses": {"truesight": 60}, "langs": "Common", bio: P("A laughing giant in a green fur-trimmed robe, crowned with holly, who keeps the banquet in the hall going forever. He insists that every guest sit and eat, and forces food on anyone who refuses. He wants the feast never to end and fears an empty table; a party that eats with him (a bite and a toast, DC 15 Charisma (Persuasion) to talk him round) can pass in peace, but he will not let anyone take the vault key from the house.") + ROW(112, 9, 12, 50, 18, "Epic leader"),
  items: [
    feat("Init 10 (Epic Boss)", "the Ghost of Yule Present never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While his torch of plenty burns, if the Ghost of Yule Present fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, the Ghost of Yule Present takes one Response (one only, not one per enemy). Each Response other than Movement deals 7 (1d6 + 4) damage, half a standard hit, to its target."),
    feat("Response: Movement", "the Ghost of Yule Present moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("Disposition: Host", "The Ghost stays by the banquet table and goes for whoever has refused his food or attacked his guests."),
    feat("Multiattack", "The Ghost makes two Torch of Plenty attacks."),
    attack("Torch of Plenty", "<em>Melee Attack Roll:</em> +9, reach 15 ft. <em>Hit:</em> 15 (2d8 + 6) Fire damage.", {"hit": 9, "dice": "2d8", "bonus": 6, "dtype": "fire", "reach": 15}),
    save("Feast Without End (Recharge 5\u20136)", "Warm gold light floods a 20-foot-radius Sphere centered on the Ghost. Each enemy in it makes a DC 14 Constitution saving throw. <em>Failure:</em> 30 (3d10 + 14) Necrotic damage, and the target is so overfed it has the Slowed state: its Speed is halved and it can't take Reactions until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 14, "dice": "3d10", "bonus": 14, "dtype": "necrotic", "onSave": "half", "rech": 5, "tmpl": {"type": "circle", "size": "20", "units": "ft"}}),
    feat("Pass the Plate", "Each Feast Glutton the Ghost can see moves up to its Speed and makes one Carving Knife attack.", "bonus"),
    save("Response: Toast", "The Ghost raises his cup at one creature within 30 feet. The target makes a DC 14 Wisdom saving throw. <em>Failure:</em> 7 (1d6 + 4) Psychic damage. <em>Success:</em> No effect.", {"ability": "wis", "dc": 14, "dice": "1d6", "bonus": 4, "dtype": "psychic", "onSave": "none", "activation": "special"})
  ] }));
// ---- Feast Glutton (brute; PL 9, Dur 3) ----
M.push(npc({ "name": "Feast Glutton", "slug": "feast-glutton", "size": "med", "type": "undead", "cr": 9, "ac": 16, "hp": 120, "speed": 30, "abil": {"str": 18, "dex": 8, "con": 18, "int": 6, "wis": 8, "cha": 6}, "di": ["poison"], "ci": ["exhaustion", "poisoned"], "senses": {"darkvision": 60}, "langs": "understands Common but can't speak", bio: P("A dead dinner guest, bloated and grey, still eating. Gluttons rise from their chairs at the Ghost's word and carve anyone who interrupts the meal.") + ROW(113, 9, 3, 40, 23, "brute"),
  items: [
    feat("Disposition: Brute", "The glutton lurches at the nearest creature and keeps carving until it drops."),
    attack("Carving Knife", "<em>Melee Attack Roll:</em> +7, reach 5 ft. <em>Hit:</em> 20 (2d8 + 11) Slashing damage.", {"hit": 7, "dice": "2d8", "bonus": 11, "dtype": "slashing", "reach": 5}),
    attack("Gorge (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +7, reach 5 ft. <em>Hit:</em> 40 (4d10 + 18) Piercing damage. The glutton regains Hit Points equal to half the damage dealt.", {"hit": 7, "dice": "4d10", "bonus": 18, "dtype": "piercing", "reach": 5, "rech": 5}),
    save("Bloated Burst", "When the glutton dies, it bursts. Each creature within 5 feet of it makes a DC 14 Constitution saving throw. <em>Failure:</em> 10 (1d6 + 7) Poison damage, and the target has the Poisoned condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 14, "dice": "1d6", "bonus": 7, "dtype": "poison", "onSave": "half", "activation": "special"})
  ] }));
// ---- Ledger Swarm (swarm; PL 10, Dur 3) ----
M.push(npc({ "name": "Ledger Swarm", "slug": "ledger-swarm", "size": "med", "type": "construct", "cr": 10, "ac": 17, "hp": 135, "speed": 0, "fly": 40, "abil": {"str": 3, "dex": 18, "con": 12, "int": 1, "wis": 10, "cha": 1}, "dr": ["bludgeoning", "piercing"], "di": ["poison", "psychic"], "dv": ["fire"], "ci": ["charmed", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained", "stunned"], "senses": {"blindsight": 30}, "langs": "", bio: P("Hundreds of torn ledger pages swirling as one, every entry a debt Marrowley collected. The pages cut like razors and paste themselves over eyes. Fire scatters them.") + ROW(114, 10, 3, 60, 10, "swarm"),
  items: [
    feat("Disposition: Swarm", "The swarms all fly at the same target, the one holding a light or casting spells."),
    feat("Swarm", "The swarm can occupy another creature's space and move through openings large enough for a sheet of paper. It can't regain Hit Points or gain Temporary Hit Points."),
    attack("Paper Cuts", "<em>Melee Attack Roll:</em> +12, reach 5 ft. <em>Hit:</em> 9 (1d6 + 6) Slashing damage.", {"hit": 12, "dice": "1d6", "bonus": 6, "dtype": "slashing", "reach": 5}),
    save("Blinding Pages (Recharge 5\u20136)", "Pages paste themselves over the face of one creature in the swarm's space or within 5 feet. The target makes a DC 15 Dexterity saving throw. <em>Failure:</em> 18 (3d6 + 8) Slashing damage, and the target has the Blinded condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 15, "dice": "3d6", "bonus": 8, "dtype": "slashing", "onSave": "half", "rech": 5})
  ] }));
// ---- The Ghost of Yule Past (Epic controller; PL 10, Dur 12) ----
M.push(npc({ "name": "The Ghost of Yule Past", "slug": "the-ghost-of-yule-past", "size": "med", "type": "undead", "cr": 10, "ac": 20, "hp": 540, "speed": 0, "fly": 40, "abil": {"str": 8, "dex": 18, "con": 16, "int": 16, "wis": 20, "cha": 18}, "dr": ["cold", "bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "poisoned", "prone", "restrained"], "senses": {"truesight": 60}, "langs": "Common", bio: P("An ageless child with a candle flame for a crown, who replays Marrowley's lost Christmas ball in the parlor every night. It pulls the living into the memory to dance there forever. Its light is its power: pressing the brass snuffer cap down over its flame (a Strength contest against it, or 20 cold damage to the flame in one turn) dims it.") + ROW(115, 10, 12, 45, 18, "Epic controller"),
  items: [
    feat("Init 10 (Epic Boss)", "the Ghost of Yule Past never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While its candle flame burns, if the Ghost of Yule Past fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, the Ghost of Yule Past takes one Response (one only, not one per enemy). Each Response other than Movement deals 8 (1d6 + 5) damage, half a standard hit, to its target."),
    feat("Response: Movement", "the Ghost of Yule Past moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("Disposition: Memory", "The Ghost hovers above the dance floor and drags the strongest-looking creature into the dance first."),
    attack("Candle Touch", "<em>Melee Attack Roll:</em> +9, reach 10 ft. <em>Hit:</em> 17 (2d8 + 8) Radiant damage.", {"hit": 9, "dice": "2d8", "bonus": 8, "dtype": "radiant", "reach": 10}),
    save("Remember the Ball (Recharge 5\u20136)", "The parlor fills with the memory of a Christmas ball forty years gone. Each enemy within 30 feet of the Ghost makes a DC 15 Wisdom saving throw. <em>Failure:</em> 34 (3d10 + 18) Psychic damage, and the target has the Charmed condition: on its turn it must use its movement to dance toward the Ghost, and it can't attack the Ghost or the Phantom Dancers. It repeats the save at the end of each of its turns. <em>Success:</em> Half damage only.", {"ability": "wis", "dc": 15, "dice": "3d10", "bonus": 18, "dtype": "psychic", "onSave": "half", "rech": 5}),
    feat("Lose the Years", "One creature the Ghost can see within 60 feet is shoved back through time: it is teleported to an empty space the Ghost chooses within 30 feet of where it stood.", "bonus"),
    save("Response: Flicker", "The Ghost's flame flares at one creature within 30 feet. The target makes a DC 15 Dexterity saving throw. <em>Failure:</em> 8 (1d6 + 5) Radiant damage. <em>Success:</em> No effect.", {"ability": "dex", "dc": 15, "dice": "1d6", "bonus": 5, "dtype": "radiant", "onSave": "none", "activation": "special"})
  ] }));
// ---- Phantom Dancer (duelist; PL 10, Dur 2) ----
M.push(npc({ "name": "Phantom Dancer", "slug": "phantom-dancer", "size": "med", "type": "undead", "cr": 10, "ac": 15, "hp": 90, "speed": 0, "fly": 40, "abil": {"str": 10, "dex": 20, "con": 12, "int": 10, "wis": 12, "cha": 16}, "dr": ["acid", "fire", "lightning", "thunder", "bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"], "senses": {"darkvision": 60}, "langs": "Common", bio: P("A guest of the old ball, still in faded silks, still dancing. Dancers cut in on anyone near them, rapier first.") + ROW(116, 10, 2, 60, 21, "duelist"),
  items: [
    feat("Disposition: Partner", "The dancer picks one partner and stays at its side, attacking it every turn."),
    feat("Incorporeal Movement", "The dancer can move through other creatures and objects as if they were Difficult Terrain. It takes 5 (1d10) Force damage if it ends its turn inside an object."),
    attack("Rapier", "<em>Melee Attack Roll:</em> +12, reach 5 ft. <em>Hit:</em> 19 (2d8 + 10) Cold damage.", {"hit": 12, "dice": "2d8", "bonus": 10, "dtype": "cold", "reach": 5}),
    attack("Cut In (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +12, reach 5 ft. <em>Hit:</em> 38 (3d10 + 22) Cold damage. The dancer and the target swap places.", {"hit": 12, "dice": "3d10", "bonus": 22, "dtype": "cold", "reach": 5, "rech": 5}),
    feat("Spin Away", "When a creature the dancer can see hits it with an attack, the dancer flies up to 15 feet without provoking Opportunity Attacks.", "reaction")
  ] }));
// ---- Silas Grubb, the Chained Partner (Epic grappler; PL 11, Dur 18) ----
M.push(npc({ "name": "Silas Grubb, the Chained Partner", "slug": "silas-grubb", "size": "lg", "type": "undead", "cr": 11, "ac": 20, "hp": 900, "speed": 0, "fly": 30, "abil": {"str": 20, "dex": 10, "con": 20, "int": 16, "wis": 16, "cha": 18}, "dr": ["cold", "bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"], "senses": {"truesight": 60}, "langs": "Common", bio: P("Marrowley's dead business partner, who died seven years ago this night in this sickroom. He wears the chain he forged in life, cashbox by cashbox, and it is long enough to reach every corner of the room. The key to the vault hangs from it. He wants Marrowley to share his fate and fears being forgotten; a creature that reads his name aloud from his unfinished ledger (an action at the writing desk) makes him lose his next Response.") + ROW(117, 11, 18, 40, 21, "Epic grappler"),
  items: [
    feat("Init 10 (Epic Boss)", "Silas Grubb never rolls initiative. On initiative count 10 it rolls for recharges, then moves up to its Speed and takes one action."),
    feat("Epic Boss Resistance", "While his chain is unbroken, if Silas Grubb fails a saving throw, it can choose to succeed instead. It has Advantage on saving throws against effects that would remove it from the fight."),
    feat("Response", "After each player character's turn, Silas Grubb takes one Response (one only, not one per enemy). Each Response other than Movement deals 10 (1d6 + 7) damage, half a standard hit, to its target."),
    feat("Response: Movement", "Silas Grubb moves up to half its Speed without provoking Opportunity Attacks.", "special"),
    feat("Disposition: Drag Them Down", "Silas chains the nearest creature and drags it to the sickbed, then chains the next."),
    feat("Multiattack", "Silas makes two Cashbox Chain attacks."),
    attack("Cashbox Chain", "<em>Melee Attack Roll:</em> +8, reach 20 ft. <em>Hit:</em> 21 (2d10 + 10) Bludgeoning damage. If the target is Large or smaller, it has the Grappled condition (escape DC 17) and Silas pulls it up to 15 feet toward him.", {"hit": 8, "dice": "2d10", "bonus": 10, "dtype": "bludgeoning", "reach": 20}),
    save("Weight of Debt (Recharge 5\u20136)", "The chain coils tighter around every creature Silas has Grappled. Each of them makes a DC 17 Constitution saving throw. <em>Failure:</em> 42 (4d10 + 20) Necrotic damage, and the target has the Restrained condition while Grappled this way. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 17, "dice": "4d10", "bonus": 20, "dtype": "necrotic", "onSave": "half", "rech": 5}),
    save("Response: Lash", "Silas whips his chain at one creature within 20 feet. The target makes a DC 17 Dexterity saving throw. <em>Failure:</em> 10 (1d6 + 7) Bludgeoning damage. <em>Success:</em> No effect.", {"ability": "dex", "dc": 17, "dice": "1d6", "bonus": 7, "dtype": "bludgeoning", "onSave": "none", "activation": "special"})
  ] }));
// ---- Pallbearer Wight (brute; PL 11, Dur 6) ----
M.push(npc({ "name": "Pallbearer Wight", "slug": "pallbearer-wight", "size": "med", "type": "undead", "cr": 11, "ac": 20, "hp": 300, "speed": 30, "abil": {"str": 20, "dex": 10, "con": 18, "int": 10, "wis": 12, "cha": 10}, "dr": ["necrotic", "cold"], "di": ["poison"], "ci": ["exhaustion", "poisoned"], "senses": {"darkvision": 60}, "langs": "Common", bio: P("One of the undertaker's men who carried Marrowley's coffin down to the cellar and never came back up. They guard the coffin and the vault door and work as a team, three to a coffin.") + ROW(118, 11, 6, 40, 23, "brute"),
  items: [
    feat("Disposition: Pallbearers", "The wights close on one target together and beat it down with their coffin handles."),
    feat("Multiattack", "The wight makes two Coffin Handle attacks."),
    attack("Coffin Handle", "<em>Melee Attack Roll:</em> +8, reach 5 ft. <em>Hit:</em> 23 (2d10 + 12) Bludgeoning damage.", {"hit": 8, "dice": "2d10", "bonus": 12, "dtype": "bludgeoning", "reach": 5}),
    save("Lay to Rest (Recharge 5\u20136)", "The wight slams one creature within 5 feet to the floor. The target makes a DC 17 Strength saving throw. <em>Failure:</em> 46 (4d10 + 24) Necrotic damage, and the target has the Prone condition and can't regain Hit Points until the start of its next turn. <em>Success:</em> Half damage only.", {"ability": "str", "dc": 17, "dice": "4d10", "bonus": 24, "dtype": "necrotic", "onSave": "half", "rech": 5})
  ] }));
// ---- Ambrose Marrowley, the Miser in the Clock (Epic Boss; PL 12, Dur 18): added at the table 2026-12-26 ----
M.push(npc({ "name": "Ambrose Marrowley, the Miser in the Clock", "slug": "ambrose-marrowley", "size": "huge", "type": "undead", "cr": 12, "ac": 20, "hp": 990, "speed": 0, "fly": 40, "abil": {"str": 22, "dex": 14, "con": 20, "int": 18, "wis": 20, "cha": 22}, "dr": ["bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison", "cold"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"], "senses": {"truesight": 120}, "langs": "Common", bio: P("The ghost of the meanest man in the county. He bound his soul into the Great Clock so the night of his death would never end and he would never be judged. While the clock's three iron weights hang, he cannot be broken. His jailer, the Spirit of Yule Yet to Come, stands beside the clock and waits for him.") + ROW(127, 12, 18, 55, 25, "Epic Boss"),
  items: [
    feat("Init 10 (Epic Boss)", "Marrowley never rolls initiative. On initiative count 10 he rolls for recharges, then moves up to his Speed and takes one action."),
    feat("Epic Boss Resistance", "While any of the Great Clock's three weights still hangs, if Marrowley fails a saving throw, he can choose to succeed instead. He has Advantage on saving throws against effects that would remove him from the fight."),
    feat("Response", "After each player character's turn, Marrowley takes one Response (one only, not one per enemy). Each Response other than Movement deals 13 (2d6 + 6) damage, half a standard hit, to its target."),
    feat("Response: Movement", "Marrowley moves up to half his Speed without provoking Opportunity Attacks.", "special"),
    feat("The Great Clock", "Three iron weights hang on chains from the Great Clock (AC 15, 25 Hit Points each). A creature within 5 feet of a weight can take an action to wrench it off its chain (DC 16 Strength (Athletics) check). Each weight that falls deals 2d10 Psychic damage to Marrowley. When the third falls, the clock strikes midnight and Marrowley loses Epic Boss Resistance."),
    feat("Disposition: Miser", "Marrowley screams about what he is owed and goes for whoever touches his gold or the clock weights first. He can be shaken: reading a debt from his own ledger aloud and forgiving it (an action, DC 16 Charisma (Persuasion)) gives him Disadvantage on his next attack roll."),
    feat("Multiattack", "Marrowley makes two Ledger Chain attacks."),
    attack("Ledger Chain", "<em>Melee Attack Roll:</em> +12, reach 15 ft. <em>Hit:</em> 26 (2d10 + 15) Necrotic damage.", {"hit": 12, "dice": "2d10", "bonus": 15, "dtype": "necrotic", "reach": 15}),
    save("Call In the Debt (Recharge 5\u20136)", "Marrowley points at one creature within 60 feet and calls in everything it owes: it sees its own name struck from the ledger and its own open grave. The target makes a DC 19 Wisdom saving throw. <em>Failure:</em> 52 (4d12 + 26) Psychic damage, and the target has the Frightened condition until the end of its next turn; while Frightened this way it has the Stunned condition too. <em>Success:</em> Half damage only.", {"ability": "wis", "dc": 19, "dice": "4d12", "bonus": 26, "dtype": "psychic", "onSave": "half", "rech": 5}),
    feat("Debtors Gather", "Each Shrouded Mourner within 120 feet of Marrowley teleports to an empty space within 10 feet of a creature Marrowley can see and makes one Knife Fingers attack.", "bonus"),
    save("Response: Foreclose", "Marrowley points at one creature within 60 feet. The target makes a DC 19 Charisma saving throw. <em>Failure:</em> 13 (2d6 + 6) Necrotic damage. <em>Success:</em> No effect.", {"ability": "cha", "dc": 19, "dice": "2d6", "bonus": 6, "dtype": "necrotic", "onSave": "none", "activation": "special"})
  ] }));
// ---- The Spirit of Yule Yet to Come (Marrowley's jailer, not a boss; PL 12, Dur 6) ----
M.push(npc({ "name": "The Spirit of Yule Yet to Come", "slug": "the-spirit-of-yule-yet-to-come", "size": "huge", "type": "undead", "cr": 12, "ac": 20, "hp": 330, "speed": 0, "fly": 40, "abil": {"str": 22, "dex": 14, "con": 20, "int": 18, "wis": 20, "cha": 22}, "dr": ["bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison", "cold"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"], "senses": {"truesight": 120}, "langs": "understands all languages but never speaks", bio: P("The last and worst of the three spirits: a silent hooded shape that only points. It came to show Ambrose Marrowley his grave and was trapped in the vault when he bound himself into the Great Clock. It is his jailer, not his servant. When he falls, it bows and fades.") + ROW(119, 12, 6, 55, 25, "jailer"),
  items: [
    feat("Disposition: Witness", "Marrowley's jailer, not his ally: the Spirit stands between the party and the clock and points at whoever comes near it. It never speaks. When Marrowley falls, it bows and fades."),
    feat("Multiattack", "The Spirit makes two Grave Hand attacks."),
    attack("Grave Hand", "<em>Melee Attack Roll:</em> +12, reach 15 ft. <em>Hit:</em> 26 (2d10 + 15) Necrotic damage.", {"hit": 12, "dice": "2d10", "bonus": 15, "dtype": "necrotic", "reach": 15}),
    save("Show the Grave (Recharge 5\u20136)", "The Spirit points at one creature within 60 feet and shows it its own grave. The target makes a DC 19 Wisdom saving throw. <em>Failure:</em> 52 (4d12 + 26) Psychic damage, and the target has the Frightened condition until the end of its next turn; while Frightened this way it has the Stunned condition too. <em>Success:</em> Half damage only.", {"ability": "wis", "dc": 19, "dice": "4d12", "bonus": 26, "dtype": "psychic", "onSave": "half", "rech": 5})
  ] }));
// ---- Shrouded Mourner (ambusher; PL 12, Dur 2) ----
M.push(npc({ "name": "Shrouded Mourner", "slug": "shrouded-mourner", "size": "med", "type": "undead", "cr": 12, "ac": 16, "hp": 110, "speed": 0, "fly": 40, "abil": {"str": 10, "dex": 20, "con": 12, "int": 10, "wis": 14, "cha": 14}, "dr": ["acid", "fire", "lightning", "thunder", "bludgeoning", "piercing", "slashing"], "di": ["necrotic", "poison", "cold"], "ci": ["charmed", "exhaustion", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"], "senses": {"darkvision": 120}, "langs": "", bio: P("A faceless mourner from the funeral nobody came to. Mourners wait in the vault's shadows and strike from behind.") + ROW(120, 12, 2, 55, 21, "ambusher"),
  items: [
    feat("Disposition: Ambusher", "The mourner strikes whoever is not looking at it, then slips back into the shadows."),
    feat("Shadow Step", "The mourner teleports up to 30 feet to an unoccupied space in dim light or darkness.", "bonus"),
    attack("Knife Fingers", "<em>Melee Attack Roll:</em> +12, reach 5 ft. <em>Hit:</em> 22 (2d8 + 13) Necrotic damage.", {"hit": 12, "dice": "2d8", "bonus": 13, "dtype": "necrotic", "reach": 5}),
    attack("From Behind (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +12, reach 5 ft. <em>Hit:</em> 44 (4d10 + 22) Necrotic damage. The target's Speed is 0 until the end of its next turn.", {"hit": 12, "dice": "4d10", "bonus": 22, "dtype": "necrotic", "reach": 5, "rech": 5})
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
