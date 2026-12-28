// Builds the 5LKC-1 Vault of the Last Midnight monsters (run in the Foundry console as GM).
// Numbers come from BTLT Monster Design (HP, AC, hit, standard damage, alpha damage). Abilities follow claude/monster-design-rules.md:
// no setup, rare reactions that fire most rounds, every charged action has a target.
const MOD = "faight-beyond-the-last-torch", CODE = "5LKC-1", NAME = "5LKC-1: Vault of the Last Midnight";
const ART = `modules/${MOD}/assets/tokens/vault-of-the-last-midnight`;
let folder = game.folders.find(f => f.type === "Actor" && f.name === NAME);
if (!folder) folder = await Folder.create({ name: NAME, type: "Actor" });
const T = "icons/skills/targeting/crosshair-ringed-gray.webp";
const ICONS = {"Disposition: Flock": T, "Razor Peck": "icons/creatures/abilities/fangs-teeth-bite.webp", "Cuckoo's Shriek": "icons/magic/sonic/scream-wail-shout-teal.webp", "Disposition: Duelist": T, "Clock-Hand Blade": "icons/weapons/swords/scimitar-guard-gold.webp", "Stroke of the Hour": "icons/skills/melee/strike-sword-slashing-red.webp", "Disposition: Wrecker": T, "Pendulum Swing": "icons/weapons/maces/flail-ball-grey.webp", "Full Swing": "icons/skills/melee/strike-flail-destructive-yellow.webp", "Disposition: Artillery": T, "Toll": "icons/magic/sonic/explosion-shock-wave-teal.webp", "Midnight Peal": "icons/magic/sonic/explosion-impact-shock-wave.webp", "Disposition: Thirsting": T, "Dry Touch": "icons/magic/death/hand-withered-gray.webp", "Buried Hours": "icons/magic/earth/explosion-lava-stone-green.webp", "Init 10 (Epic Boss)": "icons/svg/clockwork.svg", "Epic Boss Resistance": "icons/magic/defensive/shield-barrier-deflect-teal.webp", "Response": "icons/magic/control/energy-stream-link-white.webp", "Response: Movement": "icons/magic/movement/trail-streak-impact-blue.webp", "The Stolen Hours": "icons/magic/time/hourglass-tilted-gray.webp", "Multiattack": "icons/skills/targeting/target-strike-triple-blue.webp", "Disposition: Unwilling to End": T, "Clock-Hand Scythe": "icons/weapons/sickles/scythe-curved-steel.webp", "Take Your Years": "icons/magic/time/clock-stopwatch-white-blue.webp", "Falling Hour": "icons/magic/time/clock-spinning-gold-pink.webp", "Response: Tick": "icons/magic/time/clock-analog-gray.webp"};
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
// ---- Clockwork Cuckoo (swarm; PL 8, Dur 3) ----
M.push(npc({ "name": "Clockwork Cuckoo", "slug": "clockwork-cuckoo", "size": "sm", "type": "construct", "cr": 8, "ac": 15, "hp": 107, "speed": 10, "fly": 50, "abil": {"str": 8, "dex": 18, "con": 12, "int": 3, "wis": 12, "cha": 6}, "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "", bio: P("A carved wooden cuckoo with brass feathers honed like razors. The guild made hundreds for its clocks; the Old Year woke them to keep the hours, and they dive at anyone who interrupts the count.") + ROW(121, 8, 3, 60, 10, "swarm"),
  items: [
    feat("Disposition: Flock", "The cuckoos all dive at the same target, the one who came through the door first."),
    attack("Razor Peck", "<em>Melee Attack Roll:</em> +11, reach 5 ft. <em>Hit:</em> 8 (2d4 + 3) Slashing damage.", {"hit": 11, "dice": "2d4", "bonus": 3, "dtype": "slashing", "reach": 5}),
    save("Cuckoo's Shriek (Recharge 5\u20136)", "The cuckoo shrieks the hour at one creature within 30 feet. The target makes a DC 14 Constitution saving throw. <em>Failure:</em> 16 (2d8 + 7) Thunder damage, and the target has the Deafened condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 14, "dice": "2d8", "bonus": 7, "dtype": "thunder", "onSave": "half", "rech": 5})
  ] }));
// ---- Hour Hand (duelist; PL 9, Dur 3) ----
M.push(npc({ "name": "Hour Hand", "slug": "hour-hand", "size": "med", "type": "construct", "cr": 9, "ac": 16, "hp": 120, "speed": 40, "abil": {"str": 14, "dex": 20, "con": 12, "int": 8, "wis": 12, "cha": 10}, "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "understands Common but speaks only in ticks", bio: P("A slim brass duelist built for the guild's parade clock, where it fenced the quarter hours for the crowd. The sword blades are the hands of a great clock, ground to an edge.") + ROW(122, 9, 3, 60, 21, "duelist"),
  items: [
    feat("Disposition: Duelist", "Each Hour Hand salutes, picks one opponent, and stays on that opponent."),
    attack("Clock-Hand Blade", "<em>Melee Attack Roll:</em> +11, reach 10 ft. <em>Hit:</em> 18 (2d8 + 9) Slashing damage.", {"hit": 11, "dice": "2d8", "bonus": 9, "dtype": "slashing", "reach": 10}),
    attack("Stroke of the Hour (Recharge 5\u20136)", "<em>Melee Attack Roll:</em> +11, reach 10 ft. <em>Hit:</em> 36 (4d8 + 18) Slashing damage. The target has the Prone condition.", {"hit": 11, "dice": "4d8", "bonus": 18, "dtype": "slashing", "reach": 10, "rech": 5})
  ] }));
// ---- Pendulum Brute (brute; PL 10, Dur 6) ----
M.push(npc({ "name": "Pendulum Brute", "slug": "pendulum-brute", "size": "lg", "type": "construct", "cr": 10, "ac": 20, "hp": 270, "speed": 30, "abil": {"str": 22, "dex": 8, "con": 20, "int": 3, "wis": 10, "cha": 5}, "di": ["poison", "psychic"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned"], "senses": {"darkvision": 60}, "langs": "", bio: P("An iron and oak hulk built from a longcase clock, made to lift bells in the foundry. It swings a brass pendulum weight as big as a barrel and does not tire.") + ROW(123, 10, 6, 40, 23, "brute"),
  items: [
    feat("Disposition: Wrecker", "The brute walks straight at the nearest creature and swings until it stops moving."),
    attack("Pendulum Swing", "<em>Melee Attack Roll:</em> +8, reach 15 ft. <em>Hit:</em> 21 (3d6 + 11) Bludgeoning damage. The target is pushed up to 10 feet straight away from the brute.", {"hit": 8, "dice": "3d6", "bonus": 11, "dtype": "bludgeoning", "reach": 15}),
    save("Full Swing (Recharge 5\u20136)", "The brute swings the weight in a full arc. Each enemy within 15 feet of it makes a DC 15 Dexterity saving throw. <em>Failure:</em> 42 (6d6 + 21) Bludgeoning damage, and the target has the Prone condition. <em>Success:</em> Half damage only.", {"ability": "dex", "dc": 15, "dice": "6d6", "bonus": 21, "dtype": "bludgeoning", "onSave": "half", "rech": 5, "tmpl": {"type": "circle", "size": "15", "units": "ft"}})
  ] }));
// ---- Bell Ringer (artillery; PL 11, Dur 4) ----
M.push(npc({ "name": "Bell Ringer", "slug": "bell-ringer", "size": "med", "type": "construct", "cr": 11, "ac": 18, "hp": 200, "speed": 30, "abil": {"str": 18, "dex": 12, "con": 16, "int": 8, "wis": 16, "cha": 10}, "di": ["poison", "psychic", "thunder"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned", "deafened"], "senses": {"darkvision": 60}, "langs": "understands Common but only tolls", bio: P("A bronze automaton with a cracked bell for a head. It rang the guild to work and to bed for ninety years. Now it strikes its own head with the hammer and aims the sound.") + ROW(124, 11, 4, 55, 18, "artillery"),
  items: [
    feat("Disposition: Artillery", "The Bell Ringers stay back and toll at whoever is casting spells."),
    attack("Toll", "<em>Ranged Attack Roll:</em> +11, range 60 ft. <em>Hit:</em> 18 (4d4 + 8) Thunder damage.", {"hit": 11, "dice": "4d4", "bonus": 8, "dtype": "thunder", "range": "ranged", "rng": [60, 120]}),
    save("Midnight Peal (Recharge 5\u20136)", "The Bell Ringer strikes its head with full force. Each enemy in a 30-foot Cone makes a DC 17 Constitution saving throw. <em>Failure:</em> 36 (4d8 + 18) Thunder damage, and the target has the Deafened and Prone conditions; it is Deafened until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 17, "dice": "4d8", "bonus": 18, "dtype": "thunder", "onSave": "half", "rech": 5, "tmpl": {"type": "cone", "size": "30", "units": "ft"}})
  ] }));
// ---- Sand Shade (controller; PL 11, Dur 3) ----
M.push(npc({ "name": "Sand Shade", "slug": "sand-shade", "size": "med", "type": "undead", "cr": 11, "ac": 17, "hp": 150, "speed": 40, "abil": {"str": 14, "dex": 16, "con": 14, "int": 8, "wis": 14, "cha": 14}, "dr": ["piercing", "slashing"], "di": ["necrotic", "poison"], "ci": ["charmed", "exhaustion", "frightened", "paralyzed", "petrified", "poisoned", "grappled", "prone", "restrained"], "senses": {"darkvision": 60}, "langs": "the languages it knew in life, in a whisper", bio: P("What is left of a townsman when every hour he had is stolen: a dry shape of pale sand. The shades drink the years of the living because they can still remember having some.") + ROW(125, 11, 3, 45, 14, "controller"),
  items: [
    feat("Disposition: Thirsting", "The shades spread out so that each has someone to drink from."),
    attack("Dry Touch", "<em>Melee Attack Roll:</em> +9, reach 5 ft. <em>Hit:</em> 14 (2d6 + 7) Necrotic damage.", {"hit": 9, "dice": "2d6", "bonus": 7, "dtype": "necrotic", "reach": 5}),
    save("Buried Hours (Recharge 5\u20136)", "Sand pours up around one creature within 30 feet. The target makes a DC 17 Strength saving throw. <em>Failure:</em> 28 (4d6 + 14) Necrotic damage, and the target has the Restrained condition. It repeats the save at the end of each of its turns, ending the condition on a success. <em>Success:</em> Half damage only.", {"ability": "str", "dc": 17, "dice": "4d6", "bonus": 14, "dtype": "necrotic", "onSave": "half", "rech": 5})
  ] }));
// ---- The Old Year (Epic Boss; PL 12, Dur 15) ----
M.push(npc({ "name": "The Old Year", "slug": "the-old-year", "size": "huge", "type": "fey", "cr": 12, "ac": 20, "hp": 825, "speed": 40, "abil": {"str": 22, "dex": 12, "con": 20, "int": 18, "wis": 20, "cha": 22}, "dr": ["necrotic"], "di": ["poison"], "ci": ["charmed", "exhaustion", "frightened", "poisoned"], "senses": {"truesight": 120}, "langs": "all", bio: P("The dying year in the shape of a ragged giant king, his robe sewn from torn calendar pages. Every year ends at midnight. This one found the clockmakers' vault, and in it a way to steal the hours of mortals and go on. He is proud, frightened and very tired; he will talk, but he will not agree to end.") + ROW(126, 12, 15, 55, 25, "Epic Boss"),
  items: [
    feat("Init 10 (Epic Boss)", "The Old Year never rolls initiative. On initiative count 10 he rolls for recharges, then moves up to his Speed and takes one action and one Bonus Action."),
    feat("Epic Boss Resistance", "While the great hourglass stands, if the Old Year fails a saving throw, he can choose to succeed instead. He has Advantage on saving throws against effects that would remove him from the fight."),
    feat("The Stolen Hours", "The great golden hourglass in the room holds every hour he has stolen (AC 15, 60 Hit Points, immune to Poison and Psychic damage). A creature within 5 feet of it can also take an action to topple it (DC 16 Strength (Athletics) check). When it breaks, the Old Year takes 52 Force damage and loses Epic Boss Resistance."),
    feat("Response", "After each player character's turn, the Old Year takes one Response (one only, not one per enemy). Each Response other than Movement deals 13 (2d6 + 6) damage, half a standard hit, to its target."),
    feat("Response: Movement", "The Old Year moves up to half his Speed without provoking Opportunity Attacks.", "special"),
    feat("Disposition: Unwilling to End", "The Old Year goes for whoever is nearest the great hourglass."),
    feat("Multiattack", "The Old Year makes two Clock-Hand Scythe attacks."),
    attack("Clock-Hand Scythe", "<em>Melee Attack Roll:</em> +12, reach 15 ft. <em>Hit:</em> 26 (4d6 + 12) Slashing damage.", {"hit": 12, "dice": "4d6", "bonus": 12, "dtype": "slashing", "reach": 15}),
    save("Take Your Years (Recharge 5\u20136)", "The Old Year points at one creature within 60 feet and pulls the years out of it as golden sand. The target makes a DC 19 Constitution saving throw. <em>Failure:</em> 52 (6d8 + 25) Necrotic damage, and the target has the Restrained condition until the end of its next turn. <em>Success:</em> Half damage only.", {"ability": "con", "dc": 19, "dice": "6d8", "bonus": 25, "dtype": "necrotic", "onSave": "half", "rech": 5}),
    save("Falling Hour", "A bronze clock numeral drops from the dark onto a point within 60 feet. Each enemy within 10 feet of that point makes a DC 19 Dexterity saving throw. <em>Failure:</em> 13 (2d6 + 6) Bludgeoning damage. <em>Success:</em> No effect.", {"ability": "dex", "dc": 19, "dice": "2d6", "bonus": 6, "dtype": "bludgeoning", "onSave": "none", "activation": "bonus", "tmpl": {"type": "circle", "size": "10", "units": "ft"}}),
    save("Response: Tick", "The Old Year counts one second aloud at one creature within 60 feet. The target makes a DC 19 Wisdom saving throw. <em>Failure:</em> 13 (2d6 + 6) Psychic damage. <em>Success:</em> No effect.", {"ability": "wis", "dc": 19, "dice": "2d6", "bonus": 6, "dtype": "psychic", "onSave": "none", "activation": "special"})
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
