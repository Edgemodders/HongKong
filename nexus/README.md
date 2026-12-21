# Hong Kong on Nexus Mods

The source of the mod's Nexus Mods page lives here, so updates are edits in the repo, not in Nexus's text box. It follows the other EDGE repos' `nexus/` folders.

| File | What it is |
|---|---|
| `description.bbcode` | The page's description, in Nexus's BBCode. Written for the first release on 2026-12-13, over the owner's page (their video and three pictures kept) |
| `nexus.json` | The main file's upload settings (`upload`); once the page's number is known, it goes in as `"page"`, and after a pull the ids found and the hash of the description last pulled |
| `README.md` | This page |

## The page

**The page is mod 41086**, made by the owner on 2026-12-10 and pulled the same day (`node ../EDGErepo/tools/nexus/nexus.mjs pull`). The owner then put the draft on the page with a video and three pictures; pulled again on 2026-12-13 and written for the first release. The tool has no push of a description alone: the release run pushes it with the file.

## The Nexus form

| Field | Value |
|---|---|
| Mod name | The owner's choice on the page (the repo and the upload are named "Hong Kong") |
| Version | From `mod.json`; the release sets it |
| Category | To choose from the list for Cyberpunk 2077 |
| Brief overview | To write with the first release (255 characters at most) |
| Author | Edgemodders |
| Language | English |
| Primary image | `docs/assets/brand/nexus.png` (the owner's picture: `nexus-base.png`, which `render.ps1` draws, with the EDGEmodders header added by hand) |
| Requirements | RED4ext, redscript, Codeware and TweakXL for the map screen; REDnode (its Nexus page, mod 35419) and ArchiveXL for the walkable city; for game 2.51: RED4ext 1.32.0, Codeware 1.22.0, TweakXL 1.13.0, ArchiveXL 1.29.0 and REDnode 0.97.0, or later |
| Permissions | Nexus's v3 API cannot set them: the owner sets them on the page. MIT for the mod. The map's models keep the map data's terms: Open Database License 1.0 (credit and share-alike), https://opendatacommons.org/licenses/odbl/1-0/, with the credit "© OpenStreetMap contributors", https://www.openstreetmap.org/copyright |
| Tags | To choose with the first release |

Tags cannot be set through Nexus's v3 API (only read): set them by hand on the page. Never list the owner's own account in the credits.

## The images

All drawn from `tools/brand/` by `.\tools\brand\render.ps1`:

| File | Size | For |
|---|---|---|
| `docs/assets/brand/banner.png` | 2560 x 640 | The top of the description and of the README (loaded from GitHub) |
| `docs/assets/brand/social.png` | 1280 x 640 | GitHub's social preview (Settings > General), and links shared on social sites |
| `docs/assets/brand/nexus-base.png` | 1280 x 640 | Drawn by `render.ps1`: the social layout 55 px lower, with room at the top for the EDGEmodders header |
| `docs/assets/brand/nexus.png` | 1280 x 640 | The Nexus page's primary image: the owner's own, `nexus-base.png` with the header added by hand. Not drawn by the script, so a new render never replaces it |
| `docs/assets/brand/icon.png` | 256 x 256 | The icon |

## The download and updating the page

`node tools/build.mjs` builds the mod's zip and the starter on the dev PC (nothing built is in git), and `node tools/release.mjs --yes --nexus` makes the GitHub release with both zips and uploads the mod's zip to this page through the Nexus tool shared in [EDGErepo](https://github.com/Edgemodders/EDGErepo) at the tag `v1`, with the short Nexus changelog written by hand under the released section of `docs/changelog.md`. Only when the owner asks for a release.

Check the description after an edit with `node tools/check-bbcode.mjs nexus/description.bbcode`.
