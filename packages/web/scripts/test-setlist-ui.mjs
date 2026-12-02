/**
 * Phase B static wiring checks: Setlist panel, Window menu, export scope.
 *   node packages/web/scripts/test-setlist-ui.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const app = read("web/src/App.tsx");
const panel = read("web/src/SetlistPanel.tsx");
const css = read("web/src/styles.css");
const exportDialog = read("web/src/ExportDialog.tsx");
const main = read("electron/src/main.ts");
const preload = read("electron/src/preload.ts");

assert.match(app, /data-testid="window-setlist"/);
assert.match(app, /case "setlist":/);
assert.match(app, /<SetlistPanel/);
assert.match(app, /switchSong = async \(songId: string, itemId\?: string\)/);
assert.match(app, /switchSong\(slot\.song\.id, slot\.item\.itemId\)/);
assert.match(app, /allowShowEdit\("editSongs", "reorder setlist"\)/);
assert.match(app, /allowShowEdit\("editSongs", "delete setlist"\)/);

assert.doesNotMatch(
  app.slice(app.indexOf("const onDeleteSong"), app.indexOf("const commitSetlistEdit")),
  /window\.confirm/,
);
assert.match(panel, /Delete from project/);

assert.match(main, /label: "Save As…"/);
assert.match(main, /sendFileAction\("save-as"/);
assert.match(preload, /"save-as"/);
assert.match(app, /case "save-as":/);
assert.match(app, /<span>Save As…<\/span>/);
assert.match(app, /recentFile/);

assert.match(main, /label: "Setlist…"/);
assert.match(main, /"setlist"/);
assert.match(preload, /"setlist"/);

for (const id of [
  "setlist-panel",
  "setlist-tab-songs",
  "setlist-manager-toggle",
  "setlist-save-as",
  "setlist-pool-delete",
  "setlist-pool-delete-confirm",
  "setlist-pool-delete-yes",
  "setlist-delete-hint",
  "setlist-goto-all-songs",
]) {
  assert.match(panel, new RegExp(`data-testid="${id}"`), id);
}
assert.match(panel, /draggable=\{!locked\}/);
assert.match(panel, /Save Current Order As…/);
assert.match(panel, /\+ New Setlist…/);
assert.match(panel, /Not in active set/);
assert.match(css, /\.setlist-panel/);
assert.match(css, /\.setlist-row\.drop-before/);
assert.match(css, /\.panel\.left-rail/);
assert.doesNotMatch(css, /with-setlist/);
assert.doesNotMatch(app, /setlistPanelOpen/);
assert.doesNotMatch(panel, /setlist-close/);
for (const id of ["left-rail", "left-tab-departments", "left-tab-setlist", "left-panel-departments"]) {
  assert.match(app, new RegExp(`data-testid="${id}"`), id);
}
assert.match(app, /setLeftRailTab\("setlist"\)/);
const openSetlist = app.slice(app.indexOf("const openSetlistFromMenu"));
assert.match(openSetlist.slice(0, 200), /setLeftRailTab\("setlist"\)/);
assert.doesNotMatch(openSetlist.slice(0, 200), /prev\) => !prev/);

assert.match(exportDialog, /export-scope-/);
assert.match(exportDialog, /buildScopedExportPack/);
assert.match(exportDialog, /EXPORT_SCOPES/);

console.log("test-setlist-ui: ok");
