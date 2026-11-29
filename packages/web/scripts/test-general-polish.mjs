/**
 * Source checks for post–Phase 2 general polish + calm Timecode / Grid UX.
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
const mainSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/main.ts"),
  "utf8",
);
const desktopDts = fs.readFileSync(
  path.join(__dirname, "../src/cueDesktop.d.ts"),
  "utf8",
);
const tempoTrackSrc = fs.readFileSync(
  path.join(__dirname, "../src/TempoTrack.tsx"),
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
assert.match(capsSrc, /export function devicePickerEmptyLabel/);
assert.match(appSrc, /No audio inputs/);
assert.match(tempoTrackSrc, /tempo-track-curve-btn/);
assert.match(tempoTrackSrc, /tempo-track-add-btn/);
assert.doesNotMatch(cssSrc, /\.tempo-map-curve/);
assert.doesNotMatch(cssSrc, /\.tempo-map-seg/);

// Lean Grid: Snap primary; BPM/sig under Timing ▾; Tempo track chip toggles lane.
assert.match(appSrc, /gridTimingMenuOpen/);
assert.match(appSrc, /data-testid="grid-timing-menu-toggle"/);
assert.match(appSrc, /id="grid-timing-menu"/);
assert.match(appSrc, /data-testid="tempo-track-toggle"/);
assert.match(appSrc, /Tempo track/);
assert.doesNotMatch(appSrc, /tempoMapMenuOpen/);
assert.doesNotMatch(appSrc, /Tempo map/);
assert.match(cssSrc, /\.grid-timing-menu-toggle/);
assert.match(cssSrc, /\.tempo-track-toggle/);
// BPM field lives inside Timing panel, not the always-visible settings row.
assert.match(appSrc, /grid-bar-row grid-bar-timing/);
assert.match(appSrc, /className="bpm-input"/);

// Timecode panel + Window menu (not File).
assert.match(appSrc, /timecodePanelOpen/);
assert.match(appSrc, /openTimecodePanel/);
assert.match(appSrc, /id="timecode-panel"/);
assert.match(appSrc, /Timecode…/);
assert.match(appSrc, /showInAppWindowMenu/);
assert.match(appSrc, /case "timecode"/);
assert.match(cssSrc, /\.timecode-panel\b/);
assert.match(cssSrc, /\.timecode-section\b/);
assert.match(desktopDts, /\|\s*"timecode"/);
assert.match(mainSrc, /label: "Timecode…"/);
assert.match(mainSrc, /\|\s*"timecode"/);
assert.match(mainSrc, /is\("KeyT", "t"\)/);
// Preload must whitelist "timecode" or Window → Timecode… is silently dropped.
const preloadSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/preload.ts"),
  "utf8",
);
assert.match(preloadSrc, /\|\s*"timecode"/);
assert.match(
  preloadSrc,
  /FILE_ACTIONS = new Set<CueDesktopFileAction>\(\[[^\]]*"[^"]*timecode"/s,
);
assert.match(appSrc, /dualPathFileActions/);
assert.match(appSrc, /"timecode"/);
// Sync/Gen are chips → panel, not chrome drawers.
assert.doesNotMatch(appSrc, /shellDrawer === "sync"/);
assert.doesNotMatch(appSrc, /shellDrawer === "generate"/);
assert.doesNotMatch(appSrc, /toggleShellDrawer\("sync"\)/);
assert.doesNotMatch(appSrc, /id="shell-drawer-sync"/);
assert.match(appSrc, /null \| "loop" \| "grid" \| "osc"/);
// Gen enum deferred until Timecode opens.
assert.match(appSrc, /if \(!timecodePanelOpen\) return;/);
assert.doesNotMatch(appSrc, /shellDrawer !== "generate"/);

// Loop drawer: one UI typeface/size/weight (no mono mix on times/kbd).
assert.match(cssSrc, /\.rehearsal-bar \{[^}]*font-family:\s*var\(--font\)/s);
assert.match(cssSrc, /\.rehearsal-bar \{[^}]*font-size:\s*0\.8rem/s);
assert.match(
  cssSrc,
  /\.rehearsal-bar[\s\S]*?\.loop-point-val,\s*\n\.rehearsal-bar kbd \{[^}]*font-family:\s*inherit/s,
);
assert.doesNotMatch(
  cssSrc,
  /\.loop-point-val \{[^}]*font-family:\s*var\(--mono\)/s,
);

console.log(
  JSON.stringify({
    ok: true,
    focusVisible: true,
    emptyCues: true,
    fileAccel: true,
    oscDesktopOnly: true,
    leanGrid: true,
    timecodePanel: true,
    windowMenu: true,
  }),
);
