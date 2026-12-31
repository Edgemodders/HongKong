<p align="center">
  <img src="docs/assets/brand/banner.png" alt="Hong Kong: a new city for Cyberpunk 2077. A second city on the map screen, and a place V can walk. Needs REDnode." width="100%">
</p>

<p align="center">
  <img src="docs/assets/brand/badges/status.svg" alt="status: v0.0.1">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <a href="https://github.com/Edgemodders/REDnode"><img src="docs/assets/brand/badges/needs.svg" alt="needs: REDnode"></a>
  <a href="https://github.com/Edgemodders/EDGEmap"><img src="docs/assets/brand/badges/made.svg" alt="made with: EDGEmap"></a>
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

A Hong Kong starter map for Cyberpunk 2077: a second city on the game's map screen, with its own districts, gangs and pins, and a preview of the same city as a place V can travel to and walk. It is the in-game mod; the walkable city needs [REDnode](https://github.com/Edgemodders/REDnode).

It is a **modder's resource**: it shows the whole way from a map made in EDGEmap to a city in the game. The map screen is the finished part. The walkable city is a preview and incomplete: plain map models at full size on stepped ground, with real streets only round the Star Ferry Pier, no people and no interiors.

The map is made with [EDGEmap](https://github.com/Edgemodders/EDGEmap), the EDGE platform's map making tool for VS Code. This mod is what EDGEmap's Hong Kong starter project becomes once it is baked.

[Changelog](docs/changelog.md)

> [!NOTE]
> **Status: 0.0.1 released on 2026-12-13, for game 2.51**, the first release: the map screen, and a preview of the walkable city with real streets round the Star Ferry Pier. The downloads are on the [releases page](https://github.com/Edgemodders/HongKong/releases): the mod's zip, and `HongKong-starter.zip`, the map's project for EDGEmap. It needs RED4ext, redscript, Codeware, TweakXL, ArchiveXL and [REDnode](https://github.com/Edgemodders/REDnode), in their builds for game 2.51, all out since 2026-12-14: RED4ext 1.32.0, Codeware 1.22.0, TweakXL 1.13.0, ArchiveXL 1.29.0 and REDnode 0.97.0, or later. Its 14-step game test passed on those official releases on 2026-12-30 (RED4ext 1.32.3, Codeware 1.23.1, TweakXL 1.13.2, ArchiveXL 1.29.6, REDnode 0.106.3). Its Nexus page is not published yet. The tests are in [docs/testing.md](docs/testing.md).

## Repo layout

| Folder | What |
|---|---|
| `mod.json` | The mod's id, name and version, what it needs, and where the build finds the map's project |
| `app/hongkong/` | The walkable city: a REDnode app that places the ground and the city in the world after each load and keeps the weather clear there |
| `tools/build.mjs` | Builds the two downloads into `out/` on a PC that has the game: the mod's zip and the starter project for EDGEmap |
| `tools/ground/` | The tools that made the walkable city's ground (its built files are game-format files, so not in git) |
| `tools/release.mjs` | Makes the GitHub release from that build (and the Nexus upload); checks only, unless run with `--yes` |
| `tools/check-repo.mjs` | Stops when a game file is tracked in git |
| `docs/` | The changelog, the tests and the brand images |
| `nexus/` | The Nexus Mods page's source and upload settings |
| `tools/brand/` | The source of the banner, social picture, Nexus picture, icon and badges (`.\tools\brand\render.ps1`) |

## Building and releasing

The mod's archive holds changed copies of a few of the game's own files (the map screen, the menu list, the map entity), as most mods' archives do. So nothing built is kept in git: the repo holds what is ours, the build runs on a PC that has the game, and the downloads live on the [releases page](https://github.com/Edgemodders/HongKong/releases) and on Nexus Mods.

| Step | Command | What it does |
|---|---|---|
| Bake | In VS Code, EDGEmap's **Add to Project** on the map | Writes the map into its project (`source/archive`, `source/resources`) |
| Build | `node tools/build.mjs` | Packs the project with REDbridge and writes `out/HongKong-<version>.zip` (the mod, laid out like the game folder: the baked map, the walkable city's ground, and its REDnode app with a `city.json` written from the map file) and `out/HongKong-starter.zip` (the map file, the models, the icons: the project to open in EDGEmap, with no game file in it), with `out/build.json` naming the commit and each file's SHA-256 |
| Check | `node tools/release.mjs` | Says whether the build may be released, and changes nothing |
| Release | `node tools/release.mjs --yes` | Tags `v<version>` and makes the GitHub release with both zips; `--nexus` also uploads the mod's zip to its Nexus page |

The build needs Node 20 or later, the game, REDbridge (as fetched by REDcode, EDGEdeck or REDnode) and the map's project (`mod.json`'s `project`, or `--project <folder>`).

## Map data

The city's shapes come from real map data: buildings, roads and coast from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors, under the Open Database License), and terrain heights from NASA's SRTM. The map's models are made from that data and are offered under the same Open Database License; the rest of the repo is MIT. The Hong Kong in the game is a fictional one in Cyberpunk's world.

## License

MIT, see [LICENSE](LICENSE). The map data keeps its own terms, above. Not affiliated with CD Projekt RED.
