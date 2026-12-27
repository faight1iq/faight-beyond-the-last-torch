// Links the floors of a multi-floor dungeon: a staircase tile on each stair with a Stairways stairway on top of it.
// (5LK5-1 after-action: Monk's Active Tiles teleports did not work at the table; John's rule is a stair tile plus a
// Stairways clickable on top. Replaces link_floors.js.)
// Run in the Foundry console as GM after build_scene.js has built every floor:
//   cfg = { key: "mmm", code: "5LK5-1", floors: ["basement","ground","upper","attic"] (lowest first),
//           floorNames: { ground: "Ground Floor", ... }, stairTile: "<path>" (optional) }
// Reads dev/dungeon/<key>/links.json: [[{floor, id, rect:[x,y,w,h], secret}, {...}], ...] (scene pixels).
// Stairways reads scene.flags.stairways.data AND keeps its own embedded collection; write the flag, then redraw
// the canvas (canvas.draw) so the placeables match. Records carry flags.<mod>.role = "floor-link" (ship.js keeps them).
const MOD = cfg.mod || "faight-beyond-the-last-torch", code = cfg.code;
const FLOORS = cfg.floors || ["basement", "ground", "upper"];
const NAMES = Object.assign({ ground: "Ground Floor", basement: "Basement", upper: "Upper Floor", attic: "Attic" }, cfg.floorNames || {});
const TILE = cfg.stairTile || `modules/${MOD}/assets/tiles/stairs-sandstone.webp`;
const ICON = "modules/stairways/icons/stairway.svg";
const LINKS = await (await fetch(`/modules/${MOD}/dev/dungeon/${cfg.key}/links.json?${Date.now()}`)).json();
const scene = f => game.scenes.find(s => s.getFlag(MOD, "adventure") === code && s.getFlag(MOD, "floor") === f);
const rec = (d) => ({ scene: null, name: "", label: "", icon: ICON, textColor: null, fontFamily: null, fontSize: 28,
  width: 1.5, height: 1.5, disabled: false, hidden: false, animate: false, partnerSceneLabel: false, flags: {}, ...d });
const data = {}, tiles = {};
for (const f of FLOORS) {
  const s = scene(f); if (!s) continue;
  data[s.id] = (s.flags.stairways?.data ?? []).filter(r => r.flags?.[MOD]?.role !== "floor-link");
  tiles[s.id] = [];
  const old = s.tiles.filter(t => ["stair-link", "stair-tile"].includes(t.getFlag(MOD, "role"))).map(t => t.id);   // old MATT teleports go too
  if (old.length) await s.deleteEmbeddedDocuments("Tile", old);
}
let n = 0;
for (const pair of LINKS) {
  const name = `${code}-${pair[0].id}-${pair[1].id}`;
  for (const [from, to] of [[pair[0], pair[1]], [pair[1], pair[0]]]) {
    const src = scene(from.floor), dst = scene(to.floor); if (!src || !dst) continue;
    const [x, y, w, h] = from.rect;
    const up = FLOORS.indexOf(to.floor) > FLOORS.indexOf(from.floor);
    const label = from.secret ? "Secret passage" : `${up ? "Up" : "Down"} to the ${NAMES[to.floor] ?? to.floor}`;
    if (!from.secret) tiles[src.id].push({ texture: { src: TILE }, x, y, width: w, height: h, locked: true, elevation: 0, sort: 5,
      flags: { [MOD]: { role: "stair-tile", link: `${from.id}->${to.id}` } } });
    data[src.id].push(rec({ _id: foundry.utils.randomID(16), x: x + w / 2, y: y + h / 2, name, scene: dst.id, label,
      hidden: !!(from.secret && from.floor === "ground"), flags: { [MOD]: { role: "floor-link", link: `${from.id}->${to.id}`, ...(from.secret ? { secret: true } : {}) } } }));
    n++;
  }
}
for (const sid of Object.keys(data)) {
  const s = game.scenes.get(sid);
  if (tiles[sid].length) await s.createEmbeddedDocuments("Tile", tiles[sid]);
  await s.update({ "flags.stairways.data": data[sid] });
}
if (canvas.scene && data[canvas.scene.id]) await canvas.draw();
// check: every floor-link has exactly one partner on its target scene
const bad = [];
for (const sid of Object.keys(data)) for (const r of game.scenes.get(sid).flags.stairways?.data ?? []) {
  if (r.flags?.[MOD]?.role !== "floor-link") continue;
  const others = (game.scenes.get(r.scene)?.flags.stairways?.data ?? []).filter(o => o.name === r.name);
  if (others.length !== 1) bad.push(`${game.scenes.get(sid).getFlag(MOD, "floor")}: ${r.label} (${others.length} partners)`);
}
return { stairways: n, bad, perScene: Object.fromEntries(Object.keys(data).map(k => [game.scenes.get(k).getFlag(MOD, "floor"), data[k].length])) };
