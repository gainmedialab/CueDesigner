/**
 * Source checks for Phase 2 UI declutter (calm default chrome).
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

// Footer uses compact tag; full locked copy remains for dept banner / export / title.
assert.match(typesSrc, /export const PYRO_SAFETY_FOOTER/);
assert.match(appSrc, /PYRO_SAFETY_FOOTER/);
assert.match(appSrc, /title=\{PYRO_SAFETY_COPY\}/);
assert.match(appSrc, /className="safety footer-safety"/);
assert.match(appSrc, /className="safety dept-pyro-safety"/);

// Idle chip meta gated — no permanent Disarmed / Off / Hidden / BPM wall.
assert.match(appSrc, /generateChipMeta/);
assert.match(appSrc, /loopChipMeta/);
assert.match(appSrc, /oscChipMeta/);
assert.match(appSrc, /syncChipMeta/);
assert.match(appSrc, /gridChipMeta/);
assert.doesNotMatch(
  appSrc,
  /shell-toggle-meta">\{\s*generateChipLabel\s*\}/,
);
assert.match(
  appSrc,
  /gridChipMeta \? \(\s*<span className="shell-toggle-meta">\{gridChipMeta\}<\/span>/,
);
assert.doesNotMatch(appSrc, /tempo-toggle/);
assert.match(appSrc, /data-testid="tempo-track-toggle"/);
assert.match(appSrc, /Tempo track/);
assert.doesNotMatch(appSrc, /Show Tempo Track/);
assert.doesNotMatch(appSrc, /tempoMapMenuOpen/);
assert.doesNotMatch(appSrc, /Tempo map/);

// Redundant always-on chrome removed / demoted.
assert.doesNotMatch(appSrc, /clock-mode-label/);
assert.doesNotMatch(appSrc, /countdown-abs/);
assert.doesNotMatch(
  appSrc,
  /Check departments under Place on/,
);
assert.match(appSrc, /Place on/);

// Progressive disclosure preserved.
assert.match(appSrc, /shell-toggles/);
assert.match(appSrc, /toggleShellDrawer/);
assert.match(appSrc, /shell-drawer-grid/);
assert.match(appSrc, /shell-drawer-osc/);
assert.match(cssSrc, /\.shell-toggles/);
assert.match(cssSrc, /\.footer-safety/);

// Grid drawer: lean Snap/Click rows + Timing ▾ + Tempo track chip.
assert.match(appSrc, /grid-bar-row grid-bar-settings/);
assert.match(appSrc, /grid-bar-row grid-bar-playback/);
assert.match(appSrc, /tempo-track-toggle/);
assert.match(appSrc, /toggleTempoTrackVisible/);
assert.match(appSrc, /gridTimingMenuOpen/);
assert.match(appSrc, /data-testid="grid-timing-menu-toggle"/);
assert.match(appSrc, /data-testid="tempo-track-toggle"/);
assert.match(cssSrc, /\.grid-bar-row/);
assert.match(cssSrc, /flex-direction:\s*column/);
assert.match(cssSrc, /\.tempo-track-toggle/);
assert.match(cssSrc, /\.grid-timing-menu-toggle/);
assert.doesNotMatch(cssSrc, /\.tempo-map-menu-toggle/);
assert.doesNotMatch(cssSrc, /\.grid-tempo-map-menu/);
// Permanent Tempo map list removed from Grid chrome.
assert.doesNotMatch(appSrc, /grid-bar-tempo/);
assert.doesNotMatch(appSrc, /tempo-map-list/);
assert.match(appSrc, /id="grid-timing-menu"/);
assert.match(appSrc, /grid-bar-row grid-bar-timing/);
// Sync/Gen moved to Timecode panel (not exclusive chrome drawers).
assert.match(appSrc, /id="timecode-panel"/);
assert.doesNotMatch(appSrc, /id="shell-drawer-sync"/);

console.log(
  JSON.stringify({
    ok: true,
    footerShort: true,
    idleChipMetaGated: true,
    tempoInGrid: true,
    redundantChromeTrimmed: true,
  }),
);
