// Releases what tools/build.mjs built: tags v<version> and makes the GitHub release with the two
// zips as its downloads. The zips are never committed; the release is where they live.
//
//   node tools/release.mjs             checks everything and says what it would do; changes nothing
//   node tools/release.mjs --yes       makes the tag and the GitHub release
//   node tools/release.mjs --yes --nexus
//                                      then also uploads the mod's zip to its Nexus page (mod.json's
//                                      page, nexus/nexus.json) with EDGErepo's Nexus tool, cloned at
//                                      its tag v1 as every Edgemodders release workflow does; needs
//                                      the owner's Nexus key on this PC
//
// Run it only when the owner asks for a release, after every in-game test of the build has passed.
// It stops unless: mod.json is not marked unreleased, docs/changelog.md has a section for the
// version (the release notes), the README names the version, the working tree is clean and pushed,
// the build in out/ is of this commit and its files are unchanged, and no game file is tracked.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { checkRepo } from "./check-repo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const yes = args.includes("--yes");
const nexus = args.includes("--nexus");
const mod = JSON.parse(fs.readFileSync(path.join(root, "mod.json"), "utf8"));
const version = mod.version;
const tag = `v${version}`;
const out = path.join(root, "out");

const run = (cmd, a, o = {}) => spawnSync(cmd, a, { cwd: root, encoding: "utf8", ...o });
const git = (...a) => run("git", a).stdout.trim();
const problems = [];
const need = (ok, text) => ok || problems.push(text);

// ---- the notes, from the changelog -------------------------------------------------------------

const lines = fs.readFileSync(path.join(root, "docs", "changelog.md"), "utf8").split(/\r?\n/);
const start = lines.findIndex((l) => new RegExp(`^## ${version.replace(/\./g, "\\.")}(\\s|$)`).test(l));
let section = [];
if (start >= 0) {
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  section = lines.slice(start + 1, end < 0 ? lines.length : end);
}
// The hand-written Nexus summary sits in a comment under the heading: <!-- nexus ... -->
const from = section.findIndex((l) => l.trim().startsWith("<!-- nexus"));
const to = section.findIndex((l, i) => i >= from && l.includes("-->"));
const nexusLines = from >= 0 && to > from ? section.slice(from + 1, to).map((l) => l.trim()).filter(Boolean) : [];
const notes = (from >= 0 && to >= from ? [...section.slice(0, from), ...section.slice(to + 1)] : section).join("\n").trim();

// ---- checks --------------------------------------------------------------------------------------

need(!mod.unreleased, 'mod.json says "unreleased": take the line out when the owner asks for the first release');
need(start >= 0 && notes, `docs/changelog.md has no section "## ${version} (date)" with lines in it`);
need(fs.readFileSync(path.join(root, "README.md"), "utf8").includes(version), `README.md does not name ${version}: update its status line and the status badge`);
const tracked = checkRepo();
need(!tracked.length, `the repo tracks game or build files: ${tracked.join(", ")}`);
need(git("status", "--porcelain") === "", "the working tree has uncommitted changes");
run("git", ["fetch", "--quiet", "origin"]);
const head = git("rev-parse", "HEAD");
need(head === git("rev-parse", "origin/main"), "HEAD is not origin/main: push first");
need(git("tag", "--list", tag) === "" && run("git", ["ls-remote", "--tags", "origin", tag]).stdout.trim() === "", `the tag ${tag} exists already`);

let build;
try {
  build = JSON.parse(fs.readFileSync(path.join(out, "build.json"), "utf8"));
} catch {
  problems.push("out/build.json is missing: run node tools/build.mjs first");
}
const zips = [];
if (build) {
  need(build.version === version, `out/ holds a build of ${build.version}, not ${version}: build again`);
  need(build.commit === head && !build.dirty, "out/ was not built from this commit with a clean tree: build again");
  for (const f of build.files) {
    const file = path.join(out, f.name);
    const same = fs.existsSync(file) && createHash("sha256").update(fs.readFileSync(file)).digest("hex") === f.sha256;
    need(same, `out/${f.name} is missing or changed since the build`);
    zips.push(file);
  }
}
if (nexus) {
  need(nexusLines.length, `the ${version} section has no Nexus summary (<!-- nexus ... -->)`);
}
need(run("gh", ["--version"]).status === 0, "the GitHub CLI (gh) is not installed");

console.log(`Hong Kong ${version}, commit ${head.slice(0, 7)}`);
for (const f of build?.files ?? []) console.log(`  ${f.name}  ${(f.bytes / 1048576).toFixed(1)} MB  sha256 ${f.sha256}`);
if (problems.length) {
  console.error(`\nNot ready to release (${problems.length}):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
if (!yes) {
  console.log(`\nReady. With --yes this would tag ${tag} at ${head.slice(0, 7)} and make the GitHub release "Hong Kong ${version}" with ${zips.length} files${nexus ? ", then upload to Nexus" : ""}.`);
  console.log("Nothing was changed.");
  process.exit(0);
}

// ---- the release -----------------------------------------------------------------------------------

const work = fs.mkdtempSync(path.join(os.tmpdir(), "hongkong-release-"));
const notesFile = path.join(work, "notes.md");
const sums = build.files.map((f) => `- \`${f.name}\`: SHA-256 \`${f.sha256}\``).join("\n");
fs.writeFileSync(notesFile, `${notes}\n\n**Files**\n\n${sums}\n\nThe map's models (in \`HongKong-starter.zip\`) are under the Open Database License, © OpenStreetMap contributors.\n`);
const made = run("gh", ["release", "create", tag, ...zips, "--target", head, "--title", `Hong Kong ${version}`, "--notes-file", notesFile], { stdio: "inherit" });
if (made.status !== 0) {
  console.error("The GitHub release failed; nothing was uploaded to Nexus.");
  process.exit(1);
}

if (nexus) {
  // The Nexus tool every Edgemodders repo shares, at the tag its release workflows use.
  const cloned = run("git", ["-c", "advice.detachedHead=false", "clone", "--quiet", "--depth", "1", "--branch", "v1", "https://github.com/Edgemodders/EDGErepo", path.join(work, "EDGErepo")], { cwd: work, stdio: "inherit" });
  if (cloned.status !== 0) {
    console.error("Nexus: EDGErepo could not be cloned at v1. The GitHub release is made; nothing was uploaded to Nexus.");
    process.exit(1);
  }
  const tool = path.join(work, "EDGErepo", "tools", "nexus", "nexus.mjs");
  const nexusNotes = path.join(work, "nexus-notes.txt");
  fs.writeFileSync(nexusNotes, [...nexusLines, `Full changelog: https://github.com/Edgemodders/HongKong/blob/main/docs/changelog.md`].join("\n") + "\n");
  for (const step of [["check", "--version", version, "--notes", nexusNotes], ["release", "--version", version, "--zip", zips[0], "--notes", nexusNotes]]) {
    const r = run("node", [tool, ...step], { stdio: "inherit" });
    if (r.status !== 0) {
      console.error(`Nexus: "${step[0]}" failed. The GitHub release is made; run the Nexus tool again by hand once fixed.`);
      process.exit(1);
    }
  }
}
fs.rmSync(work, { recursive: true, force: true });
console.log(`Released ${tag}.`);
