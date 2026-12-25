/**
 * Static smoke for D2 Art-Net / sACN UI, Window menu, desktop-only copy.
 *   node packages/web/scripts/test-network-timecode-ui.mjs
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
assert.match(app, /NetworkIoPanel/);
assert.match(app, /openNetworkIoFromMenu/);
assert.match(app, /window-network-io/);
assert.match(app, /case "network-io"/);
assert.match(app, /NETWORK_TIMECODE_WEB/);
assert.match(app, /isChaseClockSource/);
assert.match(app, /Art-Net/);
assert.match(app, /sACN/);
assert.match(app, /"ltc"/);
assert.match(app, /"mtc"/);

const panel = read("packages/web/src/NetworkIoPanel.tsx");
assert.match(panel, /Network timecode needs the desktop app|NETWORK_TIMECODE_WEB/);
assert.match(panel, /network-io-web-note/);
assert.match(panel, /sACN DMX/);
assert.match(panel, /start code 0x00/);
assert.match(panel, /USB DMX/);
assert.match(panel, /Not a lighting programmer/);
assert.match(panel, /Dry-run/);
assert.match(panel, /Pulse/);
assert.match(panel, /DMX send needs the desktop app|DMX_SEND_WEB/);
assert.match(panel, /network-io-dmx-web-note/);
assert.doesNotMatch(panel, /sACN DMX is not in this slice/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Art-Net \/ sACN/);
assert.match(help, /Network timecode needs the desktop app/);
assert.match(help, /sACN DMX/);
assert.match(help, /DMX send needs the desktop app/);
assert.match(help, /USB/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /label: "Art-Net \/ sACN…"/);
assert.match(main, /"network-io"/);
assert.match(main, /cue:artnet-set-listen/);
assert.match(main, /cue:sacn-set-listen/);
assert.match(main, /cue:network-send/);
assert.match(main, /cue:usb-dmx-list/);
assert.match(main, /cue:usb-dmx-send/);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /"network-io"/);
assert.match(preload, /setArtNetListen/);
assert.match(preload, /sendNetworkPacket/);
assert.match(preload, /listUsbDmxPorts/);
assert.match(preload, /sendUsbDmx/);

const dts = read("packages/web/src/cueDesktop.d.ts");
assert.match(dts, /"network-io"/);
assert.match(dts, /setArtNetListen/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.network-io-panel/);

const readme = read("README.md");
assert.match(readme, /Network timecode needs the desktop app/);
assert.match(readme, /sACN DMX/);
assert.match(readme, /DMX send needs the desktop app/);
assert.match(readme, /ArtTimeCode/);
assert.doesNotMatch(readme, /sACN DMX is not in this slice/);

const manager = read("packages/web/src/OscLibraryManager.tsx");
assert.match(manager, /osc-library-new-dmx-action/);
assert.match(manager, /osc-library-dmx-fields/);

const inspector = read("packages/web/src/OscLibraryInspector.tsx");
assert.match(inspector, /resolveCueDmxAction/);
assert.match(inspector, /osc-library-dmx-output/);

assert.match(app, /planLibraryDmxFiresForCrossing/);
assert.match(app, /encodeSacnDmx/);
assert.match(app, /sendUsbDmx/);

const sync = read("packages/web/src/timecodeSync.ts");
assert.match(sync, /decodeArtNetTimecode/);
assert.match(sync, /decodeSacnTimecode/);

const gen = read("packages/web/src/timecodeGenerate.ts");
assert.match(gen, /encodeArtNetTimecode/);
assert.match(gen, /encodeSacnTimecode/);
assert.match(gen, /artnet/);
assert.match(gen, /sacn/);

console.log("test-network-timecode-ui: ok");
