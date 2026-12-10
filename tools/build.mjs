// Builds the mod's two downloads on a PC that has the game, from the map's project:
//
//   out/HongKong-<version>.zip    the mod players install, laid out like the game folder
//   out/HongKong-starter.zip      the map's project for EDGEmap: the map file, the models, the icons
//
//   node tools/build.mjs [--project <folder>] [--game <folder>] [--bridge <REDbridge.exe>] [--no-pack]
//
// Nothing built is kept in git (out/ is ignored; tools/check-repo.mjs stops a build when a game
// file is tracked). The zips are handed out as release downloads by tools/release.mjs.
//
// The project is an EDGEmap project already baked with Add to Project: `source/archive` holds
// the baked map (with its changed copies of the game's map screen and menu list) and
// `source/resources` the scripts and tweaks. This script packs `source/archive` with REDbridge
// (its `project.pack`), which needs the game; `--no-pack` takes the project's own packed archive.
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
const noPack = flag("--no-pack");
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

let packedBy;
if (noPack) {
  const packed = path.join(project, "packed", "archive", "pc", "mod", `${mod.archive}.archive`);
  if (!fs.existsSync(packed)) fail(`--no-pack, and the project has no ${packed}`);
  const newest = Math.max(...walk(sourceArchive).map((f) => fs.statSync(f).mtimeMs));
  if (newest > fs.statSync(packed).mtimeMs) fail(`${path.basename(packed)} is older than the project's source/archive: pack again, or build without --no-pack`);
  copy(packed, path.join(modDir, `${mod.archive}.archive`));
  packedBy = "the project's own packed archive";
} else {
  const game = findGame(gameOpt);
  const exe = findBridge(bridgeOpt);
  if (!game) fail("the game folder was not found: pass --game");
  if (!exe) fail("REDbridge was not found: pass --bridge");
  const bridge = new Bridge(exe, game);
  bridge.start();
  try {
    const info = await bridge.call("bridge.info");
    const result = await bridge.call("project.pack", { dir: sourceArchive, outDir: modDir, modName: mod.archive });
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

const needs = (mod.requires ?? []).join(", ");
fs.writeFileSync(
  path.join(modDir, "HongKong.README.txt"),
  crlf([
    `Hong Kong ${mod.version}: a second city on Cyberpunk 2077's map screen. For game ${mod.game}.`,
    "",
    "Install: with a mod manager, or copy this zip's folders into the game folder.",
    `Needs: ${needs}.`,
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
