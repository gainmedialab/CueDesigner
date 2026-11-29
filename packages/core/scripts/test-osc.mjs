/**
 * Unit checks for Live OSC encode/decode + Companion path routing.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-osc.mjs
 */
import assert from "node:assert/strict";
import {
  OSC_DEFAULT_LISTEN_PORT,
  OSC_DEFAULT_SEND_PORT,
  OSC_PATHS,
  clampOscPort,
  decodeOscPacket,
  encodeOscMessage,
  normalizeOscAddress,
  oscCompanionHelpText,
  resolveOscAddress,
  resolveOscPacket,
} from "../dist/index.js";

assert.equal(OSC_DEFAULT_LISTEN_PORT, 9000);
assert.equal(OSC_DEFAULT_SEND_PORT, 9001);
assert.equal(OSC_PATHS.record, "/cuedesigner/record");
assert.equal(OSC_PATHS.go, "/cuedesigner/go");
assert.equal(OSC_PATHS.deskGo, "/cuedesigner/desk/go");

assert.equal(normalizeOscAddress("cuedesigner/record/"), "/cuedesigner/record");
assert.equal(normalizeOscAddress("/cuedesigner/go"), "/cuedesigner/go");

assert.deepEqual(resolveOscAddress(OSC_PATHS.record), {
  type: "recordCue",
  bypassSnap: false,
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.recordCue), {
  type: "recordCue",
  bypassSnap: false,
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.recordFree), {
  type: "recordCue",
  bypassSnap: true,
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.go), {
  type: "recordCue",
  bypassSnap: false,
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.go, { recordFromGo: false }), {
  type: "unknown",
  address: "/cuedesigner/go",
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.play), {
  type: "transport",
  command: "play",
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.pause), {
  type: "transport",
  command: "pause",
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.stop), {
  type: "transport",
  command: "stop",
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.toggle), {
  type: "transport",
  command: "toggle",
});
assert.deepEqual(resolveOscAddress(OSC_PATHS.deskGo), { type: "deskGo" });
assert.deepEqual(resolveOscAddress("/unknown/path"), {
  type: "unknown",
  address: "/unknown/path",
});

// Round-trip empty message
{
  const packet = encodeOscMessage(OSC_PATHS.record);
  const msg = decodeOscPacket(packet);
  assert.ok(msg);
  assert.equal(msg.address, OSC_PATHS.record);
  assert.equal(msg.args.length, 0);
  const action = resolveOscPacket(packet);
  assert.deepEqual(action, { type: "recordCue", bypassSnap: false });
}

// Round-trip with args
{
  const packet = encodeOscMessage("/test", [
    { type: "i", value: 42 },
    { type: "f", value: 1.5 },
    { type: "s", value: "cue" },
    { type: "T" },
  ]);
  const msg = decodeOscPacket(packet);
  assert.ok(msg);
  assert.equal(msg.address, "/test");
  assert.equal(msg.args.length, 4);
  assert.equal(msg.args[0].type, "i");
  assert.equal(msg.args[0].value, 42);
  assert.equal(msg.args[1].type, "f");
  assert.ok(Math.abs(msg.args[1].value - 1.5) < 1e-5);
  assert.equal(msg.args[2].type, "s");
  assert.equal(msg.args[2].value, "cue");
  assert.equal(msg.args[3].type, "T");
}

// Bundle packets are rejected
{
  const fake = new TextEncoder().encode("#bundle\0\0\0\0\0\0\0\0\0\0\0\0");
  assert.equal(decodeOscPacket(fake), null);
}

assert.equal(clampOscPort(9000), 9000);
assert.equal(clampOscPort(0), OSC_DEFAULT_LISTEN_PORT);
assert.equal(clampOscPort(99999), OSC_DEFAULT_LISTEN_PORT);
assert.equal(clampOscPort(Number.NaN, 4242), 4242);

const help = oscCompanionHelpText();
assert.match(help, /\/cuedesigner\/record/);
assert.match(help, /\/cuedesigner\/go/);
assert.match(help, /\/cuedesigner\/desk\/go/);
assert.match(help, /UDP 9000/);

console.log("test-osc: ok");
