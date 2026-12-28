// Builds a dungeon's journals and scene in the world from dev/dungeon/<key>/ (run in the Foundry console as GM):
//   const run = new (Object.getPrototypeOf(async function(){}).constructor)("cfg", await (await fetch('/modules/faight-beyond-the-last-torch/dev/dungeon/build_scene.js?'+Date.now())).text());
//   await run({ key: "hvs", code: "5LEI-2", name: "Halls of the Void Savant", slug: "halls-of-the-void-savant" });
//   other modules: add mod: "<module id>" (default faight-beyond-the-last-torch)
// Grid: 70 px = 2.5 ft from 5LGX-1 on (the map art stays 140 px = 5 ft; a Medium token fills one 70 px square).
//   Pass cfg.gridPx: 140, cfg.gridFt: 5 for the old 5-ft grid.
// 5LK5-1 Marrowley Manor uses gridPx: 140, gridFt: 2.5 (John, 2026-12-28): its props were drawn about twice size, so the grid was doubled instead.
// Needs: <key>/scene.json (scenedata.py), optional <key>/water.json (water.py), <key>/rooms.json, <key>/lore.md, map tiles assets/scenes/<slug>/<slug>-q{ix}{iy}.webp,
// monster actors flagged {adventure: code, slug}, items flagged {adventure: code, room}.
const MOD = cfg.mod || "faight-beyond-the-last-torch";   // module id: pass cfg.mod for other modules (e.g. "faight-anchester-by-torchlight")
const { key, code, name, slug } = cfg;
const NAME = `${code}: ${name}`;
const BASE = `modules/${MOD}/dev/dungeon/${key}`;   // inputs live in the module's own dev/dungeon/<key>/
const get = async (f, json = true) => { const r = await fetch(`/${BASE}/${f}?${Date.now()}`); return json ? r.json() : r.text(); };
// Multi-floor dungeons (5LH3-1): cfg.floor ("ground", "basement", "upper") and cfg.floorName ("Ground Floor") build one scene per floor
// from scene-<floor>.json and rooms-<floor>.json. The overview is made by the floor with cfg.overview: true; every floor rebuilds the index.
const FL = cfg.floor, sfx = FL ? `-${FL}` : "";
const S = await get(`scene${sfx}.json`), ROOMS = await get(`rooms${sfx}.json`), LORE = await get("lore.md", false);
const sameFloor = (d) => !FL || d.getFlag(MOD, "floor") === FL;
const folder = (type) => game.folders.find(f => f.type === type && f.name === NAME);
for (const t of ["JournalEntry", "Scene"]) if (!folder(t)) await Folder.create({ name: NAME, type: t });
const report = {};

