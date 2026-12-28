/**
 * D5 Companion Remote: which packets count as commands, and when they may run.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-companion-remote.mjs
 */
import assert from "node:assert/strict";
import {
  COMPANION_REMOTE_COMMANDS,
  companionRemoteBlock,
  createProject,
  deserializeProject,
  encodeOscMessage,
  parseCompanionRemotePacket,
  resolveOscAddress,
  serializeProject,
} from "../dist/index.js";

const bytes = (text) => new Uint8Array(Buffer.from(text, "latin1"));
const ids = COMPANION_REMOTE_COMMANDS.map((c) => c.id);
assert.deepEqual(ids, [
  "play",
  "pause",
  "toggle",
  "stop",
  "home",
  "previousSong",
  "nextSong",
]);

// Captured from Companion 5.1.5, Generic: OSC 3.0.0,
// "Send message without arguments".
assert.equal(
  parseCompanionRemotePacket(
    bytes("/cuedesigner/transport/play\0,\0\0\0"),
  ).command.id,
  "play",
);
for (const c of COMPANION_REMOTE_COMMANDS) {
  assert.equal(
    parseCompanionRemotePacket(encodeOscMessage(c.address)).command.id,
    c.id,
  );
}

const play = "/cuedesigner/transport/play";
const bad = {
  empty: new Uint8Array(),
  "one byte": bytes("/"),
  text: bytes("play\r\n"),
  "plain path": bytes(play),
  "no type tag": bytes(`${play}\0`),
  truncated: encodeOscMessage(play).subarray(0, 20),
  "trailing bytes": new Uint8Array([...encodeOscMessage(play), 0, 0, 0, 0]),
  "integer argument": encodeOscMessage(play, [{ type: "i", value: 1 }]),
  "release value": encodeOscMessage(play, [{ type: "f", value: 0 }]),
  "blob type": bytes(`${play}\0,b\0\0`),
  bundle: bytes(`#bundle\0\0\0\0\0\0\0\0\x01\0\0\0\x20${play}\0,\0\0\0`),
  "wrong case": encodeOscMessage("/CueDesigner/transport/play"),
  "trailing slash": bytes(`${play}/\0\0\0\0,\0\0\0`),
  "control characters": bytes("/a\nb\0\0\0\0,\0\0\0"),
  binary: new Uint8Array(256).fill(0xff),
  // The Companion chip's editing commands do nothing here.
  record: encodeOscMessage("/cuedesigner/record"),
  "record free": encodeOscMessage("/cuedesigner/record/free"),
  go: encodeOscMessage("/cuedesigner/go"),
  "desk go": encodeOscMessage("/cuedesigner/desk/go"),
  "MA3 watcher": encodeOscMessage("/cuedesigner/ma3/watch/event"),
};
for (const [name, packet] of Object.entries(bad)) {
  const message = parseCompanionRemotePacket(packet);
  assert.equal(message.command, undefined, name);
  assert.match(message.ignored, /^[\x20-\x7e“”]{1,120}$/, name);
}

// Gates.
const open = {
  dialogOpen: false,
  chasing: false,
  hasAudio: true,
  canStepBack: true,
  canStepForward: true,
};
const allowed = (over) =>
  ids.filter((id) => companionRemoteBlock(id, { ...open, ...over }) == null);
assert.deepEqual(allowed({}), ids);
assert.deepEqual(allowed({ dialogOpen: true }), ["pause", "stop"]);
assert.deepEqual(allowed({ chasing: true }), ["previousSong", "nextSong"]);
assert.deepEqual(allowed({ hasAudio: false }), ["previousSong", "nextSong"]);
assert.deepEqual(allowed({ dialogOpen: true, chasing: true }), []);
assert.ok(!allowed({ canStepBack: false }).includes("previousSong"));
assert.ok(!allowed({ canStepForward: false }).includes("nextSong"));

// The Companion chip's listener keeps its own set of addresses.
assert.equal(resolveOscAddress(play).type, "transport");
assert.equal(resolveOscAddress("/cuedesigner/song/next").type, "unknown");

// A project cannot carry listener settings.
const file = JSON.parse(serializeProject(createProject("Guest")));
file.companionRemote = { listening: true, scope: "network", port: 9010 };
assert.equal(
  "companionRemote" in deserializeProject(JSON.stringify(file)).project,
  false,
);

console.log("test-companion-remote: ok");
