<p align="center">
  <img src="docs/assets/brand/banner.png" alt="Hong Kong: a new city for Cyberpunk 2077. A second city on the map screen, and a place V can walk. Needs REDnode." width="100%">
</p>

<p align="center">
  <img src="docs/assets/brand/badges/status.svg" alt="status: set up, not built">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <a href="https://github.com/Edgemodders/REDnode"><img src="docs/assets/brand/badges/needs.svg" alt="needs: REDnode"></a>
  <a href="https://github.com/Edgemodders/EDGEmap"><img src="docs/assets/brand/badges/made.svg" alt="made with: EDGEmap"></a>
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

A Hong Kong starter map for Cyberpunk 2077: a second city on the game's map screen, with its own districts, gangs and pins, and the same city as a place V can travel to and walk. It is the in-game mod; it needs [REDnode](https://github.com/Edgemodders/REDnode).

The map is made with [EDGEmap](https://github.com/Edgemodders/EDGEmap), the EDGE platform's map making tool for VS Code. This mod is what EDGEmap's Hong Kong starter project becomes once it is baked.

[Changelog](docs/changelog.md)

> [!NOTE]
> **Status: the repo is set up (2026-12-10). Nothing is built here and there is nothing to install yet.** The map has been made and tried as test builds in the development game (the map screen, districts, pins, a place 12 km west of Night City, a way in and back); those notes are in REDnode's [docs/maps.md](https://github.com/Edgemodders/REDnode/blob/main/docs/maps.md). What goes into this mod, and how it is built and released, is not decided yet.

## Repo layout

| Folder | What |
|---|---|
| `mod.json` | The mod's id, name and version |
| `docs/` | The changelog and the brand images |
| `nexus/` | The Nexus Mods page's source and upload settings |
| `tools/brand/` | The source of the banner, social picture, Nexus picture, icon and badges (`.\tools\brand\render.ps1`) |

## Map data

The city's shapes come from real map data: buildings, roads and coast from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors, under the Open Database License), and terrain heights from NASA's SRTM. The map's models are made from that data and are offered under the same Open Database License; the rest of the repo is MIT. The Hong Kong in the game is a fictional one in Cyberpunk's world.

## License

MIT, see [LICENSE](LICENSE). The map data keeps its own terms, above. Not affiliated with CD Projekt RED.
