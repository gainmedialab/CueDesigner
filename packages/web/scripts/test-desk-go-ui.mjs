/**
 * Static smoke for C7 Hog and Avolites Go: Window menu placement, desktop-only
 * copy, and the narrow Titan bridge.
 *   node packages/web/scripts/test-desk-go-ui.mjs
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
  between(app, 'id="topbar-window-menu"', "<span>Art-Net / sACN…</span>"),
  /window-\$\{kind\}-go/,
);
assert.doesNotMatch(
  between(app, 'id="topbar-file-menu"', "<span>Export…</span>"),
  /openDeskGoFromMenu/,
);

// Playhead Go starts before the awaited chain, so neither can delay the other.
const crossing = between(
  app,
  "for (const kind of DESK_GO_KINDS) {\n        const crossing",
  "const libSkips = listLibraryOscSkipsForCrossing(",
);
assert.match(crossing, /void sendDeskGoPlans\(/);
assert.doesNotMatch(crossing, /await/);

// A failure stays on screen with the panel closed.
assert.match(
  between(app, '<footer className="footer">', "</footer>"),
  /footer-\$\{kind\}-go-failed/,
);

const panel = read("packages/web/src/DeskGoPanel.tsx");
assert.match(panel, /DESK_GO_UNCERTIFIED/);
assert.match(panel, /desk-go-failure/);

const main = read("packages/electron/src/main.ts");
const fileMenu = between(
  main,
  'label: isMac ? "File"',
  'label: isMac ? "Edit"',
);
for (const [label, action] of [
  ["Hog Go…", "hog-go"],
  ["Avolites Go…", "avolites-go"],
]) {
  assert.ok(main.includes(`label: "${label}"`));
  assert.ok(!fileMenu.includes(label));
  assert.ok(app.includes(`case "${action}"`));
  assert.ok(read("packages/electron/src/preload.ts").includes(`  "${action}",\n`));
  assert.ok(read("packages/web/src/cueDesktop.d.ts").includes(`"${action}"`));
}

// The renderer names a cue; it never supplies a Titan path or command.
assert.doesNotMatch(
  between(main, '"cue:titan-go"', "// Sequoia Local Network — re-arm probe"),
  /path|url|script/i,
);

for (const doc of ["README.md", "packages/web/src/helpContent.ts"]) {
  assert.match(read(doc), /Window → Hog Go…/);
  assert.match(read(doc), /live Go needs the desktop app/);
}

console.log("test-desk-go-ui: ok");
