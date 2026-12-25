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
assert.match(app, /audioIoDeviceSwitchLock/);
assert.match(app, /probeResolvedAudioIoSampleRates/);
assert.match(app, /refuseAudioIoDeviceSwitch/);

const coreForLabels = read("packages/core/src/audioIo.ts");
const panel = read("packages/web/src/AudioIoPanel.tsx");
assert.match(panel, /AUDIO_IO_SLOT_LABELS/);
assert.match(panel, /AUDIO_IO_SLOTS/);
assert.match(panel, /playIn/);
assert.match(coreForLabels, /ltcIn: "LTC in"/);
assert.match(coreForLabels, /ltcOut: "LTC out"/);
assert.match(coreForLabels, /playOut: "Play out"/);
assert.match(coreForLabels, /playIn: "Play in"/);
assert.match(panel, /AUDIO_IO_WEB_LIMITS_COPY/);
assert.match(panel, /AUDIO_IO_SYNC_CRITICAL_COPY/);
assert.match(panel, /sample-accurate/);
assert.match(panel, /missingAudioIoMessage/);
assert.match(panel, /audio-io-missing/);
assert.match(panel, /This project/);
assert.match(panel, /audio-io-switch-lock/);
assert.match(panel, /audio-io-sample-rate-warn/);
assert.match(panel, /devicesLocked/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Audio I\/O/);
assert.match(help, /need the desktop app/);
assert.match(help, /Aggregate Device/);
assert.match(help, /setSinkId/);
assert.match(help, /Sample-rate lock/);

const readme = read("README.md");
assert.match(readme, /macOS Aggregate Device/);
assert.match(readme, /setSinkId/);
assert.match(readme, /not desktop parity/);

const core = read("packages/core/src/audioIo.ts");
assert.match(core, /AUDIO_IO_WEB_LIMITS_COPY/);
assert.match(core, /setSinkId/);
assert.match(core, /not desktop parity/);
assert.match(core, /audioIoDeviceSwitchLock/);
assert.match(core, /audioIoSampleRateWarnings/);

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
assert.match(css, /\.audio-io-lock/);
assert.match(css, /\.audio-io-rate-warn/);

console.log("test-audio-io-ui: ok");
