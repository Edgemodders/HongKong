# Hong Kong: notes for Claude sessions

The in-game mod for the Hong Kong map: a second city on Cyberpunk 2077's map screen, with districts, gangs and pins, and a place V can travel to and walk. It needs REDnode. The map is made with EDGEmap; this repo is the mod players install, EDGEmap (`../EDGEmap`) is the tool and holds the Hong Kong starter project modders begin from.

The work is done from the REDnode session for now (`../REDnode`), as EDGEmap's is.

## Current status and next step

- **Set up on 2026-12-10, at the owner's word:** README, changelog, `mod.json` (0.0.1, unreleased), the Nexus page source (`nexus/`), the brand (`tools/brand/`, images in `docs/assets/brand/`). **Nothing is released.**
- **The build and the release, agreed with the owner on 2026-12-10** (README, "Building and releasing"): the mod is built on the dev PC and its zips are downloads of a GitHub release (and Nexus), never files in git. `node tools/build.mjs` packs the baked project (`mod.json`'s `project`, today `../Projects/HongKongEDGEmap`, baked by EDGEmap's Add to Project in the editor, since a bake from the command line has no icon sheet) with REDbridge's `project.pack` into `out/HongKong-<version>.zip`, and writes `out/HongKong-starter.zip` (the map file with every model copied into `models/` and named by a relative path, the icons, the project file, `LICENSE-MODELS.txt`; no game file, checked) and `out/build.json` (commit, SHA-256s). `node tools/release.mjs` only checks (not marked unreleased, a changelog section, the README naming the version, a clean pushed tree, the build of this commit unchanged, no game file tracked, no such tag); `--yes` tags and runs `gh release create`; `--nexus` then runs EDGErepo's Nexus tool (`check`, `release`) with the section's `<!-- nexus` summary. `tools/check-repo.mjs` lists tracked game files (`GAME_KINDS`, `BUILD_FOLDERS`). **Tried on 2026-12-10:** the build ran (13.2 MB mod zip of five files, 32 MB starter of 20 files) and the release check listed what is missing; no tag, release or upload was made. The built zip has not been installed or run in the game. `HongKong-starter.zip` keeps that exact name: EDGEmap fetches it from `releases/latest/download/`.
- **What the built mod holds today:** the baked map only (the map screen, districts, gangs, pins; needs RED4ext, redscript, Codeware and TweakXL, so `mod.json`'s `requires` names those and not REDnode). The walkable place is not in it.
- **The Nexus page is mod 41086** (made by the owner on 2026-12-10; in `nexus/nexus.json`, pulled the same day: the live description was Nexus's empty template, so `description.bbcode` keeps the repo's draft and differs from the page until a push). No Nexus upload or page push until the owner says their Nexus account is fixed (REDnode's memory, "Nexus hold").
- **Where the map stands:** test builds run in the development game since November 2026. The hand-built one is the project `../Projects/HongKongMap` (the Blender scene, the models, the ground V walks on, the way in and back); EDGEmap's test project is `../Projects/HongKongEDGEmap` (one map file, baked by EDGEmap's Add to Project; never run in the game as of 2026-12-10). The notes are in REDnode's `docs/maps.md` and EDGEmap's `docs/design.md`.
- **To decide with the owner before building here:**
  - What the mod holds: the baked map alone (the map screen, districts, gangs, pins), or also the walkable place (the ground, the fast travel, the weather, the roads), which today is partly a REDnode app (`map-place-spike`) and partly spike archives.
  - Where the map's source lives for good: today the map file, models and icons are outside git, in `../Projects/HongKongEDGEmap` and `../Projects/HongKongMap`, and reach others only as the starter zip. The map file and icons could move into this repo; the models (about 100 MB) could not.
  - Several map mods together: each replaces the game's `menu.inkmenu` today (EDGEmap's open E4 spike).

## Map data

The models come from OpenStreetMap (© OpenStreetMap contributors, Open Database License) and NASA's SRTM heights. The credit is in the README and the Nexus description: keep it in every place the map is handed out. The owner's word on 2026-12-10: the models may be released if the credit and the share-alike terms are kept. So, with every download that holds the models: the credit (© OpenStreetMap contributors, with the link), a line saying the map models are under the Open Database License (not the repo's MIT), and the models themselves on offer in an open form (the GLBs of the EDGEmap starter project serve that). SRTM heights are public domain. This reading is the session's, not a lawyer's.

## Conventions

They are REDnode's (`../REDnode/CLAUDE.md`, Conventions), which this repo follows:

- **Commits:** straight to `main`, small, as `CyberbuildsAI` with the GitHub no-reply email (set per repo; never change the global identity).
- **Never commit game files** or data taken from them: archives, meshes, entities, the map screen's widget, the menu list. `.gitignore` covers the common cases.
- **Release gate:** no release or Nexus upload until the owner has finished every in-game test of what goes into it, and only when the owner asks.
- **Changelog:** `docs/changelog.md`, **Unreleased** on top, a line with each change a player would notice; a short hand-written Nexus summary under each released section.
- **README at each release:** the status line and the status badge (`tools/brand/badges.py`) say the released version.
- **Writing files on this PC:** REDnode's rules (Write and Edit tools, LF files, no heredocs for file content).
- **Nexus:** pack and mod names follow the owner's choice on the page; never list the owner's own account in the credits.
- **Writing style:** plain, short sentences; tables for facts; mark anything unverified as unverified.

## Brand

`.\tools\brand\render.ps1` draws `banner.png` (2560 x 640), `social.png` and `nexus.png` (1280 x 640; the Nexus one leaves room at the top for the EDGEmodders header the owner adds by hand), `icon.png` (256 x 256) and the README's badges from `tools/brand/brand.html`, `icon.html` and `badges.py`. For the owner to do on GitHub: upload `docs/assets/brand/social.png` as the repo's social preview (Settings > General).
