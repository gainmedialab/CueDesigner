/**
 * Source checks for post–Phase 2 general polish.
 *   node packages/web/scripts/test-general-polish.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appSrc = fs.readFileSync(
  path.join(__dirname, "../src/App.tsx"),
  "utf8",
);
const cssSrc = fs.readFileSync(
  path.join(__dirname, "../src/styles.css"),
  "utf8",
);
const capsSrc = fs.readFileSync(
  path.join(__dirname, "../src/platformCaps.ts"),
  "utf8",
);

assert.match(cssSrc, /button:focus-visible/);
assert.match(cssSrc, /\.cue-list-empty/);
assert.match(appSrc, /No cues yet — Cue \(\{shortcutLabel\("placeCue"\)\}\)/);
assert.match(
  appSrc,
  /Include in Cue at playhead \/ \$\{shortcutLabel\("placeCue"\)\}/,
);
assert.match(appSrc, /const fileAccel =/);
assert.match(appSrc, /Import Tempo MIDI…/);
assert.match(appSrc, /Desktop only/);
assert.doesNotMatch(appSrc, /UDP: desktop/);
assert.match(appSrc, /Outgoing LTC \/ MTC generate"/);
assert.match(capsSrc, /export function devicePickerEmptyLabel/);
assert.match(appSrc, /No audio inputs/);
assert.match(appSrc, /tempo-map-seg/);
assert.match(cssSrc, /\.tempo-map-seg\.ramp/);
assert.doesNotMatch(cssSrc, /\.tempo-map-curve/);
assert.match(
  appSrc,
  /tempoEvents\.length > 1\s*\?\s*tempoChip\s*:\s*null/,
);

// Grid Timing ▾ nests Downbeat / FPS / TC offset; primary keeps BPM + snap.
assert.match(appSrc, /gridTimingMenuOpen/);
assert.match(appSrc, /data-testid="grid-timing-menu-toggle"/);
assert.match(appSrc, /aria-controls="grid-timing-menu"/);
assert.match(appSrc, /id="grid-timing-menu"/);
assert.match(cssSrc, /\.grid-timing-menu-toggle/);
assert.match(cssSrc, /\.grid-timing-menu\b/);
assert.match(appSrc, /grid-bar-row grid-bar-timing/);
assert.match(appSrc, /tempo-map-menu-toggle/);

console.log(
  JSON.stringify({
    ok: true,
    focusVisible: true,
    emptyCues: true,
    fileAccel: true,
    oscDesktopOnly: true,
    devicePickerCopy: true,
    gridIdleMeta: true,
    gridTimingDisclosure: true,
  }),
);
