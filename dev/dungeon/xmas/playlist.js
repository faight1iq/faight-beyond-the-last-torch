// XMAT Christmas music: builds the world playlist "Christmas" (shuffle) and adds its tracks to the Credits journal
// (world copy and the module's journals pack copy). Run as GM in the Foundry console. Re-running replaces both.
// All sources: Pixabay, Pixabay Content License, none flagged Content ID. Each mix is the Pixabay track slowed to
// about 70% (varispeed, pitch drops), detuned, and layered with Pixabay sound effects; converted to Ogg Opus 64 kbps.
const MOD = "faight-beyond-the-last-torch", CODE = "XMAS", PL = "Christmas";
const DIR = `modules/${MOD}/assets/sounds/music/christmas`;
const T = [
  // [file, title, source title, artist, artist page (or ""), Pixabay track page, length]
  ["btlt-xmat-001", "BTLT-XMAT-001", "Christmas Music", "gr0za", "", "christmas-christmas-music-639246", "7:21"],
  ["btlt-xmat-002", "BTLT-XMAT-002", "Christmas Jazz Music", "viacheslavstarostin", "", "christmas-christmas-jazz-music-645419", "2:33"],
  ["btlt-xmat-003", "BTLT-XMAT-003", "Silent Night (Stille Nacht, Heilige Nacht) – Piano Carol", "JuliusH", "juliush-3921568", "christmas-silent-night-stille-nacht-heilige-nacht-piano-carol-1791", "3:31"],
  ["btlt-xmat-004", "BTLT-XMAT-004", "Jingle Bells on Music Box", "Art_Roseman", "", "christmas-jingle-bells-on-music-box-645220", "1:29"],
  ["btlt-xmat-005", "BTLT-XMAT-005", "Away in a Manger – Christmas Carol – Classic Flute and Boys Choir", "JuliusH", "juliush-3921568", "christmas-away-in-a-manger-christmas-carol-classic-flute-and-boys-choir-11219", "3:20"],
  ["btlt-xmat-006", "BTLT-XMAT-006", "God Rest You Merry Gentlemen – Christmas Carol – Chapel Organ", "JuliusH", "juliush-3921568", "christmas-god-rest-you-merry-gentlemen-christmas-carol-chapel-organ-9794", "5:07"],
  ["btlt-xmat-007", "BTLT-XMAT-007", "O Come All Ye Faithful (Herbei O Ihr Gläubigen) – Carol – Clarinet", "JuliusH", "juliush-3921568", "christmas-o-come-all-ye-faithful-herbei-o-ihr-glaubigen-carol-clarinet-11220", "4:11"],
  ["btlt-xmat-008", "BTLT-XMAT-008", "Ambient Christmas Angel Choir", "JuliusH", "juliush-3921568", "ambient-ambient-christmas-angel-choir-9293", "2:08"],
  ["btlt-xmat-009", "BTLT-XMAT-009", "In the Bleak Midwinter – Christmas Carol – Concert Grand Piano", "JuliusH", "juliush-3921568", "christmas-in-the-bleak-midwinter-christmas-carol-concert-grand-piano-9619", "5:43"],
];
const FX = "Layered with Pixabay sound effects: children laughing (pwlpl, virtual_vibes, scottishperson), creepy wind, creepy basement and crow caw (Dragon-Studio), Halloween bells (idoberg), Santa Claus laugh (Universfield), chuckling crows (freesound_community), crow sound (u_a4gfvwagf1).";

// ---------- playlist ----------
for (const p of game.playlists.filter(p => p.getFlag(MOD, "adventure") === CODE)) await p.delete();
const ref = game.playlists.find(p => p.getFlag(MOD, "role") === "combat")?.sounds.contents[0];
const folder = game.folders.find(f => f.type === "Playlist" && f.name === PL) ?? await Folder.create({ name: PL, type: "Playlist" });
const pl = await Playlist.create({ name: PL, folder: folder.id, mode: CONST.PLAYLIST_MODES.SHUFFLE, fade: 1500, channel: "music",
  description: "Nine slowed, detuned Christmas carols haunted by distant children, wind, crows and bells. Shuffles.",
  flags: { [MOD]: { adventure: CODE, role: "christmas" } } });
await pl.createEmbeddedDocuments("PlaylistSound", T.map(([f, title], i) => ({ name: title, path: `${DIR}/${f}.ogg`, repeat: false, volume: ref?.volume ?? 0.5, fade: 1000, sort: i * 100000 })));

// ---------- credits ----------
const row = ([f, title, src, artist, user, page, len]) => `<tr><td>${PL}</td><td><strong>${title}</strong><br />Source: ${src}<br /><a href="https://pixabay.com/music/${page}/">Pixabay page</a></td>`
  + `<td>${user ? `<a href="https://pixabay.com/users/${user}/">${artist}</a>` : artist}</td><td><a href="https://pixabay.com/service/license-summary/">Pixabay Content License</a></td>`
  + `<td>${len}</td><td><code>christmas/${f}.ogg</code></td><td>Slowed to about 70% (pitch drops), detuned and layered with sound effects; converted to Ogg Opus (64 kbps). ${FX}</td></tr>`;
const patch = (html) => {
  const d = new DOMParser().parseFromString(html, "text/html"), tb = d.querySelector("tbody");
  for (const tr of [...tb.querySelectorAll("tr")]) if (tr.cells[0]?.textContent.trim() === PL) tr.remove();
  tb.insertAdjacentHTML("beforeend", T.map(row).join(""));
  return d.body.innerHTML;
};
const out = {};
const wj = game.journal.find(j => j.name === "Beyond the Last Torch — Credits");
if (wj) { const pg = wj.pages.find(p => p.name === "Music"); await pg.update({ "text.content": patch(pg.text.content) }); out.world = pg.text.content.match(/<tr>/g).length; }
const pack = game.packs.get(`${MOD}.journals`); const e = (await pack.getIndex()).find(i => i.name === "Beyond the Last Torch — Credits");
if (e) { const locked = pack.locked; if (locked) await pack.configure({ locked: false });
  const pj = await pack.getDocument(e._id); const pg = pj.pages.find(p => p.name === "Music"); await pg.update({ "text.content": patch(pg.text.content) });
  out.pack = pg.text.content.match(/<tr>/g).length; if (locked) await pack.configure({ locked: true }); }
return { playlist: pl.id, sounds: pl.sounds.size, ...out };
