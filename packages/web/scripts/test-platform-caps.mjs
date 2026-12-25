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
assert.match(src, /export function hasOscTargetProbe/);
assert.match(src, /export function hasNetworkTimecodeUdp/);
assert.match(src, /export function isSecureMediaContext/);
assert.match(src, /export function mediaEnumBlockedReason/);
assert.match(src, /export function formatMediaAccessError/);
assert.match(src, /export function supportsAudioOutputSinkId/);
assert.match(src, /export function devicePickerEmptyLabel/);
assert.match(src, /setOscListen/);
assert.match(src, /Needs HTTPS or localhost/);
assert.match(src, /if \(loading\) return "Scanning…"/);
assert.match(src, /return emptyFallback/);

/** Mirror of devicePickerEmptyLabel for pure logic checks (source also asserted). */
function devicePickerEmptyLabel(
  loading,
  issue,
  emptyFallback,
  maxLen = 42,
) {
  if (loading) return "Scanning…";
  const trimmed = issue?.trim();
  if (trimmed) {
    if (trimmed.length <= maxLen) return trimmed;
    return `${trimmed.slice(0, Math.max(0, maxLen - 1))}…`;
  }
  return emptyFallback;
}

assert.equal(devicePickerEmptyLabel(true, "ignored", "No audio inputs"), "Scanning…");
assert.equal(
  devicePickerEmptyLabel(false, "MIDI access denied", "No MIDI inputs"),
  "MIDI access denied",
);
assert.equal(
  devicePickerEmptyLabel(
    false,
    "Needs HTTPS or localhost (secure context) for mic / MIDI",
    "No audio inputs",
  ),
  "Needs HTTPS or localhost (secure context)…",
);
assert.equal(
  devicePickerEmptyLabel(false, "x".repeat(50), "No audio inputs", 10),
  "xxxxxxxxx…",
);
assert.equal(devicePickerEmptyLabel(false, null, "No MIDI inputs"), "No MIDI inputs");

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
assert.match(appSrc, /Desktop only/);
assert.doesNotMatch(appSrc, /UDP: desktop/);
assert.match(appSrc, /devicePickerEmptyLabel/);
assert.match(appSrc, /No audio inputs/);
assert.match(appSrc, /No audio outputs/);
assert.match(appSrc, /if \(!timecodePanelOpen\) return;/);
assert.match(appSrc, /media-cap-hint/);
assert.match(appSrc, /cuedesigner-osc/);
assert.match(appSrc, /cue-list-empty/);
assert.match(appSrc, /fileAccel\(/);
assert.match(appSrc, /Import Tempo MIDI…/);

const cssSrc = fs.readFileSync(
  path.join(__dirname, "../src/styles.css"),
  "utf8",
);
assert.match(cssSrc, /:focus-visible/);
assert.match(cssSrc, /\.cue-list-empty/);
assert.match(cssSrc, /\.tempo-track-curve-btn/);
assert.doesNotMatch(cssSrc, /\.tempo-map-curve/);
assert.doesNotMatch(cssSrc, /\.tempo-map-seg/);

const readme = fs.readFileSync(
  path.join(__dirname, "../../../README.md"),
  "utf8",
);
assert.match(readme, /Desktop ↔ web parity/);
assert.match(readme, /Live OSC UDP/);
assert.match(readme, /Import Tempo MIDI/);

console.log("test-platform-caps: ok");
