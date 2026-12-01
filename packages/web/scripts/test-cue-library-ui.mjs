/**
 * Static smoke for cue library UI / help / CSS hooks.
 *   node packages/web/scripts/test-cue-library-ui.mjs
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
assert.match(app, /CueLibraryPanel/);
assert.match(app, /Save to library/);
assert.match(app, /cue-library-save/);
assert.match(app, /window-cue-library/);
assert.match(app, /Cue Library/);
assert.match(app, /captureCueToLibrary/);
assert.match(app, /draftCueFromLibraryEntry/);
assert.match(app, /applyLibraryEntryToCue/);
assert.match(app, /loadCueLibrary/);
assert.match(app, /saveCueLibrary/);

const panel = read("packages/web/src/CueLibraryPanel.tsx");
assert.match(panel, /cue-library-panel/);
assert.match(panel, /Insert at playhead/);
assert.match(panel, /Apply actions/);
assert.match(panel, /cue-library-search/);

const prefs = read("packages/web/src/cueLibraryPrefs.ts");
assert.match(prefs, /cuedesigner\.cueLibrary\.v1/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.cue-library-panel/);
assert.match(css, /\.cue-library-inspector/);
assert.match(app, /rail-tab-library/);
assert.match(app, /embedded/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Cue library/);
assert.match(help, /Save to library/);

const alpha = read("docs/alpha-testing.md");
assert.match(alpha, /Save to library/);
assert.match(alpha, /Cue Library/);

// Wing pack source untouched by this feature (catalog lives in core desk pack).
const wing = read("packages/core/src/deskPacks/wing.ts");
assert.match(wing, /WING_PACK/);

console.log("test-cue-library-ui: ok");
