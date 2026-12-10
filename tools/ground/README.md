# The ground of the walkable city

V stands on an unseen entity, `mod\hongkong\map\hk_ground.ent`, whose mesh `hk_ground.mesh` has no picture, only collision: 4,211 boxes, one per 100 m cell of the terrain, each flat at its cell's height. Slopes are stairs of boxes. Its footstep sound is concrete's.

The two built files are game-format files, so they are **not in this repo**. The build (`tools/build.mjs`) takes them from where `mod.json`'s `ground` says, today the test project `Projects\HongKongMap\source\archive`, and packs them into the mod's archive.

These are the tools that made them, kept here so the ground can be made again. They were run by hand on 2026-11-28 and 2026-12-02; nothing runs them in the build.

| File | What it does |
|---|---|
| `heights.py` | Run in Blender on the Hong Kong scene: reads the terrain's height on a grid and writes `heights.json`. `blender --background --disable-autoexec <hong_kong.blend> --python heights.py -- 100` |
| `heights.json` | The grid it wrote: 100 m cells over the modelled area. The heights come from NASA's SRTM (public domain) |
| `makeground.mjs` | Writes `hk_ground.mesh.json` and `hk_ground.ent.json` from the heights, one of the map's own meshes as the mesh to carry the collision, and a solid prop made by EDGEfab as the pattern for a box collider and its entity. The JSON files are turned into game files with REDbridge (`cr2w.fromJson`) |
| `groundmaterial.mjs` | Sets the physical material (the footstep sound) on a ground already built |

Known limits, from the test runs (REDnode's `docs/maps.md`): the ground is stepped, not sloped; SRTM heights take in roofs, so the ground is 8 m up at the pier and 46 m at Nathan Road, not street level; a cell edge 1 m west of the pier's landing drops 8 m.
