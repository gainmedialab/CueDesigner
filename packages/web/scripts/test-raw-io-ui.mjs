/**
 * Static smoke for D4 raw UDP / TCP: Window menu placement, dispatch outside
 * the awaited chain, visible failures, desktop-only copy.
 *   node packages/web/scripts/test-raw-io-ui.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const between = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `${from} … ${to}`);
  return text.slice(start, end);
};

const app = read("packages/web/src/App.tsx");
assert.match(
  between(app, 'id="topbar-window-menu"', "</ul>"),
  /data-testid="window-raw-io"/,
);
assert.doesNotMatch(
  between(app, 'id="topbar-file-menu"', "</ul>"),
  /openRawIoFromMenu/,
);
assert.match(app, /case "raw-io"/);

// Raw sends start before the awaited chain, so neither can delay the other.
const dispatch = between(
  app,
  "for (const plan of planLibraryRawFiresForCrossing(",
  "const libSkips = listLibraryOscSkipsForCrossing(",
);
assert.match(dispatch, /void sendRawPlan\(plan\)/);
assert.doesNotMatch(dispatch, /await/);

// A failure stays on screen with the panel closed.
assert.match(
  between(app, '<footer className="footer">', "</footer>"),
  /footer-raw-failed/,
);

const panel = read("packages/web/src/RawIoPanel.tsx");
assert.match(panel, /RAW_SEND_WEB/);
assert.match(panel, /RAW_SEND_UNCERTIFIED/);
assert.match(panel, /dryRun: true/);

const main = read("packages/electron/src/main.ts");
assert.ok(main.includes('label: "Raw UDP / TCP…"'));
assert.ok(
  !between(main, 'label: isMac ? "File"', 'label: isMac ? "Edit"').includes(
    "Raw UDP / TCP…",
  ),
);
assert.ok(read("packages/electron/src/preload.ts").includes('  "raw-io",\n'));
assert.ok(read("packages/web/src/cueDesktop.d.ts").includes('"raw-io"'));

for (const doc of ["README.md", "packages/web/src/helpContent.ts"]) {
  assert.match(read(doc), /Window → Raw UDP \/ TCP…/);
  assert.match(read(doc), /raw UDP \/ TCP send needs the desktop app/i);
}

console.log("test-raw-io-ui: ok");
