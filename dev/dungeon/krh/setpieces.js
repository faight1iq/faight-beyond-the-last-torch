// 5LJW-2 set piece (run in Foundry as GM, after build_scene.js):
// - room 15: the Naughty List on its iron lectern against the south wall, drawn on the map. This places its light, flagged role "naughty-list".
//   When the heroes tear or burn the Naughty List, delete this light (the boss loses Epic Boss Resistance).
// Re-running replaces it.
const MOD = "faight-beyond-the-last-torch";
const sc = game.scenes.find(s => s.getFlag(MOD, "adventure") === "5LJW-2" && s.getFlag(MOD, "role") === "dungeon-scene");
if (!sc) throw new Error("5LJW-2 scene not found");
const oldL = sc.lights.filter(l => l.getFlag(MOD, "role") === "naughty-list").map(l => l.id);
if (oldL.length) await sc.deleteEmbeddedDocuments("AmbientLight", oldL);
await sc.createEmbeddedDocuments("AmbientLight", [{ x: 6860, y: 6600, config: { dim: 20, bright: 5, color: "#ff3a2a", alpha: 0.45, animation: { type: "pulse", speed: 2, intensity: 3 } },
  flags: { [MOD]: { role: "naughty-list", room: 15 } } }]);
return { light: sc.lights.filter(l => l.getFlag(MOD, "role") === "naughty-list").length };
