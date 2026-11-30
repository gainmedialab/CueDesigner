#!/usr/bin/env node
/**
 * Copy the built web UI into packages/electron/renderer so electron-builder
 * can ship a self-contained desktop app (no workspace sibling paths at runtime).
 *
 * Always refreshes packages/web/dist first (via ensure-web-dist.mjs) so a
 * branch checkout cannot leave Electron loading a stale unpackaged UI.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronRoot = path.join(__dirname, "..");
const webDist = path.join(electronRoot, "..", "web", "dist");
const rendererDest = path.join(electronRoot, "renderer");
const indexHtml = path.join(webDist, "index.html");
const tsconfig = path.join(electronRoot, "tsconfig.json");
const ensureWebDist = path.join(__dirname, "ensure-web-dist.mjs");
const tscBin = path.join(
  electronRoot,
  "..",
  "..",
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsc.cmd" : "tsc",
);

if (!fs.existsSync(tscBin)) {
  console.error(
    `[prepare-renderer] Missing TypeScript binary at ${path.relative(process.cwd(), tscBin)}.\n` +
      "  Run: npm install",
  );
  process.exit(1);
}

console.log("[prepare-renderer] Ensuring packages/web/dist is current…");
const webBuild = spawnSync(process.execPath, [ensureWebDist], {
  cwd: electronRoot,
  stdio: "inherit",
  env: process.env,
});
if ((webBuild.status ?? 1) !== 0) {
  process.exit(webBuild.status ?? 1);
}

console.log("[prepare-renderer] Building Electron main/preload from src/ → dist/");
const build = spawnSync(tscBin, ["-p", tsconfig], {
  cwd: electronRoot,
  stdio: "inherit",
});
if ((build.status ?? 1) !== 0) {
  process.exit(build.status ?? 1);
}

if (!fs.existsSync(indexHtml)) {
  console.error(
    "[prepare-renderer] Missing packages/web/dist/index.html after ensure-web-dist.\n" +
      "  Run: npm run build -w @cuedesigner/core && npm run build -w @cuedesigner/web",
  );
  process.exit(1);
}

fs.rmSync(rendererDest, { recursive: true, force: true });
fs.cpSync(webDist, rendererDest, { recursive: true });

const files = fs.readdirSync(rendererDest);
console.log(
  `[prepare-renderer] Copied ${files.length} entries → ${path.relative(process.cwd(), rendererDest)}`,
);
