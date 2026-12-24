/**
 * Static smoke for Audio I/O panel, Window menu, web desktop-only copy.
 *   node packages/web/scripts/test-audio-io-ui.mjs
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
assert.match(app, /AudioIoPanel/);
assert.match(app, /openAudioIoFromMenu/);
assert.match(app, /audio-io/);
assert.match(app, /applyInputLatencySec/);
assert.match(app, /applyOutputLatencySec/);
assert.match(app, /applyGenerateLatencySec/);
assert.match(app, /setSinkId/);

const panel = read("packages/web/src/AudioIoPanel.tsx");
assert.match(panel, /LTC in/);
assert.match(panel, /LTC out/);
assert.match(panel, /Play out/);
assert.match(panel, /Play in/);
assert.match(panel, /needs the desktop app/);
assert.match(panel, /sample-accurate/);
assert.match(panel, /missingAudioIoMessage/);
assert.match(panel, /audio-io-missing/);
assert.match(panel, /This project/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Audio I\/O/);
assert.match(help, /need the desktop app/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /label: "Audio I\/O…"/);
assert.match(main, /"audio-io"/);
assert.match(main, /cue:audio-io-prefs-get/);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /"audio-io"/);
assert.match(preload, /getAudioIoPrefs/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.audio-io-panel/);
assert.match(css, /\.audio-io-missing/);

console.log("test-audio-io-ui: ok");
