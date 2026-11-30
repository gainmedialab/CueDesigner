#!/usr/bin/env node
/**
 * Rebuild @cuedesigner/core + @cuedesigner/web so unpackaged Electron
 * (`packages/web/dist`) cannot silently serve a stale UI after a branch
 * checkout. Skipped when CUEDESIGNER_DEV_URL points at Vite.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "..", "..", "..");

if (process.env.CUEDESIGNER_DEV_URL) {
  console.log(
    `[ensure-web-dist] skipped — CUEDESIGNER_DEV_URL=${process.env.CUEDESIGNER_DEV_URL} (Vite serves UI)`,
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
