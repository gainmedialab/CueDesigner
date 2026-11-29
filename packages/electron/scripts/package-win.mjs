#!/usr/bin/env node
/**
 * Run electron-builder for Windows targets.
 *
 * On win32: NSIS setup + portable (rcedit stamps icon/metadata; Authenticode if CSC_*).
 * On Linux/macOS:
 *   - signAndEditExecutable=false (no Wine/rcedit for asar integrity)
 *   - full package builds **portable** only — NSIS finalization runs the stub under
 *     Wine and is unreliable off Windows; use a Windows host for `-setup.exe`
 *   - `--dir-only` still produces `release/win-unpacked` for CI layout smoke
 *
 * Extra CLI args after `--` are forwarded to electron-builder.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronRoot = path.join(__dirname, "..");

const dirOnly = process.argv.includes("--dir-only");
const forwarded = process.argv.slice(2).filter((a) => a !== "--dir-only");

const args = [
  "electron-builder",
  "--config",
  "electron-builder.yml",
  "--win",
  "--publish",
  "never",
];

if (dirOnly) {
  args.push("--dir");
}

if (process.platform !== "win32") {
  args.push("--config.win.signAndEditExecutable=false");
  if (!dirOnly) {
    // Override yml targets: portable works cross-platform; NSIS needs win32.
    args.push("--config.win.target=portable");
  }
  console.log(
    "[package:win] Non-Windows host: signAndEditExecutable=false" +
      (dirOnly ? " (dir smoke)." : " + portable only.") +
      "\n  On Windows, `npm run package:win` also builds the NSIS setup installer." +
      "\n  Set CSC_LINK on a Windows host to Authenticode-sign.",
  );
}

args.push(...forwarded);

const result = spawnSync("npx", args, {
  cwd: electronRoot,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env,
});

process.exit(result.status ?? 1);
