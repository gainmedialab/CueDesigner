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
assert.match(appSrc, /timecodeChipMeta/);
assert.match(appSrc, /generateChipMeta/);
assert.match(appSrc, /loopChipMeta/);
assert.match(appSrc, /oscChipMeta/);
assert.match(appSrc, /syncChipMeta/);
assert.match(appSrc, /gridChipMeta/);
assert.match(appSrc, /sectionsChipMeta/);
assert.doesNotMatch(
  appSrc,
  /shell-toggle-meta">\{\s*generateChipLabel\s*\}/,
);
assert.match(
  appSrc,
  /gridChipMeta \? \(\s*<span className="shell-toggle-meta">\{gridChipMeta\}<\/span>/,
);
assert.doesNotMatch(appSrc, /tempo-toggle/);
assert.doesNotMatch(appSrc, /data-testid="tempo-track-toggle"/);
assert.match(appSrc, /openTempoTrackFromMenu/);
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

// Grid drawer: two flat rows — controls + timing (Tempo Track via Window).
assert.match(appSrc, /grid-bar-row grid-bar-controls/);
assert.match(appSrc, /grid-bar-row grid-bar-timing/);
assert.match(appSrc, /openTempoTrackFromMenu/);
assert.match(appSrc, /data-testid="grid-drawer"/);
assert.doesNotMatch(appSrc, /gridTimingMenuOpen/);
assert.doesNotMatch(appSrc, /grid-timing-menu-toggle/);
assert.doesNotMatch(appSrc, /id="grid-timing-menu"/);
assert.match(cssSrc, /\.grid-bar-row/);
assert.match(cssSrc, /flex-direction:\s*column/);
assert.doesNotMatch(cssSrc, /\.tempo-track-toggle/);
assert.doesNotMatch(cssSrc, /\.grid-timing-menu-toggle/);
assert.doesNotMatch(cssSrc, /\.tempo-map-menu-toggle/);
assert.doesNotMatch(cssSrc, /\.grid-tempo-map-menu/);
// Permanent Tempo map list removed from Grid chrome.
assert.doesNotMatch(appSrc, /grid-bar-tempo/);
assert.doesNotMatch(appSrc, /tempo-map-list/);
// Sync/Gen collapsed into Timecode chip + panel (not exclusive chrome drawers).
assert.match(appSrc, /id="timecode-panel"/);
assert.match(appSrc, /data-testid="timecode-chip"/);
assert.doesNotMatch(appSrc, /id="shell-drawer-sync"/);
// Sections chip on transport shell-toggles row.
assert.match(appSrc, /data-testid="sections-track-toggle"/);
assert.match(appSrc, /active-sections/);

console.log(
  JSON.stringify({
    ok: true,
    footerShort: true,
    idleChipMetaGated: true,
    tempoViaWindow: true,
    sectionsOnChrome: true,
    redundantChromeTrimmed: true,
  }),
);
