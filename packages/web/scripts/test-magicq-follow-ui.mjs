/**
 * Static smoke for C6 MagicQ Follow: Window menu placement and desktop-only copy.
 *   node packages/web/scripts/test-magicq-follow-ui.mjs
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
  /window-magicq-follow/,
);
assert.doesNotMatch(
  between(app, 'id="topbar-file-menu"', "<span>Export…</span>"),
  /MagicQ/,
);
assert.match(app, /case "magicq-follow"/);

// The inbound branch only updates display state.
const inbound = between(
  app,
  "const magicq = parseMagicqFollowOsc(address, args);",
  "const eosFollow = parseEosFollowOsc(address, args);",
);
assert.doesNotMatch(inbound, /setProject|seekRef|togglePlay|placeAtPlayhead/);

const panel = read("packages/web/src/MagicqFollowPanel.tsx");
assert.match(panel, /MAGICQ_FOLLOW_WEB/);
assert.match(panel, /MAGICQ_FOLLOW_UNCERTIFIED/);
assert.match(panel, /never move the playhead/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /label: "MagicQ Follow…"/);
assert.doesNotMatch(
  between(main, 'label: isMac ? "File"', 'label: isMac ? "Edit"'),
  /MagicQ/,
);
assert.match(read("packages/electron/src/preload.ts"), /^ {2}"magicq-follow",$/m);
assert.match(read("packages/web/src/cueDesktop.d.ts"), /"magicq-follow"/);

for (const doc of ["README.md", "packages/web/src/helpContent.ts"]) {
  assert.match(read(doc), /Live MagicQ I\/O needs the desktop app/);
  assert.match(read(doc), /not a certified live desk link/i);
}

console.log("test-magicq-follow-ui: ok");
