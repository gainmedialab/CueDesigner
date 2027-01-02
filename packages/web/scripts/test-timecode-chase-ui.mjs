/**
 * Static checks for the freewheel / lock error / correction UI and web limits.
 *   npm run test:timecode-chase
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TC_LOCK_ERROR_WEB, syncLockChipLabel } from "@cuedesigner/core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const app = read("packages/web/src/App.tsx");
const panelAt = app.indexOf("<TimecodeChaseSettings");
assert.ok(panelAt > 0, "settings are in the Timecode panel");
assert.match(app, /tc-strip-freewheel/);
assert.match(app, /tc-strip-corrected/);
assert.match(app, /liveLock: isDesktopShell/);

const panel = read("packages/web/src/TimecodeChaseSettings.tsx");
for (const id of [
  "tc-freewheel-sec",
  "tc-freewheel-stop",
  "tc-lock-reset",
  "tc-lock-web-note",
  "tc-correction-toggle",
  "tc-correction-limit",
  "tc-correction-status",
]) {
  assert.ok(panel.includes(id), id);
}
assert.match(panel, /checked=\{desktop && prefs\.correctionEnabled\}/);
assert.match(panel, /disabled=\{!desktop\}/);

assert.match(TC_LOCK_ERROR_WEB, /desktop app/);
assert.doesNotMatch(syncLockChipLabel("ltc", "locked", false), /lock/i);
assert.match(syncLockChipLabel("ltc", "locked", true), /Locked/);

// Machine settings: opening someone else's show must not switch correction on.
const project = read("packages/core/src/index.ts") + read("packages/core/src/types.ts");
assert.doesNotMatch(project, /correctionEnabled|freewheelSec/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Freewheel —/);
assert.match(help, /Lock error —/);
assert.match(help, /Correct incoming timecode —/);
assert.match(help, /Forward jump —/);
assert.match(app, /chaseAdvanceIsForwardJump/);
assert.match(app, /planChaseCrossing/);
assert.match(app, /chaseLandingWindowSec/);
assert.match(app, /chaseJumpSkipLogLine/);
assert.match(app, /chaseJumpWallRef/);
assert.match(help, /while chase is locked or freewheeling/);
assert.match(app, /generateOutputRunning/);
assert.match(app, /followedGenerateMediaSecRef/);
assert.doesNotMatch(app, /Emits only while Internal Sync is playing/);
const generateSrc = read("packages/web/src/timecodeGenerate.ts");
assert.match(generateSrc, /chase lock \/ freewheel/);
assert.doesNotMatch(generateSrc, /press Play \(Internal Sync\)/);

console.log("test-timecode-chase-ui: ok");
