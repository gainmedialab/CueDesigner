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

// Grid: Snap/Click/Follow + BPM on default row; Timing ▾ nests remaining fields.
assert.match(appSrc, /data-testid="grid-drawer"/);
assert.match(appSrc, /grid-bar-row grid-bar-controls/);
assert.match(appSrc, /data-testid="grid-bpm"/);
assert.match(appSrc, /data-testid="grid-timing-menu-toggle"/);
assert.match(appSrc, /id="grid-timing-menu"/);
assert.match(appSrc, /openTempoTrackFromMenu/);
assert.match(appSrc, /Tempo Track/);
assert.doesNotMatch(appSrc, /data-testid="tempo-track-toggle"/);
assert.doesNotMatch(appSrc, /tempoMapMenuOpen/);
assert.doesNotMatch(appSrc, /Tempo map/);
assert.match(cssSrc, /\.grid-timing-toggle/);
assert.doesNotMatch(cssSrc, /\.tempo-track-toggle/);
assert.match(appSrc, /className="bpm-input"/);
// Time sig inputs are 2-digit compact fields.
assert.match(cssSrc, /\.time-sig input/);
assert.match(appSrc, /maxLength=\{2\}/);
// Zoom lives on the timeline (Cubase/Logic style), not in the Grid drawer.
assert.match(appSrc, /data-testid="timeline-zoom"/);
assert.match(cssSrc, /\.timeline-zoom\b/);
assert.doesNotMatch(appSrc, /className="grid-field zoom-field"/);
assert.doesNotMatch(appSrc, /className="zoom-value"/);

// Timecode panel + Window menu (not File).
assert.match(appSrc, /timecodePanelOpen/);
assert.match(appSrc, /openTimecodePanel/);
assert.match(appSrc, /id="timecode-panel"/);
assert.match(appSrc, /Timecode…/);
assert.match(appSrc, /showInAppWindowMenu/);
assert.match(appSrc, /case "timecode"/);
assert.match(appSrc, /case "tempo-track"/);
assert.match(cssSrc, /\.timecode-panel\b/);
assert.match(cssSrc, /\.timecode-section\b/);
assert.match(desktopDts, /\|\s*"timecode"/);
assert.match(desktopDts, /\|\s*"tempo-track"/);
assert.match(mainSrc, /label: "Timecode…"/);
assert.match(mainSrc, /label: "Tempo Track"/);
assert.match(mainSrc, /\|\s*"timecode"/);
assert.match(mainSrc, /\|\s*"tempo-track"/);
assert.match(mainSrc, /is\("KeyT", "t"\)/);
// Preload must whitelist Window actions or they are silently dropped.
const preloadSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/preload.ts"),
  "utf8",
);
assert.match(preloadSrc, /\|\s*"timecode"/);
assert.match(preloadSrc, /\|\s*"tempo-track"/);
assert.match(
  preloadSrc,
  /FILE_ACTIONS = new Set<CueDesktopFileAction>\(\[[^\]]*"[^"]*timecode"/s,
);
assert.match(
  preloadSrc,
  /FILE_ACTIONS = new Set<CueDesktopFileAction>\(\[[^\]]*"[^"]*tempo-track"/s,
);
assert.match(appSrc, /dualPathFileActions/);
assert.match(appSrc, /"timecode"/);
assert.match(appSrc, /"tempo-track"/);
// Timecode lives in Window panel (not a transport chip / chrome drawer).
assert.doesNotMatch(appSrc, /data-testid="timecode-chip"/);
assert.match(appSrc, /id="timecode-panel"/);
assert.doesNotMatch(appSrc, />\s*Sync\s*\n/);
assert.doesNotMatch(appSrc, />\s*Gen\s*\n/);
assert.doesNotMatch(appSrc, /shellDrawer === "sync"/);
assert.doesNotMatch(appSrc, /shellDrawer === "generate"/);
assert.doesNotMatch(appSrc, /toggleShellDrawer\("sync"\)/);
assert.doesNotMatch(appSrc, /id="shell-drawer-sync"/);
assert.match(appSrc, /null \| "loop" \| "grid" \| "osc"/);
// Sections Track lives in Window (not a transport chip).
assert.doesNotMatch(appSrc, /data-testid="sections-track-toggle"/);
assert.match(appSrc, /data-testid="window-sections-track"/);
assert.match(appSrc, /openSectionsTrackFromMenu/);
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
    timecodeViaWindow: true,
    tempoViaWindow: true,
    sectionsViaWindow: true,
    timecodePanel: true,
    windowMenu: true,
  }),
);
