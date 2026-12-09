# Releasing Beyond the Last Torch (for a local Claude Code session)

`dev/` is excluded from the release zip (`release.yml`), so this file never ships to players.

## Who does what
- **The cloud Claude session (claude.ai, Beyond the Last Torch project)** builds each dungeon in the live Foundry world and runs `dev/dungeon/ship.js`. That copies the dungeon into the compendium packs and builds its Adventure. It also writes the art and `dev/dungeon/<key>/` files into this folder. **A local session never runs anything in Foundry.**
- **This local session** starts after John says the ship is done and has closed Foundry. It commits, pushes and creates the release.
- **John** approves each command in the terminal.

## Steps
1. **Foundry must be fully closed.** Check the process list (`tasklist | findstr /i foundry`). If Foundry is running, stop and ask John to close it. LevelDB writes recent changes out on shutdown, so pack files copied while Foundry runs are incomplete.
2. `git fetch origin` and `git merge origin/main`. Resolve conflicts explicitly; never use `-s ours`.
3. **Validate.** Install classic-level outside the repo, run the validator against a copy of the packs, then remove the link:
   ```
   npm install --prefix %TEMP%\btlt-cl classic-level
   mklink /J node_modules %TEMP%\btlt-cl\node_modules
   node dev/validate_packs.mjs <CODE>
   rmdir node_modules
   ```
   The validator copies `packs/` to a temp folder and opens only the copy. It checks:
   - each pack's `CURRENT` file is LF-only and names its MANIFEST;
   - the Adventure `<CODE>: <Name>` exists, and its image is the wide cover;
   - its scene has darkness 1 and global light off;
   - every token is a hidden adventure monster, with no stairways;
   - the trap tiles are hidden and armed.

   Every line must say PASS. On any FAIL, stop and report it.
4. **Commit** everything for the dungeon in one commit, in the same shape as fe793f8:
   - `packs/` (with `git add -A packs`, so stale `.ldb` files are removed);
   - `assets/scenes/<slug>/`, `assets/tokens/<slug>/`, `assets/ui/<CODE>-*.webp`;
   - `dev/dungeon/<key>/`;
   - any changed general scripts under `dev/` (for 5LJS-1: `dev/dungeon/basemap.py`, which adds the `vault` theme, plus `dev/validate_packs.mjs` and this file).

   Commit message: `<CODE>: <Name> (map, monsters, items, journals, adventure)`. Do not commit `node_modules`, `.github/` changes, or LOCK/LOG files.
5. `git push origin main`.
6. **Release, only when John says.** The tag is the current local time as `yymmdd.hh.mm`, for example `261208.21.30`:
   ```
   gh release create 261208.21.30 --target main --title 261208.21.30 --notes "Adds 5LJS-1: Frozen Vault of the Proud Leaf. <caption line>"
   ```
   - **No version bump in the repo.** On publish, `release.yml` writes the tag into `module.json` (the repo copy keeps its old version, 261017.20.10, and that is expected). It builds the zip and attaches `module.json` and `faight-beyond-the-last-torch.zip`.
   - The manifest's `releases/latest/download/...` URLs then point at the new release.
7. **Confirm:** run `gh run list --workflow release.yml -L 1` until the run succeeds, then `gh release view <tag>` and check that both assets are listed with nonzero sizes. Report the commit hash, tag and asset sizes back to John.

## Never
- Run `ship.js` or any other script in Foundry from here.
- Open the original `packs/` folders with classic-level; opening one rewrites it.
- Press "Update All" in Sqyre's module set "13".
