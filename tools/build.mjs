// Builds the mod's two downloads on a PC that has the game, from the map's project:
//
//   out/HongKong-<version>.zip    the mod players install, laid out like the game folder: the
//                                 baked map, the walkable city's ground and its REDnode app
//   out/HongKong-starter.zip      the map's project for EDGEmap: the map file, the models, the icons
//
//   node tools/build.mjs [--project <folder>] [--game <folder>] [--bridge <REDbridge.exe>]
//
// Nothing built is kept in git (out/ is ignored; tools/check-repo.mjs stops a build when a game
// file is tracked). The zips are handed out as release downloads by tools/release.mjs.
//
// The project is an EDGEmap project already baked with Add to Project: `source/archive` holds
// the baked map (with its changed copies of the game's map screen and menu list) and
// `source/resources` the scripts and tweaks. This script packs `source/archive` with REDbridge
// (its `project.pack`), which needs the game, together with the walkable city's ground, and adds
// the REDnode app (app/hongkong) that places the city in the world.
// The project's folder is `--project`, else HONGKONG_PROJECT, else mod.json's "project".
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { Bridge, findBridge, findGame } from "./lib/bridge.mjs";
import { checkRepo, gameFilesIn } from "./check-repo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const flag = (name) => {
  const i = args.indexOf(name);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};

const mod = JSON.parse(fs.readFileSync(path.join(root, "mod.json"), "utf8"));
const project = path.resolve(root, opt("--project") ?? process.env.HONGKONG_PROJECT ?? mod.project);
const gameOpt = opt("--game");
const bridgeOpt = opt("--bridge");
const out = path.join(root, "out");
const OSM = "https://www.openstreetmap.org/copyright";
const ODBL = "https://opendatacommons.org/licenses/odbl/1-0/";

const fail = (text) => {
  console.error(`build: ${text}`);
  process.exit(1);
};
const sha256 = (file) => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const git = (...a) => spawnSync("git", a, { cwd: root, encoding: "utf8" }).stdout.trim();
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};
const crlf = (lines) => lines.join("\r\n") + "\r\n";

/** A zip of a folder's contents. Windows' own tar writes zips (-a picks the format from the name). */
function zipFolder(dir, zip) {
  fs.rmSync(zip, { force: true });
  const tar = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
  const run = spawnSync(tar, ["-a", "-c", "-f", zip, ...fs.readdirSync(dir)], { cwd: dir, stdio: "inherit" });
  if (run.status !== 0) fail(`zipping ${path.basename(zip)} failed`);
}

// ---- checks ----------------------------------------------------------------------------------

const tracked = checkRepo();
if (tracked.length) fail(`the repo tracks game or build files (${tracked.join(", ")}): run node tools/check-repo.mjs`);
if (!/^\d+\.\d+\.\d+$/.test(mod.version)) fail(`mod.json's version is not x.y.z: ${mod.version}`);
const mapFile = path.join(project, mod.map);
if (!fs.existsSync(mapFile)) fail(`the map file is missing: ${mapFile} (pass --project, or set HONGKONG_PROJECT)`);
const sourceArchive = path.join(project, "source", "archive");
const resources = path.join(project, "source", "resources");
if (!fs.existsSync(sourceArchive) || !walk(sourceArchive).length) fail(`${sourceArchive} is empty: bake the map first (EDGEmap's Add to Project)`);

fs.rmSync(out, { recursive: true, force: true });
const stage = path.join(out, "mod");
const modDir = path.join(stage, "archive", "pc", "mod");
fs.mkdirSync(modDir, { recursive: true });

// ---- the mod: the archive ----------------------------------------------------------------------

// What is packed: the baked map, and the walkable city's ground (an unseen entity of collision
// boxes following the terrain, built by tools/ground; mod.json's "ground" says where its built
// files are). Both are gathered in out/archive, so the project itself is never written to.
const packDir = path.join(out, "archive");
for (const file of walk(sourceArchive)) copy(file, path.join(packDir, path.relative(sourceArchive, file)));
const groundFiles = [];
if (mod.ground) {
  const from = path.resolve(root, mod.ground.from);
  for (const rel of mod.ground.files) {
    const file = path.join(from, rel);
    if (!fs.existsSync(file)) fail(`a ground file is missing: ${file} (see tools/ground/README.md)`);
    copy(file, path.join(packDir, rel));
    groundFiles.push(rel.replace(/\\/g, "/"));
  }
}

