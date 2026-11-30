#!/usr/bin/env node
/**
 * Refuse packaging unless packages/electron/package.json is an alpha prerelease.
 * Prevents emitting ShowCueDesigner-0.1.0-mac-*.dmg from a stale main / wrong checkout
 * while believing you're on the PR #33 branch.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgPath = path.join(here, "..", "package.json");
const rootPkgPath = path.join(here, "..", "..", "..", "package.json");

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, "utf8"));
const version = String(pkg.version ?? "");
const rootVersion = String(rootPkg.version ?? "");

const ALPHA_RE = /^\d+\.\d+\.\d+-alpha\.\d+$/;

function fail(msg) {
  console.error(`[package] ${msg}`);
  console.error(
    `  electron package.json: ${pkgPath}\n` +
      `  version there: ${version || "(missing)"}\n` +
      `  root version:  ${rootVersion || "(missing)"}\n` +
      `  Fix:\n` +
      `    git fetch origin && git checkout cursor/showcuedesigner-rename-e54e && git pull\n` +
      `    node -p "require('./packages/electron/package.json').version"\n` +
      `    # must print 0.1.0-alpha.N — then:\n` +
      `    rm -rf packages/electron/renderer packages/electron/release\n` +
      `    # if hdiutil detach failed: hdiutil detach /dev/diskN -force\n` +
      `    npm run package:mac`,
  );
  process.exit(1);
}

if (!ALPHA_RE.test(version)) {
  fail(
    `Refusing to package version "${version}". Expected 0.1.0-alpha.N (not plain 0.1.0).`,
  );
}
if (!ALPHA_RE.test(rootVersion)) {
  fail(
    `Root package.json version is "${rootVersion}" (expected alpha). Checkout is inconsistent.`,
  );
}
if (version !== rootVersion) {
  fail(
    `Version mismatch: electron=${version} root=${rootVersion}. Keep them identical.`,
  );
}

console.log(`[package] version OK: ${version}`);
console.log(
  `[package] expected artifact: ShowCueDesigner-${version}-mac-<arch>.dmg`,
);
console.log(
  `[package] if About later shows plain 0.1.0, you installed a different/stale .app`,
);
