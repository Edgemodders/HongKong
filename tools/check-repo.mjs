// Stops when the repo tracks a game file, or data taken from one. The build and the release run
// it first; run it by hand before a commit that adds files.
//
//   node tools/check-repo.mjs
//
// Why: the mod's archive holds changed copies of a few of the game's own files, as most mods'
// archives do. Those are built on a PC that has the game and handed out as release downloads
// (GitHub Releases, Nexus), never kept in git, where they would stay in the history for good.
// The repo holds only what is ours: the map file, icons, scripts, tools and docs.
import { spawnSync } from "node:child_process";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** File kinds that are the game's own formats, or programs. */
export const GAME_KINDS = [
  "archive", "mesh", "ent", "app", "anims", "rig", "xbm", "mlmask", "mlsetup", "mltemplate", "mi", "mt",
  "inkwidget", "inkmenu", "inkatlas", "inkstyle", "inkfontfamily", "streamingsector", "streamingblock",
  "physmat", "physmatlib", "workspot", "scene", "quest", "questphase", "journal", "tweakdb", "bin",
  "redscripts", "opuspak", "opusinfo", "bnk", "wem", "bk2", "dll", "exe",
];
/** Folders a build or an export writes: never tracked. */
export const BUILD_FOLDERS = ["packed/", "out/", "game-json/", "source/archive/"];

export function gameFilesIn(files) {
  const kinds = new Set(GAME_KINDS);
  return files.filter((f) => {
    const lower = f.toLowerCase();
    return kinds.has(path.extname(lower).slice(1)) || BUILD_FOLDERS.some((d) => lower.startsWith(d) || lower.includes(`/${d}`));
  });
}

export function checkRepo() {
  const git = spawnSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (git.status !== 0) throw new Error(`git ls-files failed: ${git.stderr}`);
  return gameFilesIn(git.stdout.split("\0").filter(Boolean));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const found = checkRepo();
  if (found.length) {
    console.error(`The repo tracks ${found.length} game or build file(s), which must never be committed:`);
    for (const f of found) console.error(`  ${f}`);
    console.error("Take them out (git rm --cached <file>) and, if they were pushed, out of the history too.");
    process.exit(1);
  }
  console.log("check-repo: no game files or build output are tracked");
}
