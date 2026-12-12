// 5LJW-3 set piece (run in Foundry as GM, after build_scene.js):
// - room 11: the Yule log burning in the great hearth on the west wall, drawn on the map. This places its light, flagged role "yule-log".
//   When the heroes put out the Yule log, delete this light (the boss loses Epic Boss Resistance).
// Re-running replaces it.
const MOD = "faight-beyond-the-last-torch";
const sc = game.scenes.find(s => s.getFlag(MOD, "adventure") === "5LJW-3" && s.getFlag(MOD, "role") === "dungeon-scene");
if (!sc) throw new Error("5LJW-3 scene not found");
const oldL = sc.lights.filter(l => l.getFlag(MOD, "role") === "yule-log").map(l => l.id);
if (oldL.length) await sc.deleteEmbeddedDocuments("AmbientLight", oldL);
await sc.createEmbeddedDocuments("AmbientLight", [{ x: 529, y: 3760, config: { dim: 40, bright: 15, color: "#ff8a3a", alpha: 0.45, animation: { type: "torch", speed: 2, intensity: 3 } },
  flags: { [MOD]: { role: "yule-log", room: 11 } } }]);
return { light: sc.lights.filter(l => l.getFlag(MOD, "role") === "yule-log").length };
