/**
 * Desktop ↔ web capability helpers (no DOM window.cueDesktop).
 *   node packages/web/scripts/test-platform-caps.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(
  path.join(__dirname, "../src/platformCaps.ts"),
  "utf8",
);

assert.match(src, /export function isDesktopShell/);
assert.match(src, /export function hasOscUdp/);
assert.match(src, /export function isSecureMediaContext/);
assert.match(src, /export function mediaEnumBlockedReason/);
assert.match(src, /export function formatMediaAccessError/);
assert.match(src, /export function supportsAudioOutputSinkId/);
assert.match(src, /setOscListen/);
assert.match(src, /Needs HTTPS or localhost/);

const syncSrc = fs.readFileSync(
  path.join(__dirname, "../src/timecodeSync.ts"),
  "utf8",
);
assert.match(syncSrc, /listLtcAudioDevicesDetailed/);
assert.match(syncSrc, /listMidiInputsDetailed/);
assert.match(syncSrc, /Microphone access denied/);
assert.match(syncSrc, /secure context/);

const genSrc = fs.readFileSync(
  path.join(__dirname, "../src/timecodeGenerate.ts"),
  "utf8",
);
assert.match(genSrc, /listLtcOutputDevicesDetailed/);
assert.match(genSrc, /listMidiOutputsDetailed/);
assert.match(genSrc, /setSinkId unavailable/);
assert.match(genSrc, /never emit on default speakers/);
assert.match(genSrc, /sinkBound/);

const appSrc = fs.readFileSync(
  path.join(__dirname, "../src/App.tsx"),
  "utf8",
);
assert.match(appSrc, /hasOscUdp/);
assert.match(appSrc, /UDP Listen\/Send need the desktop app/);
assert.match(appSrc, /UDP: desktop/);
assert.match(appSrc, /shellDrawer !== "generate"/);
assert.match(appSrc, /media-cap-hint/);
assert.match(appSrc, /cuedesigner-osc/);

const readme = fs.readFileSync(
  path.join(__dirname, "../../../README.md"),
  "utf8",
);
assert.match(readme, /Desktop ↔ web parity/);
assert.match(readme, /Live OSC UDP/);
assert.match(readme, /Import tempo MIDI/);

console.log("test-platform-caps: ok");
