/**
 * Static smoke for C1–C4 grandMA3 Sync UI, Window menu, desktop-only send copy.
 *   node packages/web/scripts/test-ma3-sync-ui.mjs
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

const app = read("packages/web/src/App.tsx");
assert.match(app, /Ma3SyncPanel/);
assert.match(app, /openMa3SyncFromMenu/);
assert.match(app, /window-ma3-sync/);
assert.match(app, /case "ma3-sync"/);
assert.match(app, /planMa3TimecodeOsc/);
assert.match(app, /canRewriteMa3Directory/);
assert.match(app, /MA3_SYNC_WEB/);
assert.match(app, /parseMa3WatchOsc/);

const panel = read("packages/web/src/Ma3SyncPanel.tsx");
assert.match(panel, /Live MA3 sync needs the desktop app|MA3_SYNC_WEB/);
assert.match(panel, /ma3-sync-web-note/);
assert.match(panel, /Push Timecode events/);
assert.match(panel, /Show-lock/);
assert.match(panel, /does not\s+reorder Sequence cues/);
assert.match(panel, /Download watcher plugin/);
assert.match(panel, /grandMA3 macro/);
assert.match(panel, /Not a grandMA3 cue number/);
assert.match(panel, /ma3-sync-skipped/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /grandMA3 Sync/);
assert.match(help, /Live MA3 sync needs the desktop app/);
assert.match(help, /Show-lock/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /label: "grandMA3 Sync…"/);
assert.match(main, /"ma3-sync"/);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /"ma3-sync"/);

const dts = read("packages/web/src/cueDesktop.d.ts");
assert.match(dts, /"ma3-sync"/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.ma3-sync-panel/);

const readme = read("README.md");
assert.match(readme, /Live MA3 sync needs the desktop app/);
assert.match(readme, /grandMA3 Sync/);
assert.match(readme, /not a certified live desk link/i);

const lua = read(
  "packages/core/fixtures/grandma3/ShowCueDesigner_Watcher.lua",
);
assert.match(lua, /\/cuedesigner\/ma3\/watch\/current/);

console.log("test-ma3-sync-ui: ok");
