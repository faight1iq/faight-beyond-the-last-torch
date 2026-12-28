// Validates the module's compendium packs after the final pack capture (Foundry closed).
// usage (from the module folder):  node dev/validate_packs.mjs <CODE> [<CODE> ...]
//   e.g. node dev/validate_packs.mjs 5LJS-1
// Needs classic-level:  npm install --no-save classic-level   (run in a temp folder or with --prefix; never commit node_modules)
// It copies packs/ to a temp folder and opens ONLY the copy (opening a LevelDB folder rewrites it). Exit code 1 on any failure.
import { ClassicLevel } from "classic-level";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";

const codes = process.argv.slice(2);
if (!codes.length) { console.error("usage: node dev/validate_packs.mjs <CODE> [...]"); process.exit(2); }
const MOD = "faight-beyond-the-last-torch";
const root = process.cwd(), packs = path.join(root, "packs");
const fail = []; const ok = (c, msg) => { console.log(`${c ? "PASS" : "FAIL"}  ${msg}`); if (!c) fail.push(msg); };

// 1. CURRENT files: LF only, naming the MANIFEST in the same folder
for (const p of fs.readdirSync(packs)) {
  const dir = path.join(packs, p), cur = path.join(dir, "CURRENT");
  if (!fs.existsSync(cur)) { ok(false, `${p}: CURRENT missing`); continue; }
  const txt = fs.readFileSync(cur, "latin1"), man = fs.readdirSync(dir).filter(f => f.startsWith("MANIFEST-"));
  ok(!txt.includes("\r") && /^MANIFEST-\d+\n$/.test(txt) && man.includes(txt.trim()), `${p}: CURRENT is "${txt.trim()}" (LF only, file present: ${man.join(",")})`);
}

// 2. copy packs to temp, skipping LOCK/LOG
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "btlt-packs-"));
for (const p of fs.readdirSync(packs)) {
  fs.mkdirSync(path.join(tmp, p));
  for (const f of fs.readdirSync(path.join(packs, p))) if (!["LOCK", "LOG", "LOG.old"].includes(f)) fs.copyFileSync(path.join(packs, p, f), path.join(tmp, p, f));
}
const readAll = async (p) => {
  const db = new ClassicLevel(path.join(tmp, p), { keyEncoding: "utf8", valueEncoding: "json" });
  const out = []; for await (const [k, v] of db.iterator()) out.push([k, v]); await db.close(); return out;
};

// 3. each Adventure
const adv = (await readAll(MOD)).filter(([k]) => k.startsWith("!adventures!")).map(([, v]) => v);
const allIds = new Map();   // _id -> pack, across the standalone packs, for duplicate checks
for (const p of ["actors", "items", "journals", "scenes"]) for (const [k, v] of await readAll(p)) if (/^!(actors|items|journal|scenes)!/.test(k)) allIds.set(v._id, p);
for (const code of codes) {
  const a = adv.find(x => x.name?.startsWith(`${code}:`));
  ok(!!a, `${code}: Adventure present${a ? ` — "${a.name}" ${a._id}` : ""}`);
  if (!a) continue;
  ok(/-cover\.webp$/.test(a.img || ""), `${code}: Adventure img is the wide cover (${a.img})`);
  const actorIds = new Set((a.actors || []).map(x => x._id));
  ok(actorIds.size > 0, `${code}: ${actorIds.size} actors, ${(a.items || []).length} items, ${(a.journal || []).length} journals, ${(a.scenes || []).length} scenes`);
  for (const s of a.scenes || []) {
    const dark = s.environment?.darknessLevel ?? s.darkness, glob = s.environment?.globalLight?.enabled ?? s.globalLight;
    ok(dark === 1 && !glob, `${code} scene "${s.name}": darkness ${dark}, global light ${glob ? "ON" : "off"}`);
    const toks = s.tokens || [], stray = toks.filter(t => !actorIds.has(t.actorId));
    ok(toks.length > 0 && stray.length === 0, `${code} scene "${s.name}": ${toks.length} tokens, ${stray.length} not linked to an adventure monster`);
    ok(toks.every(t => t.hidden), `${code} scene "${s.name}": all tokens hidden`);
    // Only floor links between this dungeon's own floors may ship; the landing entrance never does (5LK5-1, 2026-12-28)
    const stairs = s.flags?.stairways?.data || [], others = (a.scenes || []).filter(x => x._id !== s._id);
    const badStairs = stairs.filter(r => r.flags?.[MOD]?.role !== "floor-link" || (() => { const d = others.find(x => x._id === r.scene);
      return !d || (d.flags?.stairways?.data || []).filter(q => q.name === r.name && q.scene === s._id).length !== 1; })());
    ok(badStairs.length === 0, `${code} scene "${s.name}": ${stairs.length} stairways, ${badStairs.length} not a matched link to another floor`);
    const traps = (s.tiles || []).filter(t => t.flags?.[MOD]?.role === "trap");
    const trapTotal = (a.scenes || []).reduce((n, x) => n + (x.tiles || []).filter(t => t.flags?.[MOD]?.role === "trap").length, 0);   // a floor may have none, the dungeon may not
    ok(trapTotal > 0 && traps.every(t => t.hidden && t.flags?.["monks-active-tiles"]?.active !== false),
      `${code} scene "${s.name}": ${traps.length} trap tiles, all hidden and armed`);
  }
  const clash = [a, ...(a.actors || []), ...(a.items || []), ...(a.journal || []), ...(a.scenes || [])].filter(d => allIds.has(d._id) && d !== a);
  ok(true, `${code}: ${clash.length} Adventure documents share an ID with a standalone pack copy (informational; ship.js gives fresh IDs)`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail.length ? `\n${fail.length} FAILED` : "\nALL PASSED");
process.exit(fail.length ? 1 : 0);