// The walkable city's streets: real streets near the pier laid as the game's own bended roads
// in a world sector, with collision (the road fill spike; mod.json's "streets" says where its
// built files are). ArchiveXL adds the sector's streaming block to the world, from the .xl file
// written beside the archive.
const streetFiles = [];
if (mod.streets) {
  const from = path.resolve(root, mod.streets.from);
  for (const rel of mod.streets.files) {
    const file = path.join(from, rel);
    if (!fs.existsSync(file)) fail(`a streets file is missing: ${file}`);
    copy(file, path.join(packDir, rel));
    streetFiles.push(rel.replace(/\\/g, "/"));
  }
  fs.writeFileSync(
    path.join(modDir, `${mod.archive}.archive.xl`),
    ["# The walkable city's streets: ArchiveXL adds this streaming block to the world, so its sector streams in.", "streaming:", "  blocks:", `    - ${mod.streets.block}`, ""].join("\n"),
  );
}

let packedBy;
{
  const game = findGame(gameOpt);
  const exe = findBridge(bridgeOpt);
  if (!game) fail("the game folder was not found: pass --game");
  if (!exe) fail("REDbridge was not found: pass --bridge");
  const bridge = new Bridge(exe, game);
  bridge.start();
  try {
    const info = await bridge.call("bridge.info");
    const result = await bridge.call("project.pack", { dir: packDir, outDir: modDir, modName: mod.archive });
    for (const w of result.warnings ?? []) console.log(`warning: a path with capitals or spaces: ${w}`);
    console.log(`packed ${result.files} files into ${path.basename(result.archive)} with REDbridge ${info.version}`);
    packedBy = `REDbridge ${info.version}`;
  } catch (e) {
    console.error(bridge.log.slice(-15).join("\n"));
    fail(e.message);
  } finally {
    bridge.stop();
  }
}

// ---- the mod: loose files, as REDcode's Pack command places them ------------------------------

if (fs.existsSync(resources)) {
  for (const file of walk(resources)) {
    const rel = path.relative(resources, file).replace(/\\/g, "/");
    const ext = path.extname(rel).toLowerCase();
    if (ext === ".xl") copy(file, path.join(modDir, path.basename(rel)));
    else if (ext === ".tweak" && !rel.toLowerCase().startsWith("r6/tweaks/")) console.log(`left out, a .tweak file outside r6/tweaks: ${rel}`);
    else copy(file, path.join(stage, rel));
  }
}

// ---- the mod: the walkable city, a REDnode app ------------------------------------------------