// ---------- journals ----------
for (const j of game.journal.filter(j => j.getFlag(MOD, "adventure") === code && sameFloor(j) && (!FL || j.getFlag(MOD, "role") !== "overview" || cfg.overview))) await j.delete();
const md = (s) => s.replace(/^### (.*)$/gm, "<h3>$1</h3>").replace(/^## (.*)$/gm, "<h2>$1</h2>").replace(/^# (.*)$/gm, "<h1>$1</h1>")
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")
  .split(/\n{2,}/).map(b => /^<h\d/.test(b) ? b : /^- /m.test(b) ? "<ul>" + b.split("\n").map(l => `<li>${l.replace(/^- /, "")}</li>`).join("") + "</ul>" : `<p>${b.replace(/\n/g, " ")}</p>`).join("");
// "## Read-aloud" in lore.md (John, 2026-11-05): the players' introduction, shown first as a read-aloud block
const RA = LORE.match(/^## Read-aloud\n([\s\S]*?)(?=\n## |$)/m);
const readAloud = RA ? `<blockquote class="read-aloud"><p><em>${RA[1].trim().replace(/\n+/g, " ")}</em></p></blockquote>` : "";
const LORE_BODY = RA ? LORE.replace(RA[0], "") : LORE;
const overview = (FL && !cfg.overview) ? game.journal.find(j => j.getFlag(MOD, "adventure") === code && j.getFlag(MOD, "role") === "overview") : await JournalEntry.create({ name: `${name} — Overview`, folder: folder("JournalEntry").id,
  flags: { [MOD]: { adventure: code, role: "overview", ...(FL ? { floor: FL } : {}) } }, pages: [{ name: "Overview", type: "text", text: { content: md(LORE_BODY).replace(/(<\/h1>)/, "$1" + readAloud) } }] });
const actors = Object.fromEntries(game.actors.filter(a => a.getFlag(MOD, "adventure") === code).map(a => [a.name, a]));
const items = game.items.filter(i => i.getFlag(MOD, "adventure") === code && (!FL || !i.getFlag(MOD, "floor") || i.getFlag(MOD, "floor") === FL));
const link = (html, room) => {
  for (const [n, a] of Object.entries(actors)) html = html.replaceAll(`<strong>${n}</strong>`, `@UUID[Actor.${a.id}]{${n}}`).replaceAll(`<strong>${n}s</strong>`, `@UUID[Actor.${a.id}]{${n}s}`);
  // items: the copy found in this room first, then any mention of a story item elsewhere
  for (const i of [...items.filter(i => i.getFlag(MOD, "room") === room), ...items.filter(i => i.getFlag(MOD, "story"))]) html = html.replace(`<strong>${i.name}</strong>`, `@UUID[Item.${i.id}]{${i.name}}`);
  return html;
};
const journals = {};
for (const r of ROOMS) {
  const html = `<blockquote class="read-aloud"><p><em>${r.read}</em></p></blockquote><h2>DM Notes</h2>${link(r.notes, r.n)}${r.containers?.length ? "<h3>Other containers</h3><ul>" + r.containers.map(([a, b]) => `<li><strong>${a}:</strong> ${b}</li>`).join("") + "</ul>" : ""}<hr><p>Back to @UUID[JournalEntry.${overview.id}]{${name} — Overview}.</p>`;
  journals[r.n] = await JournalEntry.create({ name: r.code ? `${r.code} ${r.name}` : `${String(r.n).padStart(2, "0")}. ${r.name}`, folder: folder("JournalEntry").id,
    flags: { [MOD]: { adventure: code, role: "room", room: r.n, ...(FL ? { floor: FL, code: r.code } : {}) } }, pages: [{ name: r.name, type: "text", text: { content: html } }] });
}
if (FL) {   // index of every floor built so far, in floor order, replacing any earlier index
  const ORDER = cfg.floors || ["ground", "basement", "upper"], NAMES = cfg.floorNames || { ground: "Ground Floor", basement: "Basement", upper: "Upper Floor" };   // 5LK5-1: cfg.floors / cfg.floorNames for other floor sets
  const all = game.journal.filter(j => j.getFlag(MOD, "adventure") === code && j.getFlag(MOD, "role") === "room");
  const pg = overview.pages.contents[0];
  const base = pg.getFlag(MOD, "base") ?? pg.text.content;
  if (!pg.getFlag(MOD, "base")) await pg.setFlag(MOD, "base", base);
  const idx = ORDER.map(f => { const js = all.filter(j => j.getFlag(MOD, "floor") === f).sort((a, b) => a.getFlag(MOD, "room") - b.getFlag(MOD, "room"));
    return js.length ? `<h2>${NAMES[f]}</h2><ul>` + js.map(j => `<li>@UUID[JournalEntry.${j.id}]{${j.name}}</li>`).join("") + "</ul>" : ""; }).join("");
  await pg.update({ "text.content": base + idx });
} else {
const index = "<h2>Rooms</h2><ol>" + ROOMS.map(r => `<li>@UUID[JournalEntry.${journals[r.n].id}]{${r.name}}</li>`).join("") + "</ol>";
await overview.pages.contents[0].update({ "text.content": overview.pages.contents[0].text.content + index });
}
report.journals = 1 + ROOMS.length;

// ---------- scene ----------
for (const s of game.scenes.filter(s => s.getFlag(MOD, "adventure") === code && sameFloor(s))) await s.delete();
const art = `modules/${MOD}/assets/scenes/${slug}`;
const scene = await Scene.create({
  name: FL ? `${name} — ${cfg.floorName}` : name, folder: folder("Scene").id, navName: FL ? cfg.floorName : undefined, width: S.width, height: S.height, padding: 0, backgroundColor: "#000000",
  grid: { type: 0, size: cfg.gridPx ?? 70, distance: cfg.gridFt ?? 2.5, units: "ft" }, tokenVision: true, fog: { exploration: true },
  environment: { darknessLevel: 1, globalLight: { enabled: false } },
  flags: { [MOD]: { adventure: code, role: (!FL || FL === "ground") ? "dungeon-scene" : "dungeon-floor", slug, entrance: S.entrance, ...(FL ? { floor: FL } : {}) } }
});
await scene.createEmbeddedDocuments("Tile", S.tiles.map(t => ({ texture: { src: `${art}/${slug}${sfx}-${t.img}.webp` }, x: t.x, y: t.y, width: t.w, height: t.h, locked: true, elevation: 0, sort: 0,
  flags: { [MOD]: { role: "map" } } })));
// animated water (water.py), just above the map tiles; optional
const WATER = await fetch(`/${BASE}/water${sfx}.json?${Date.now()}`).then(r => r.ok ? r.json() : []).catch(() => []);
if (WATER.length) await scene.createEmbeddedDocuments("Tile", WATER.map(t => ({ texture: { src: `${art}/${t.img}` }, x: t.x, y: t.y, width: t.w, height: t.h,
  locked: true, elevation: 0, sort: 1, video: { autoplay: true, loop: true, volume: 0 }, flags: { [MOD]: { role: "water" } } })));
report.water = WATER.length;
await scene.createEmbeddedDocuments("Wall", S.walls.map(w => ({ c: w.c, door: w.door ?? 0, ds: w.ds ?? 0, flags: w.flags ?? {},
  ...(w.sight != null ? { sight: w.sight, light: w.light ?? w.sight, sound: w.sound ?? w.sight } : {}) })));   // columns are terrain walls (Limited)
await scene.createEmbeddedDocuments("Note", S.notes.map(n => ({ x: n.x, y: n.y, entryId: journals[n.n].id, pageId: journals[n.n].pages.contents[0].id,
  text: n.code ?? String(n.n), iconSize: 40, fontSize: 32, texture: { src: "icons/svg/book.svg" }, global: false })));
await scene.createEmbeddedDocuments("AmbientLight", S.lights.map(l => ({ x: l.x, y: l.y, config: { dim: l.dim, bright: l.bright, color: l.color, alpha: 0.35, animation: { type: "torch", speed: 2, intensity: 2 } },
  flags: { [MOD]: { role: l.role || "glow", room: l.room } } })));   // candles.py adds role "candle" (one light per drawn candle group)
const bySlug = Object.fromEntries(Object.values(actors).map(a => [a.getFlag(MOD, "slug"), a]));
const toks = [];
for (const t of S.tokens) {
  const a = bySlug[t.slug]; if (!a) continue;
  const td = await a.getTokenDocument({ x: t.x, y: t.y, hidden: cfg.visibleTokens ? false : true, flags: { [MOD]: { room: t.room } } });
  toks.push(td.toObject());
}
await scene.createEmbeddedDocuments("Token", toks);
report.tokens = toks.length;

// ---------- traps (Monk's Active Tiles + Monk's TokenBar) ----------
const deact = () => ({ id: foundry.utils.randomID(), action: "activate", data: { entity: { id: "tile", name: "This Tile" }, collection: "tiles", activate: "deactivate" } });
const cur = { id: "previous", name: "Current Tokens" };
const trapTiles = S.traps.map(t => {
  const fail = [{ id: foundry.utils.randomID(), action: "hurtheal", data: { entity: cur, value: `-[[${t.dice}]]`, chatMessage: true, rollmode: "roll", showdice: true } }];
  if (t.effect) fail.push({ id: foundry.utils.randomID(), action: "activeeffect", data: { entity: cur, effectid: t.effect, addeffect: "add", altereffect: "" } });
  const actions = [
    { id: foundry.utils.randomID(), action: "monks-tokenbar.requestroll", data: { entity: { id: "token", name: "Triggering Token" }, request: `save:${t.save}`, dc: String(t.dc), flavor: t.flavor, rollmode: "roll", silent: true, fastforward: false, usetokens: "all", continue: "always" } },
    { id: foundry.utils.randomID(), action: "monks-tokenbar.filterrequest", data: { failed: "fail", passed: "pass", resume: "" } },
    { id: foundry.utils.randomID(), action: "anchor", data: { tag: "fail", stop: true } }, ...fail, deact(),
    { id: foundry.utils.randomID(), action: "anchor", data: { tag: "pass", stop: true } },
    { id: foundry.utils.randomID(), action: "hurtheal", data: { entity: cur, value: `-[[floor((${t.dice})/2)]]`, chatMessage: true, rollmode: "roll", showdice: true } }, deact()
  ];
  // Door and container traps fire when someone opens or investigates the thing, never from walking over floor
  // (John, 2026-12-26): a small tile on the door or the chest, Click trigger for the GM (select the hero's token,
  // click the tile); a door trap also fires from traps.js when its flagged door is opened.
  const onObject = t.kind === "door" || t.kind === "container";
  let [x, y, w, h] = t.px;
  if (onObject) {
    const cx = x + w / 2, cy = y + h / 2;
    let tx = cx, ty = cy;
    if (t.kind === "container" && t.chest) { tx = t.chest[0]; ty = t.chest[1]; }        // chest centre in scene px, when known
    else if (t.kind === "container") {                                                   // stand area in front of the chest: the chest is on its far side from the room centre
      const r = S.rooms?.[t.room]?.rect; if (r) { const rcx = (r[0] + 1 + r[2] / 2) * 280, rcy = (r[1] + 1 + r[3] / 2) * 280;
        if (w >= h) ty = cy + Math.sign(cy - rcy) * (h / 2 + 35); else tx = cx + Math.sign(cx - rcx) * (w / 2 + 35); }
    }
    x = Math.round(tx - 70); y = Math.round(ty - 70); w = 140; h = 140;
  }
  return { texture: { src: `modules/${MOD}/assets/tiles/trap-red.webp`, tint: "#ff0000" }, alpha: 0.7, hidden: true, x, y, width: w, height: h,
    flags: { [MOD]: { role: "trap", room: t.room, trap: t.name, kind: t.kind ?? "floor", spotDC: t.spotDC ?? t.dc, ...(t.object ? { object: t.object } : {}) },
      "monks-active-tiles": { active: true, trigger: onObject ? ["click"] : ["enter"], restriction: onObject ? "gm" : "player", controlled: "all", pertoken: false, minrequired: 0, chance: 100, actions, name: t.name } } };
});
if (S.teleport) {
  const t = S.teleport;
  trapTiles.push({ texture: { src: `modules/${MOD}/assets/tiles/trap-red.webp`, tint: "#8a5cff" }, alpha: 0.7, hidden: true, x: t.px[0], y: t.px[1], width: t.px[2], height: t.px[3],
    flags: { [MOD]: { role: "teleport", room: t.room },
      "monks-active-tiles": { active: true, trigger: ["enter"], restriction: "player", controlled: "all", pertoken: false, minrequired: 0, chance: 100, name: "Hearth of Leaving",
        actions: [{ id: foundry.utils.randomID(), action: "teleport", data: { entity: { id: "token", name: "Triggering Token" }, location: { x: t.dest[0] + 70, y: t.dest[1] + 70, sceneId: scene.id }, position: "center", remotesnap: true, animatepan: false, triggerremote: false, deletesource: false, preservesettings: false, avoidtokens: true, colour: "#8a5cff" } }] } } });
}
await scene.createEmbeddedDocuments("Tile", trapTiles);
// door traps: flag the door wall nearest the trap tile so traps.js fires the trap when that door is opened
for (const t of scene.tiles.filter(t => t.getFlag(MOD, "kind") === "door")) {
  const cx = t.x + t.width / 2, cy = t.y + t.height / 2;
  const d = scene.walls.filter(w => w.door > 0).map(w => [w, Math.hypot((w.c[0] + w.c[2]) / 2 - cx, (w.c[1] + w.c[3]) / 2 - cy)]).sort((a, b) => a[1] - b[1])[0];
  if (d && d[1] < 420) { await d[0].update({ [`flags.${MOD}.trap`]: t.getFlag(MOD, "trap") });
    await t.update({ x: Math.round((d[0].c[0] + d[0].c[2]) / 2 - t.width / 2), y: Math.round((d[0].c[1] + d[0].c[3]) / 2 - t.height / 2) }); }   // the tile sits on the door itself
  else report.doorTrapUnlinked = (report.doorTrapUnlinked ?? []).concat(t.getFlag(MOD, "trap"));
}
report.traps = trapTiles.length;
report.scene = scene.id; report.walls = scene.walls.size; report.notes = scene.notes.size; report.overview = overview.id;
return report;
