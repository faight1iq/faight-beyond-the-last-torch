// 5LKC-1 set piece (run in Foundry as GM, after build_scene.js): the great golden hourglass drawn in room 13.
// Places its light, flagged role "great-hourglass". When the heroes break the hourglass, delete this light (the Old Year loses Epic Boss Resistance).
// Re-running replaces it.
const MOD = "faight-beyond-the-last-torch";
const sc = game.scenes.find(s => s.getFlag(MOD, "adventure") === "5LKC-1" && s.getFlag(MOD, "role") === "dungeon-scene");
if (!sc) throw new Error("5LKC-1 scene not found");
const oldL = sc.lights.filter(l => l.getFlag(MOD, "role") === "great-hourglass").map(l => l.id);
if (oldL.length) await sc.deleteEmbeddedDocuments("AmbientLight", oldL);
await sc.createEmbeddedDocuments("AmbientLight", [{ x: 2819, y: 1725, config: { dim: 40, bright: 20, color: "#ffd24a", alpha: 0.45, animation: { type: "pulse", speed: 2, intensity: 3 } },
  flags: { [MOD]: { role: "great-hourglass", room: 13 } } }]);
return { light: sc.lights.filter(l => l.getFlag(MOD, "role") === "great-hourglass").length };
