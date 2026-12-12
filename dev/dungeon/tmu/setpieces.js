// 5LJW-1 set piece (run in Foundry as GM, after build_scene.js):
// - room 12: the Great Mainspring against the east wall, drawn on the map. This places its light, flagged role "great-mainspring".
//   When the heroes stop the Great Mainspring, delete this light (the boss loses Epic Boss Resistance).
// Re-running replaces it.
const MOD = "faight-beyond-the-last-torch";
const sc = game.scenes.find(s => s.getFlag(MOD, "adventure") === "5LJW-1" && s.getFlag(MOD, "role") === "dungeon-scene");
if (!sc) throw new Error("5LJW-1 scene not found");
const oldL = sc.lights.filter(l => l.getFlag(MOD, "role") === "great-mainspring").map(l => l.id);
if (oldL.length) await sc.deleteEmbeddedDocuments("AmbientLight", oldL);
await sc.createEmbeddedDocuments("AmbientLight", [{ x: 10150, y: 4250, config: { dim: 20, bright: 5, color: "#9fd0ff", alpha: 0.45, animation: { type: "pulse", speed: 2, intensity: 3 } },
  flags: { [MOD]: { role: "great-mainspring", room: 12 } } }]);
return { light: sc.lights.filter(l => l.getFlag(MOD, "role") === "great-mainspring").length };
