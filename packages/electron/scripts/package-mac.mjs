#!/usr/bin/env node
/**
 * macOS package entry: re-check alpha version, pass it explicitly to
 * electron-builder (extraMetadata.version) so artifact names / About cannot
 * silently fall back to a plain 0.1.0 from another package.json.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgDir = path.join(here, "..");
const pkg = JSON.parse(
  fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"),
);
const version = String(pkg.version ?? "");

if (!/^\d+\.\d+\.\d+-alpha\.\d+$/.test(version)) {
  console.error(
    `[package:mac] Refusing version "${version}" — run ensure-alpha-version.mjs first.`,
  );
  process.exit(1);
}

const extraArgs = process.argv.slice(2);
const args = [
  "electron-builder",
  "--config",
  "electron-builder.yml",
  "--mac",
  "--publish",
  "never",
  `-c.extraMetadata.version=${version}`,
  ...extraArgs,
];

console.log(`[package:mac] electron-builder with version=${version}`);
console.log(
  `[package:mac] expected: ShowCueDesigner-${version}-mac-<arch>.dmg (+ .zip)`,
);

const result = spawnSync("npx", args, {
  cwd: pkgDir,
  stdio: "inherit",
  env: {
    ...process.env,
    // Some electron-builder paths also read npm_package_version.
    npm_package_version: version,
  },
  shell: process.platform === "win32",
});

if (result.status !== 0) {
  console.error(
    `[package:mac] electron-builder exited ${result.status ?? "signal"}.\n` +
      `  If you saw "hdiutil detach … exit code 16", the volume is busy — run:\n` +
      `    hdiutil detach /dev/diskN -force\n` +
      `    rm -rf packages/electron/release\n` +
      `    npm run package:mac\n` +
      `  Do not install a ShowCueDesigner-0.1.0-mac-*.dmg (wrong / stale version).`,
  );
  process.exit(result.status ?? 1);
}

const releaseDir = path.join(pkgDir, "release");
const expectedPrefix = `ShowCueDesigner-${version}-mac-`;
let found = [];
try {
  found = fs
    .readdirSync(releaseDir)
    .filter((name) => name.startsWith(expectedPrefix) && name.endsWith(".dmg"));
} catch {
  found = [];
}

if (found.length === 0) {
  console.error(
    `[package:mac] No ${expectedPrefix}*.dmg in release/.\n` +
      `  Listing release/ (if any wrong 0.1.0 artifacts, delete them):\n` +
      `    ls -la ${releaseDir}`,
  );
  process.exit(1);
}

console.log(`[package:mac] OK: ${found.join(", ")}`);
