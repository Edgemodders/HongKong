// A small REDbridge client for the build: starts the bridge with the game folder and speaks
// JSON-RPC 2.0 over its stdio, Content-Length framed. REDbridge is its own program (GPL-3.0);
// this protocol is the only contract. The same client as EDGEmap's src/bridge.ts, in plain JS.
import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";

export class Bridge {
  #child;
  #buffer = Buffer.alloc(0);
  #nextId = 1;
  #pending = new Map();
  log = [];

  constructor(exe, gameDir) {
    this.exe = exe;
    this.gameDir = gameDir;
  }

  start() {
    const env = { ...process.env };
    const dotnet = dotnetRoot();
    if (dotnet) env.DOTNET_ROOT = dotnet;
    const child = spawn(this.exe, this.gameDir ? ["--game", this.gameDir] : [], { env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    this.#child = child;
    child.stderr.on("data", (chunk) => {
      for (const line of chunk.toString("utf8").split(/\r?\n/)) if (line.trim()) this.log.push(line);
    });
    child.stdout.on("data", (chunk) => this.#receive(chunk));
    const fail = (text) => {
      for (const p of this.#pending.values()) p.reject(new Error(text));
      this.#pending.clear();
    };
    child.on("exit", (code) => fail(`REDbridge exited (${code ?? "signal"})`));
    child.on("error", (err) => fail(`REDbridge did not start: ${err.message}`));
  }

  stop() {
    const child = this.#child;
    this.#child = undefined;
    if (!child || child.exitCode !== null) return;
    child.stdin.end();
    setTimeout(() => child.exitCode === null && child.kill(), 2000).unref();
  }

  call(method, params = {}) {
    if (!this.#child) return Promise.reject(new Error("REDbridge is not running"));
    const id = this.#nextId++;
    const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", id, method, params }), "utf8");
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.#child.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "ascii"), body]));
    });
  }

  #receive(chunk) {
    this.#buffer = Buffer.concat([this.#buffer, chunk]);
    for (;;) {
      const headerEnd = this.#buffer.indexOf("\r\n\r\n");
      if (headerEnd < 0) return;
      const m = /content-length:\s*(\d+)/i.exec(this.#buffer.subarray(0, headerEnd).toString("ascii"));
      const start = headerEnd + 4;
      if (!m) {
        this.#buffer = this.#buffer.subarray(start);
        continue;
      }
      const length = Number(m[1]);
      if (this.#buffer.length < start + length) return;
      const text = this.#buffer.subarray(start, start + length).toString("utf8");
      this.#buffer = this.#buffer.subarray(start + length);
      let msg;
      try {
        msg = JSON.parse(text);
      } catch {
        continue;
      }
      const p = typeof msg.id === "number" ? this.#pending.get(msg.id) : undefined;
      if (!p) continue;
      this.#pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message ?? "REDbridge error"));
      else p.resolve(msg.result);
    }
  }
}

/** A per-user .NET 10 runtime, when there is one, for the bridge process only. */
function dotnetRoot() {
  const root = path.join(process.env.LOCALAPPDATA ?? "", "Microsoft", "dotnet");
  try {
    return fs.readdirSync(path.join(root, "shared", "Microsoft.NETCore.App")).some((v) => v.startsWith("10.")) ? root : undefined;
  } catch {
    return undefined;
  }
}

const parts = (tag) => tag.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
const newestFirst = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if ((y[i] ?? 0) !== (x[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0);
  return 0;
};

function newestIn(dir) {
  try {
    const tags = fs.readdirSync(dir).filter((t) => fs.existsSync(path.join(dir, t, "REDbridge.exe"))).sort(newestFirst);
    return tags.length ? path.join(dir, tags[0], "REDbridge.exe") : undefined;
  } catch {
    return undefined;
  }
}

/** The REDbridge to run: the one given, else the newest REDcode, EDGEdeck or REDnode fetched. */
export function findBridge(given) {
  if (given && fs.existsSync(given)) return given;
  const appData = process.env.APPDATA ?? "";
  const found = [];
  for (const code of ["Code", "Code - Insiders", "VSCodium"]) {
    for (const ext of ["edgemodders.redcode-cyberpunk", "edgemodders.edgedeck"]) {
      const exe = newestIn(path.join(appData, code, "User", "globalStorage", ext, "bridge"));
      if (exe) found.push(exe);
    }
  }
  const own = newestIn(path.join(process.env.LOCALAPPDATA ?? "", "REDnode", "bridge"));
  if (own) found.push(own);
  found.sort((a, b) => newestFirst(path.basename(path.dirname(a)), path.basename(path.dirname(b))));
  return found[0];
}

const isGame = (dir) => !!dir && fs.existsSync(path.join(dir, "bin", "x64", "Cyberpunk2077.exe"));

/** The game folder: the one given, else the usual Steam and GOG places. */
export function findGame(given) {
  if (isGame(given)) return given;
  const guesses = [];
  for (const drive of "CDEFGHIJKL") {
    guesses.push(`${drive}:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077`, `${drive}:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077`, `${drive}:\\GOG Games\\Cyberpunk 2077`, `${drive}:\\Games\\Cyberpunk 2077`);
  }
  return guesses.find(isGame);
}