// The app (app/hongkong) places the ground and the city's meshes in the world. What it places is
// written here from the map file and what was packed: the baked map's own meshes, at full size.
// How far each kind is lifted over the origin, so layers do not flicker through each other; a
// kind not listed is not placed (footpaths were never tried in the world).
const LIFT = { terrain: 0, water: 1, roads: 2, buildings: 0 };
const mapData = JSON.parse(fs.readFileSync(mapFile, "utf8"));
const appFrom = path.join(root, "app", mod.id);
const appTo = path.join(stage, "red4ext", "plugins", "REDnode", "apps", mod.id);
let cityMeshes = [];
if (fs.existsSync(appFrom)) {
  for (const file of walk(appFrom)) copy(file, path.join(appTo, path.relative(appFrom, file)));
  const manifestFile = path.join(appTo, "rednode-app.json");
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  manifest.version = mod.version;
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
  const prefix = `mod/edgemap/${mapData.id}/${mapData.id}_`;
  for (const file of walk(packDir).map((f) => path.relative(packDir, f).replace(/\\/g, "/")).sort()) {
    const m = file.startsWith(prefix) && /^([a-z]+)_\d+\.mesh$/.exec(file.slice(prefix.length));
    if (!m) continue;
    if (!(m[1] in LIFT)) console.log(`not placed in the world (${m[1]}): ${file}`);
    else cityMeshes.push({ mesh: file.replace(/\//g, "\\"), appearance: "default", lift: LIFT[m[1]] });
  }
  if (!cityMeshes.length) fail(`no baked mesh was found under ${prefix}*: the walkable city would be empty`);
  const groundEnt = groundFiles.find((f) => f.endsWith(".ent"));
  const city = {
    id: mapData.id,
    name: mapData.name,
    origin: mapData.origin,
    bounds: mapData.bounds,
    weather: mod.weather ?? null,
    ground: groundEnt ? groundEnt.replace(/\//g, "\\") : null,
    // EDGEmap's tag for a map's spawned ground (its src/model.ts, groundTag): the map's travel
    // waits for something of this tag when the map file says spawnedGround.
    groundTag: mapData.spawnedGround ? `edgemap_${mapData.id}_ground` : null,
    meshes: cityMeshes,
  };
  fs.writeFileSync(path.join(appTo, "city.json"), JSON.stringify(city, null, 2) + "\n");
}
fs.rmSync(packDir, { recursive: true, force: true });

const needs = (mod.requires ?? []).join(", ");
fs.writeFileSync(
  path.join(modDir, "HongKong.README.txt"),
  crlf([
    `Hong Kong ${mod.version}: a second city on Cyberpunk 2077's map screen, with a preview of`,
    `the same city as a place V can walk. For game ${mod.game}.`,
    "",
    "A modder's resource: it shows the whole way from a map made in EDGEmap to a city in",
    "the game. The map screen is the finished part. The walkable city is a preview and",
    "incomplete: plain map models at full size on stepped ground, real streets only",
    "round the Star Ferry Pier, no people, no interiors.",
    "",
    "Install: with a mod manager, or copy this zip's folders into the game folder.",
    `Needs: ${needs}.`,
    "The walkable city is REDnode's Hong Kong app, which starts switched on. Without",
    "REDnode, or with the app switched off in its launcher (F10), the map's fast travel",
    "point has no ground to land on: V falls and the game puts V back where V was.",
    "",
    "Source, notes and issues: https://github.com/Edgemodders/HongKong",
    "Made with EDGEmap: https://github.com/Edgemodders/EDGEmap",
    "",
    "Map data",
    "The city's shapes are made from real map data: buildings, roads and coast",
    `(c) OpenStreetMap contributors (${OSM}), under the Open`,
    `Database License (${ODBL}); terrain heights`,
    "from NASA's SRTM (public domain). The map's models are offered under the same",
    "Open Database License; the models themselves, in an open form (GLB), are the",
    "file HongKong-starter.zip on the mod's GitHub release page. The rest of the mod",
    "is under the MIT license. This Hong Kong is a fictional one in Cyberpunk's world.",
  ]),
);

const modZip = path.join(out, `HongKong-${mod.version}.zip`);
zipFolder(stage, modZip);

// ---- the starter: the map's project for EDGEmap, with no game file in it ------------------------

const starter = path.join(out, "starter");
fs.mkdirSync(starter, { recursive: true });
const map = JSON.parse(fs.readFileSync(mapFile, "utf8"));
const mapDir = path.dirname(mapFile);
const inside = (file) => !path.isAbsolute(file) && !file.split(/[\\/]/).includes("..");

// Models may sit anywhere on the builder's PC; in the starter they sit in models/, named in the
// map file by a path from the map file's own folder.
const names = new Set();
for (const model of map.models ?? []) {
  const from = path.resolve(mapDir, model.file);
  if (!fs.existsSync(from)) fail(`a model the map names is missing: ${model.file}`);
  const name = path.basename(from);
  if (names.has(name.toLowerCase())) fail(`two models share the name ${name}`);
  names.add(name.toLowerCase());
  copy(from, path.join(starter, "models", name));
  model.file = `models/${name}`;
}
for (const item of [...(map.districts ?? []), ...(map.gangs ?? [])]) {
  if (!item.icon) continue;
  if (!inside(item.icon)) fail(`an icon outside the project: ${item.icon} (keep icons beside the map file)`);
  const from = path.resolve(mapDir, item.icon);
  if (!fs.existsSync(from)) fail(`an icon the map names is missing: ${item.icon}`);
  copy(from, path.join(starter, item.icon));
}
const mapText = fs.readFileSync(mapFile, "utf8");
const indent = /^\{\r?\n(\s+)"/.exec(mapText)?.[1] ?? "  ";
fs.writeFileSync(path.join(starter, mod.map), JSON.stringify(map, null, indent) + "\n");
for (const f of fs.readdirSync(project)) if (f.toLowerCase().endsWith(".cpmodproj")) copy(path.join(project, f), path.join(starter, f));
for (const d of ["source/archive", "source/raw", "source/resources", "packed"]) fs.mkdirSync(path.join(starter, d), { recursive: true });

fs.writeFileSync(
  path.join(starter, "README.txt"),
  crlf([
    `The Hong Kong starter, from Hong Kong ${mod.version}: a map project for EDGEmap.`,
    "",
    "Open it from EDGEmap in VS Code: the Maps view's Open the Hong Kong Starter fetches",
    "and opens it. By hand: unzip it, open the folder in VS Code and open",
    `${mod.map} with EDGEmap. Change the map, then Add to Project bakes it`,
    "into the project, which you pack and install like any mod.",
    "",
    "EDGEmap: https://github.com/Edgemodders/EDGEmap",
    "The Hong Kong mod: https://github.com/Edgemodders/HongKong",
    "",
    "The models in models/ are under the Open Database License: see LICENSE-MODELS.txt.",
  ]),
);
fs.writeFileSync(
  path.join(starter, "LICENSE-MODELS.txt"),
  crlf([
    "The models in models/ (the *.glb files)",
    "",
    "They are made from real map data: buildings, roads and coast",
    `(c) OpenStreetMap contributors, ${OSM}`,
    "terrain heights from NASA's SRTM (public domain).",
    "",
    "They are made available under the Open Database License:",
    `${ODBL}`,
    "Any rights in individual contents of the database are licensed under the",
    "Database Contents License: https://opendatacommons.org/licenses/dbcl/1-0/",
    "",
    "In short: you may use, change and hand on the models, if you keep this credit and",
    "offer what you make from them under the same license. The license's own text decides.",
    "",
    "The map file, the icons and the project file are under the MIT license",
    "(https://github.com/Edgemodders/HongKong/blob/main/LICENSE).",
  ]),
);
const starterFiles = walk(starter).map((f) => path.relative(starter, f).replace(/\\/g, "/"));
const stray = gameFilesIn(starterFiles);
if (stray.length) fail(`the starter would hold game files: ${stray.join(", ")}`);
const starterZip = path.join(out, "HongKong-starter.zip");
zipFolder(starter, starterZip);

// ---- what was built -----------------------------------------------------------------------------

const files = [modZip, starterZip].map((f) => ({ name: path.basename(f), bytes: fs.statSync(f).size, sha256: sha256(f) }));
const record = {
  version: mod.version,
  commit: git("rev-parse", "HEAD"),
  dirty: git("status", "--porcelain") !== "",
  built: new Date().toISOString(),
  project,
  packedBy,
  modFiles: walk(stage).map((f) => path.relative(stage, f).replace(/\\/g, "/")).sort(),
  starterFiles: starterFiles.sort(),
  files,
};
fs.writeFileSync(path.join(out, "build.json"), JSON.stringify(record, null, 2) + "\n");
fs.rmSync(stage, { recursive: true, force: true });
fs.rmSync(starter, { recursive: true, force: true });

console.log("");
for (const f of record.modFiles) console.log(`  mod      ${f}`);
console.log(`  starter  ${record.starterFiles.length} files`);
for (const f of files) console.log(`${path.join("out", f.name)}: ${(f.bytes / 1048576).toFixed(1)} MB, sha256 ${f.sha256.slice(0, 16)}...`);
if (record.dirty) console.log("note: the repo has uncommitted changes; tools/release.mjs wants a build of a clean, pushed commit");
