/**
 * Static smoke for personal OSC library UI hooks.
 *   node packages/web/scripts/test-osc-library-ui.mjs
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
assert.match(app, /OscLibraryInspector/);
assert.match(app, /OscLibraryManager/);
assert.match(app, /planLibraryOscFiresForCrossing/);
assert.match(app, /encodeOscLibraryDevicePackAction/);
assert.match(app, /persistOscLibrary/);
assert.match(app, /dispatchOscMessagesToTarget/);
assert.match(app, /dept-osc-arm/);
assert.match(app, /listLibraryOscSkipsForCrossing/);
assert.match(app, /probeLibraryOscTarget/);

const inspector = read("packages/web/src/OscLibraryInspector.tsx");
assert.match(inspector, /osc-library-inspector/);
assert.match(inspector, /osc-library-break-link/);
assert.match(inspector, /osc-library-armed/);
assert.match(inspector, /Break link/);
assert.match(inspector, /osc-library-pack-params/);
assert.match(inspector, /encodeOscLibraryDevicePackAction/);
assert.match(inspector, /liveWingLibraryActionName/);

const manager = read("packages/web/src/OscLibraryManager.tsx");
assert.match(manager, /osc-library-manager/);
assert.match(manager, /osc-library-new-action/);
assert.match(manager, /OSC_LIBRARY_FILE_EXTENSION/);
assert.match(manager, /osc-library-import-wing-pack/);
assert.match(manager, /Import Wing pack/);
assert.match(manager, /osc-library-import/);
assert.match(manager, /\.csv/);
assert.match(manager, /osc-library-import/);
assert.match(manager, /id, name, address, args/);
assert.match(manager, /Add target/);
assert.match(manager, /osc-target-health/);
assert.match(manager, /Probe/);

const prefs = read("packages/web/src/oscLibraryPrefs.ts");
assert.match(prefs, /cuedesigner\.oscLibrary\.v1/);
assert.match(prefs, /getOscLibrary/);
assert.match(prefs, /setOscLibrary/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.osc-lib-inspector/);
assert.match(css, /\.osc-lib-manager/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /\.socdlib/);
assert.match(help, /Break link/);
assert.match(help, /Import Wing pack/);
assert.match(help, /osc-library-import/);
assert.match(help, /id, name, address, args/);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /cue:osc-library-get/);
assert.match(preload, /cue:osc-library-set/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /osc-library\.json/);
assert.match(main, /oscLibraryUserDataPath/);

console.log("test-osc-library-ui: ok");
