#!/usr/bin/env node
/**
 * prebuild / pretypecheck for @cuedesigner/web — core dist must exist first
 * so tsc sees copyCuesBetweenSections, Project.sections, etc.
 * Skipped when CUEDESIGNER_CORE_BUILT=1 (ensure-web-dist already built core).
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (process.env.CUEDESIGNER_CORE_BUILT === "1") {
  console.log("[ensure-core] skipped (CUEDESIGNER_CORE_BUILT=1)");
  process.exit(0);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "..", "..", "..");

console.log("[ensure-core] npm run build -w @cuedesigner/core (before web)");
const result = spawnSync("npm", ["run", "build", "-w", "@cuedesigner/core"], {
  cwd: repoRoot,
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
