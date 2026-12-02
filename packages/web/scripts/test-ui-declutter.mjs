/**
 * Source checks for approved UI declutter (lean chips + progressive drawers).
 *   node packages/web/scripts/test-ui-declutter.mjs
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
const typesSrc = fs.readFileSync(
  path.join(__dirname, "../../core/src/export/types.ts"),
  "utf8",
);
const helpSrc = fs.readFileSync(
  path.join(__dirname, "../src/helpContent.ts"),
  "utf8",
);

// Footer uses compact tag once; long copy stays for Export / title hover.
assert.match(typesSrc, /export const PYRO_SAFETY_FOOTER/);
assert.match(appSrc, /PYRO_SAFETY_FOOTER/);
assert.match(appSrc, /title=\{PYRO_SAFETY_COPY\}/);
assert.match(appSrc, /className="safety footer-safety"/);
assert.doesNotMatch(appSrc, /className="safety dept-pyro-safety"/);
assert.doesNotMatch(appSrc, /showPyroDeptSafety/);

// Chip strip = Loop / Grid / OSC Wing / Companion (Timecode / Sections / ? moved out).
assert.match(appSrc, /data-testid="loop-chip"/);
assert.match(appSrc, /data-testid="grid-chip"/);
assert.match(appSrc, /data-testid="osc-chip"/);
assert.match(appSrc, /data-testid="companion-chip"/);
assert.match(appSrc, /OSC Wing/);
assert.match(appSrc, /data-testid="companion-chip"[\s\S]*?\n\s*Companion\b/);
assert.doesNotMatch(appSrc, /data-testid="timecode-chip"/);
assert.doesNotMatch(appSrc, /data-testid="sections-track-toggle"/);
assert.doesNotMatch(appSrc, /data-testid="help-toggle"/);
assert.match(appSrc, /shell-toggles/);
assert.match(appSrc, /Live-ops drawers/);

// Idle chip meta gated.
assert.match(appSrc, /loopChipMeta/);
assert.match(appSrc, /oscChipMeta/);
assert.match(appSrc, /companionChipMeta/);
assert.match(appSrc, /gridChipMeta/);
assert.match(
  appSrc,
  /gridChipMeta \? \(\s*<span className="shell-toggle-meta">\{gridChipMeta\}<\/span>/,
);
assert.doesNotMatch(appSrc, /tempo-toggle/);
assert.doesNotMatch(appSrc, /data-testid="tempo-track-toggle"/);
assert.match(appSrc, /openTempoTrackFromMenu/);
assert.match(appSrc, /openSectionsTrackFromMenu/);

// File / Window menu map.
assert.match(appSrc, /data-testid="file-import-audio"/);
assert.match(appSrc, /Import Audio…/);
assert.match(appSrc, /data-testid="window-sections-track"/);
assert.match(appSrc, /Sections Track/);
assert.match(appSrc, /data-testid="window-osc-log"/);
assert.match(appSrc, /OSC Log…/);
assert.match(appSrc, /data-testid="window-cue-library"/);

// Progressive disclosure preserved.
assert.match(appSrc, /toggleShellDrawer/);
assert.match(appSrc, /shell-drawer-grid/);
assert.match(appSrc, /shell-drawer-osc/);
assert.match(appSrc, /shell-drawer-companion/);
assert.match(cssSrc, /\.shell-toggles/);
assert.match(cssSrc, /\.footer-safety/);

// Grid: BPM on default row; Timing ▾ nests sig/downbeat/FPS/TC offset.
assert.match(appSrc, /grid-bar-row grid-bar-controls/);
assert.match(appSrc, /data-testid="grid-bpm"/);
assert.match(appSrc, /data-testid="grid-timing-menu-toggle"/);
assert.match(appSrc, /id="grid-timing-menu"/);
assert.match(appSrc, /data-testid="grid-timing-menu"/);
assert.match(appSrc, /gridTimingOpen/);
assert.match(cssSrc, /\.grid-timing-toggle/);
assert.match(appSrc, /data-testid="grid-drawer"/);
assert.doesNotMatch(appSrc, /grid-bar-tempo/);
assert.doesNotMatch(appSrc, /tempo-map-list/);

// OSC Wing + Companion as separate chips/drawers (not nested groups).
assert.match(appSrc, /data-testid="osc-drawer"/);
assert.match(appSrc, /data-testid="companion-drawer"/);
assert.match(appSrc, /osc-group-desk/);
assert.match(appSrc, /osc-group-companion/);
assert.match(appSrc, /osc-group-controls/);
assert.match(cssSrc, /\.osc-group-controls\s*\{[^}]*align-items:\s*center/s);
assert.match(cssSrc, /--osc-control-h/);
assert.match(appSrc, /data-testid="osc-log-toggle"/);
assert.match(appSrc, /oscLogOpen/);
assert.doesNotMatch(appSrc, /osc-web-note/);
// Companion controls must not live inside the OSC Wing drawer markup.
const oscDrawerStart = appSrc.indexOf('data-testid="osc-drawer"');
const companionDrawerStart = appSrc.indexOf('data-testid="companion-drawer"');
assert.ok(oscDrawerStart >= 0 && companionDrawerStart > oscDrawerStart);
const oscDrawerSlice = appSrc.slice(oscDrawerStart, companionDrawerStart);
assert.doesNotMatch(oscDrawerSlice, /osc-group-companion/);
assert.doesNotMatch(oscDrawerSlice, /Record from GO/);
assert.match(appSrc.slice(companionDrawerStart), /Record from GO/);
assert.match(appSrc.slice(companionDrawerStart), /Desk GO/);

// Departments calm + right-rail tabs.
assert.match(appSrc, /data-testid="dept-admin-toggle"/);
assert.match(appSrc, /\+ Department/);
assert.match(appSrc, /data-testid="dept-edit"/);
assert.match(appSrc, /data-testid="dept-name-input"/);
assert.match(appSrc, /data-testid="dept-color-input"/);
assert.doesNotMatch(appSrc, /Rename active department/);
assert.doesNotMatch(appSrc, /Recolor active department/);
assert.match(cssSrc, /\.dept-item button\.icon\.dept-edit/);
assert.match(helpSrc, /pencil on each row/);
assert.match(appSrc, /data-testid="right-rail"/);
assert.match(appSrc, /data-testid="rail-tab-inspector"/);
assert.match(appSrc, /data-testid="rail-tab-cues"/);
assert.match(appSrc, /data-testid="rail-tab-library"/);
assert.match(appSrc, /inspector-delete/);
assert.doesNotMatch(appSrc, /cue-library-float/);
assert.match(helpSrc, /Timing ▾/);
assert.match(helpSrc, /Window → Sections Track/);

console.log(
  JSON.stringify({
    ok: true,
    chipsLean: true,
    timingNested: true,
    bpmOnDefaultRow: true,
    oscWingAndCompanionSplit: true,
    railTabs: true,
    safetyOnce: true,
  }),
);
