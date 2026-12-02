/**
 * Phase C static wiring checks: Song Timecode Map, TC auto-select, hold/resume.
 *   node packages/web/scripts/test-song-timecode-ui.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const app = read("web/src/App.tsx");
const sync = read("web/src/timecodeSync.ts");
const panel = read("web/src/SetlistPanel.tsx");
const css = read("web/src/styles.css");
const main = read("electron/src/main.ts");
const help = read("web/src/helpContent.ts");

for (const id of [
  "tc-map",
  "tc-map-start",
  "tc-map-end",
  "tc-map-preroll",
  "tc-map-trigger",
  "tc-map-status",
  "tc-map-clear-override",
  "tc-auto-select-toggle",
  "tc-match-scope",
  "tc-auto-space",
  "tc-auto-strip",
  "tc-hold-song",
  "tc-resume-auto",
]) {
  assert.match(app, new RegExp(`data-testid="${id}"`), id);
}
assert.match(app, /new SongTcSelector\(\)/);
assert.match(app, /sync\.onFrame\(/);
assert.match(app, /if \(tcEntryRef\.current\) return;/, "entry guard in console crossing");
assert.match(app, /consoleFirePrevTRef\.current = Math\.max\(\s*0,\s*showSec - projectClockRef\.current\.showTcOffsetSec/);
assert.match(app, /Hold Current Song/);
assert.match(app, /Resume TC Auto/);
assert.match(sync, /onFrame\(fn: TimecodeFrameListener/);
assert.match(sync, /showSec: number;/);
assert.match(panel, /setlist-tc-live/);
assert.match(panel, /isPlayed/);
assert.match(css, /\.setlist-row\.played/);
assert.match(css, /\.tc-auto-strip/);
assert.match(main, /accelerator: "CmdOrControl\+Shift\+L"/);
assert.match(help, /Song Timecode Map/);

console.log("test-song-timecode-ui: ok");
