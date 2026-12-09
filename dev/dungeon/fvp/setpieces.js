// 5LJS-1 set pieces (run in Foundry as GM, after build_scene.js):
// - room 7: the Proud Leaf on Proudtusk's frost altar (north wall), with its golden light.
//   Pulling the Leaf: delete the tile and light (or set the tile hidden) when a hero pulls it free.
// Re-running replaces them.
const MOD = "faight-beyond-the-last-torch";
const sc = game.scenes.find(s => s.getFlag(MOD, "adventure") === "5LJS-1" && s.getFlag(MOD, "role") === "dungeon-scene");
if (!sc) throw new Error("5LJS-1 scene not found");
const old = sc.tiles.filter(t => t.getFlag(MOD, "role") === "proud-leaf").map(t => t.id);
if (old.length) await sc.deleteEmbeddedDocuments("Tile", old);
const oldL = sc.lights.filter(l => l.getFlag(MOD, "role") === "proud-leaf-light").map(l => l.id);
if (oldL.length) await sc.deleteEmbeddedDocuments("AmbientLight", oldL);
const IMG = "icons/magic/nature/leaf-glow-maple-orange-purple.webp";
const [x, y] = [3220, 390];   // frost altar against the north wall of room 7 (x 2800-3640, y 280-2240)
await sc.createEmbeddedDocuments("Tile", [{ texture: { src: IMG }, x: x - 35, y: y - 35, width: 70, height: 70, elevation: 0, sort: 5, locked: false, alpha: 0.85,
  flags: { [MOD]: { role: "proud-leaf", room: 7 } } }]);
await sc.createEmbeddedDocuments("AmbientLight", [{ x, y, config: { dim: 40, bright: 20, color: "#ffd36b", alpha: 0.4, animation: { type: "torch", speed: 2, intensity: 2 } },
  flags: { [MOD]: { role: "proud-leaf-light", room: 7 } } }]);
return { leaf: sc.tiles.filter(t => t.getFlag(MOD, "role") === "proud-leaf").length, light: sc.lights.filter(l => l.getFlag(MOD, "role") === "proud-leaf-light").length };
