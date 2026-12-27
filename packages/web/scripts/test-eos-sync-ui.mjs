/**
 * Static smoke for C5 Eos I/O UI, Window menu, desktop-only send copy.
 *   node packages/web/scripts/test-eos-sync-ui.mjs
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
assert.match(app, /EosIoPanel/);
assert.match(app, /openEosIoFromMenu/);
assert.match(app, /window-eos-io/);
assert.match(app, /case "eos-io"/);
assert.match(app, /planEosCuePush/);
assert.match(app, /planEosFiresForCrossing/);
assert.match(app, /canRewriteEosDirectory/);
assert.match(app, /EOS_SYNC_WEB/);
assert.match(app, /parseEosFollowOsc/);

const panel = read("packages/web/src/EosIoPanel.tsx");
assert.match(panel, /Live Eos send needs the desktop app|EOS_SYNC_WEB/);
assert.match(panel, /eos-io-web-note/);
assert.match(panel, /Push labels and notes/);
assert.match(panel, /Show-lock/);
assert.match(panel, /Fire on playhead/);
assert.match(panel, /USITT ASCII/);
assert.match(panel, /does not send OSC|EOS_SYNC_WEB/);

assert.match(panel, /eos-io-department"/);
assert.match(panel, /EOS_DEPARTMENT_MISSING/);
assert.match(panel, /eos-io-shared-numbers/);

// Fire and push lines come from the send report, never straight from dispatch.
const ma3Panel = read("packages/web/src/Ma3SyncPanel.tsx");
for (const source of [panel, ma3Panel]) {
  assert.match(source, /data-outcome/);
  assert.match(source, /io-status-warn/);
}
assert.equal(app.match(/= describeOscSend\(/g)?.length, 3);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Eos I\/O/);
assert.match(help, /Live Eos send needs the desktop app/);
assert.match(help, /Show-lock/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /label: "Eos I\/O…"/);
assert.match(main, /"eos-io"/);
assert.doesNotMatch(
  main.slice(main.indexOf('label: isMac ? "File"'), main.indexOf('label: isMac ? "Edit"')),
  /Eos I\/O/,
);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /"eos-io"/);

const dts = read("packages/web/src/cueDesktop.d.ts");
assert.match(dts, /"eos-io"/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.eos-io-panel/);

const readme = read("README.md");
assert.match(readme, /Live Eos send needs the desktop app/);
assert.match(readme, /Eos I\/O/);
assert.match(readme, /not a certified live desk link/i);

const fileStart = app.indexOf('id="topbar-file-menu"');
const fileEnd = app.indexOf("<span>Export…</span>", fileStart);
assert.ok(fileStart >= 0 && fileEnd > fileStart);
assert.doesNotMatch(app.slice(fileStart, fileEnd + 40), /Eos I\/O/);
assert.match(app, /window-eos-io/);

console.log("test-eos-sync-ui: ok");
