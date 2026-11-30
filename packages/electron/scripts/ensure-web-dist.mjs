#!/usr/bin/env node
/**
 * Rebuild @cuedesigner/core + @cuedesigner/web so unpackaged Electron
 * (`packages/web/dist`) cannot silently serve a stale UI after a branch
 * checkout. Skipped when CUEDESIGNER_DEV_URL points at Vite.
 *
 * Also skips when packages/web/dist is newer than web/core sources
 * (fast Electron relaunch). Force with CUEDESIGNER_FORCE_WEB_BUILD=1.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "..", "..", "..");
const webDistIndex = path.join(repoRoot, "packages", "web", "dist", "index.html");

if (process.env.CUEDESIGNER_DEV_URL) {
  console.log(
    `[ensure-web-dist] skipped — CUEDESIGNER_DEV_URL=${process.env.CUEDESIGNER_DEV_URL} (Vite serves UI)`,
  );
  process.exit(0);
}

function newestMtimeMs(rootDir, filter) {
  let newest = 0;
  if (!fs.existsSync(rootDir)) return 0;
  const stack = [rootDir];
  while (stack.length > 0) {
    const dir = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "dist") continue;
        stack.push(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (filter && !filter(full)) continue;
      try {
        const m = fs.statSync(full).mtimeMs;
        if (m > newest) newest = m;
      } catch {
        /* ignore */
      }
    }
  }
  return newest;
}

function isWebDistFresh() {
  if (process.env.CUEDESIGNER_FORCE_WEB_BUILD === "1") return false;
  if (!fs.existsSync(webDistIndex)) return false;
  let distMtime;
  try {
    distMtime = fs.statSync(webDistIndex).mtimeMs;
  } catch {
    return false;
  }
  const srcRoots = [
    path.join(repoRoot, "packages", "web", "src"),
    path.join(repoRoot, "packages", "core", "src"),
  ];
  const extraFiles = [
    path.join(repoRoot, "packages", "web", "index.html"),
    path.join(repoRoot, "packages", "web", "vite.config.ts"),
    path.join(repoRoot, "packages", "web", "package.json"),
    path.join(repoRoot, "packages", "web", "tsconfig.json"),
    path.join(repoRoot, "packages", "core", "package.json"),
    path.join(repoRoot, "packages", "core", "tsconfig.json"),
  ];
  let newestSrc = 0;
  for (const root of srcRoots) {
    newestSrc = Math.max(
      newestSrc,
      newestMtimeMs(root, (f) => /\.(tsx?|jsx?|css|json)$/.test(f)),
    );
  }
  for (const file of extraFiles) {
    if (!fs.existsSync(file)) continue;
    try {
      newestSrc = Math.max(newestSrc, fs.statSync(file).mtimeMs);
    } catch {
      /* ignore */
    }
  }
  return newestSrc > 0 && newestSrc <= distMtime;
}

if (isWebDistFresh()) {
  console.log(
    "[ensure-web-dist] skipped — packages/web/dist is newer than web/core sources (set CUEDESIGNER_FORCE_WEB_BUILD=1 to rebuild)",
  );
  process.exit(0);
}

function run(workspace, script, env = {}) {
  console.log(`[ensure-web-dist] npm run ${script} -w ${workspace}`);
  const result = spawnSync("npm", ["run", script, "-w", workspace], {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });
  if ((result.status ?? 1) !== 0) {
    process.exit(result.status ?? 1);
  }
}

// Order matters: web typechecks against @cuedesigner/core dist exports
// (copyCuesBetweenSections, Project.sections, …). Never build web first.
console.log(
  "[ensure-web-dist] 1/2 build @cuedesigner/core (includes sections.ts exports)",
);
run("@cuedesigner/core", "build");
console.log("[ensure-web-dist] 2/2 build @cuedesigner/web → packages/web/dist");
// Skip web's nested prebuild — core was just built above
run("@cuedesigner/web", "build", { CUEDESIGNER_CORE_BUILT: "1" });
console.log(
  "[ensure-web-dist] packages/web/dist is fresh (Sections / latest UI available for Electron)",
);
