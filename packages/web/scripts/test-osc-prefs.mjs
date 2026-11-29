/**
 * Prefs + base64 helpers for Live OSC (no DOM UDP).
 *   node packages/web/scripts/test-osc-prefs.mjs
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Packet path the Electron bridge uses (base64) — against built core.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const coreDist = path.resolve(__dirname, "../../core/dist/index.js");

const {
  OSC_DEFAULT_LISTEN_PORT,
  OSC_DEFAULT_SEND_PORT,
  OSC_PATHS,
  clampOscPort,
  encodeOscMessage,
  resolveOscPacket,
} = await import(pathToFileURL(coreDist).href);

assert.equal(clampOscPort(9000), OSC_DEFAULT_LISTEN_PORT);
assert.equal(OSC_DEFAULT_SEND_PORT, 9001);

const prefs = {
  listenEnabled: false,
  listenPort: clampOscPort(9000),
  recordFromGo: true,
  sendEnabled: false,
  sendHost: "127.0.0.1",
  sendPort: clampOscPort(9001),
};
assert.equal(prefs.listenPort, 9000);
assert.equal(prefs.sendPort, 9001);

// Same prefs model on web — Port/Host editable even when UDP is Electron-only.
assert.equal(typeof prefs.listenEnabled, "boolean");
assert.equal(typeof prefs.sendHost, "string");
assert.ok(prefs.sendHost.length > 0);

const packet = encodeOscMessage(OSC_PATHS.go);
const b64 = Buffer.from(packet).toString("base64");
const restored = Uint8Array.from(Buffer.from(b64, "base64"));
const action = resolveOscPacket(restored, { recordFromGo: true });
assert.deepEqual(action, { type: "recordCue", bypassSnap: false });

const actionOff = resolveOscPacket(restored, { recordFromGo: false });
assert.equal(actionOff.type, "unknown");

console.log("test-osc-prefs: ok");
