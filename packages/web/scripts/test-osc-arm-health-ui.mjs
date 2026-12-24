/**
 * Static smoke for B1 arm UI + B2 target health UI.
 *   node packages/web/scripts/test-osc-arm-health-ui.mjs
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
assert.match(app, /dept-osc-arm/);
assert.match(app, /canArmLibraryOsc/);
assert.match(app, /cueOscArmOnlyChange/);
assert.match(app, /probeLibraryOscTarget/);
assert.match(app, /oscTargetHealth/);
assert.match(app, /showModeAllowsLibraryOscFire/);

const inspector = read("packages/web/src/OscLibraryInspector.tsx");
assert.match(inspector, /osc-library-armed/);
assert.match(inspector, /armDisabled/);
assert.match(inspector, /osc-library-dept-disarmed/);

const manager = read("packages/web/src/OscLibraryManager.tsx");
assert.match(manager, /osc-target-health/);
assert.match(manager, /osc-target-probe/);
assert.match(manager, /OSC_TARGET_HEALTH_WEB/);
assert.match(manager, /OSC_TARGET_HEALTH_UDP_NOTE/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.dept-osc-arm/);
assert.match(css, /\.osc-lib-target-health/);
assert.match(css, /\.cue-marker\.osc-disarmed/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /department OSC off/);
assert.match(help, /Probe checks desktop UDP send/);

const preload = read("packages/electron/src/preload.ts");
assert.match(preload, /cue:osc-probe-target/);
assert.match(preload, /probeOscTarget/);

const main = read("packages/electron/src/main.ts");
assert.match(main, /cue:osc-probe-target/);

console.log("test-osc-arm-health-ui: ok");
