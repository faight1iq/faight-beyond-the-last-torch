// 5LK5-1 set piece (run in Foundry as GM, after build_scene.js has built the basement):
// - Vault of the Great Clock (basement room 2): the three iron clock weights hanging on the north wall, drawn on the map.
//   One small cold light on each, flagged role "clock-weight" (n 1-3). When a weight falls, delete its light; when all three are gone Marrowley loses Epic Boss Resistance.
// Re-running replaces them.
const MOD = "faight-beyond-the-last-torch";
const sc = game.scenes.find(s => s.getFlag(MOD, "adventure") === "5LK5-1" && s.getFlag(MOD, "floor") === "basement");
if (!sc) throw new Error("5LK5-1 basement scene not found");
const old = sc.lights.filter(l => l.getFlag(MOD, "role") === "clock-weight").map(l => l.id);
if (old.length) await sc.deleteEmbeddedDocuments("AmbientLight", old);
const W = [[3533, 6130], [3610, 6150], [3682, 6130]];   // measured on the finished art, 2026-12-27
await sc.createEmbeddedDocuments("AmbientLight", W.map(([x, y], i) => ({ x, y, config: { dim: 7.5, bright: 2.5, color: "#7fb4ff", alpha: 0.5, animation: { type: "pulse", speed: 2, intensity: 4 } },
  flags: { [MOD]: { role: "clock-weight", n: i + 1, room: 2 } } })));
return { weights: sc.lights.filter(l => l.getFlag(MOD, "role") === "clock-weight").length };
