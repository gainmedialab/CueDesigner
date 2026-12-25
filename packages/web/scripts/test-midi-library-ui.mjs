/**
 * Static smoke for D1 MIDI library UI, Window MIDI I/O, desktop-only send copy.
 *   node packages/web/scripts/test-midi-library-ui.mjs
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
assert.match(app, /MidiIoPanel/);
assert.match(app, /openMidiIoFromMenu/);
assert.match(app, /planLibraryMidiFiresForCrossing/);
assert.match(app, /dispatchLibraryMidi/);
assert.match(app, /MIDI_LIBRARY_SEND_WEB/);
assert.match(app, /window-midi-io/);
assert.match(app, /case "midi-io"/);
assert.match(app, /sendLibraryMidiBytes/);
assert.match(app, /isDesktopShell/);

const panel = read("packages/web/src/MidiIoPanel.tsx");
assert.match(panel, /MIDI send needs the desktop app|send needs the desktop app/);
assert.match(panel, /midi-io-web-note/);
assert.match(panel, /Add MIDI target/);
assert.match(panel, /Timecode/);
assert.match(panel, /Refresh ports/);

const manager = read("packages/web/src/OscLibraryManager.tsx");
assert.match(manager, /osc-library-new-midi-action/);
assert.match(manager, /osc-library-midi-fields/);
assert.match(manager, /mscGo/);
assert.match(manager, /mscLoad/);
assert.match(manager, /controlChange/);
assert.match(manager, /programChange/);
assert.match(manager, /noteOn/);

const inspector = read("packages/web/src/OscLibraryInspector.tsx");
assert.match(inspector, /osc-library-midi-target/);
assert.match(inspector, /resolveCueMidiAction/);
assert.match(inspector, /cueOscBindingKind/);

const send = read("packages/web/src/midiSend.ts");
assert.match(send, /sysex: true/);
assert.match(send, /requestMIDIAccess/);
assert.match(send, /output\.send/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /MIDI I\/O/);
assert.match(help, /MIDI send needs the desktop app/);
assert.match(help, /MSC Go/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /label: "MIDI I\/O…"/);
assert.match(main, /"midi-io"/);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /"midi-io"/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.midi-io-panel/);
assert.match(css, /\.osc-lib-midi-fields/);

const readme = read("README.md");
assert.match(readme, /MIDI send needs the desktop app/);
assert.match(readme, /MSC Go/);

console.log("test-midi-library-ui: ok");
