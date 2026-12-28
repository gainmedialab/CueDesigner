/**
 * D5 Companion Remote listener against local UDP sockets.
 *   npm run build -w @cuedesigner/electron && node packages/electron/scripts/test-companion-remote.mjs
 */
import assert from "node:assert/strict";
import dgram from "node:dgram";
import os from "node:os";
import {
  getCompanionRemoteStatus,
  startCompanionRemote,
  stopCompanionRemote,
} from "../dist/companionRemote.js";

const settle = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
const bind = (opts, port, host) =>
  new Promise((resolve, reject) => {
    const s = dgram.createSocket(opts);
    s.once("error", reject);
    s.bind(port, host, () => resolve(s));
  });
const freePort = async () => {
  const s = await bind("udp4", 0, "127.0.0.1");
  const { port } = s.address();
  await new Promise((resolve) => s.close(resolve));
  return port;
};
const sender = await bind("udp4", 0, "0.0.0.0");
const send = (port, payload, host = "127.0.0.1") =>
  new Promise((resolve) => sender.send(payload, port, host, () => resolve()));

let events = [];
const start = (over) =>
  startCompanionRemote(
    { scope: "local", port, allowedIp: "", ...over },
    (e) => events.push(e),
    () => {},
  );
const text = (e) => Buffer.from(e.packetBase64, "base64").toString("latin1");
const lan = Object.values(os.networkInterfaces())
  .flat()
  .find((i) => i.family === "IPv4" && !i.internal)?.address;
const port = await freePort();

// Importing the module does not listen: the port is still free.
assert.equal(getCompanionRemoteStatus().listening, false);
await send(port, "early");
(await bind("udp4", port, "0.0.0.0")).close();
await settle();
assert.equal(events.length, 0);

// Local: exact bytes from this computer, nothing on the network address.
assert.deepEqual(await start(), {
  scope: "local",
  port,
  allowedIp: "",
  listening: true,
  error: null,
});
await send(port, "/a\0\0,\0\0\0");
if (lan) await send(port, "from the network", lan);
await settle();
assert.deepEqual(events.map(text), ["/a\0\0,\0\0\0"]);
assert.equal(events[0].fromAddress, "127.0.0.1");
assert.ok(Math.abs(Date.now() - events[0].receivedAt) < 1000);

// Stopped: silent, and the port is released.
assert.equal(stopCompanionRemote().listening, false);
events = [];
await send(port, "x");
(await bind("udp4", port, "127.0.0.1")).close();
await settle();
assert.equal(events.length, 0);

// Port in use, also when the other socket allows sharing (the Companion chip's
// listener does). The other app keeps its messages.
for (const other of ["udp4", { type: "udp4", reuseAddr: true }]) {
  const holder = await bind(other, port, "0.0.0.0");
  let held = 0;
  holder.on("message", () => (held += 1));
  for (const over of [{}, { scope: "network", allowedIp: "10.0.0.9" }]) {
    const status = await start(over);
    assert.equal(status.listening, false);
    assert.match(status.error, new RegExp(`${port} is already in use`));
  }
  await send(port, "x");
  await settle();
  assert.equal(held, 1);
  assert.equal(events.length, 0);
  await new Promise((resolve) => holder.close(resolve));
}
assert.equal((await start()).listening, true, "starts once the port is free");

// Settings that cannot work never open a socket.
for (const over of [
  { port: 0 },
  { port: 70000 },
  { port: 9010.5 },
  { port: Number.NaN },
  { scope: "everywhere" },
  { scope: "network" },
  { scope: "network", allowedIp: "0.0.0.0" },
  { scope: "network", allowedIp: "10.0.0" },
  { scope: "network", allowedIp: "companion.local" },
]) {
  const status = await start(over);
  assert.equal(status.listening, false);
  assert.match(status.error, /Not listening/);
  (await bind("udp4", port, "0.0.0.0")).close();
  await settle(5);
}

// Network: only the allowed computer is read. Others give one line a second
// without their bytes.
events = [];
await start({ scope: "network", allowedIp: "10.0.0.9" });
for (let i = 0; i < 5; i += 1) await send(port, "x");
await settle();
assert.equal(events.length, 1);
assert.equal(events[0].packetBase64, undefined);
assert.equal(events[0].fromAddress, "127.0.0.1");
if (lan) {
  events = [];
  await start({ scope: "network", allowedIp: lan });
  await send(port, "x", lan);
  await settle();
  assert.deepEqual(events.map(text), ["x"]);
}

// A flood and an oversized packet stay bounded.
events = [];
await start();
await send(port, Buffer.alloc(5000, 65));
for (let i = 0; i < 100; i += 1) await send(port, "x");
await settle();
assert.equal(text(events[0]).length, 256);
assert.ok(events.length <= 40, `${events.length} messages passed`);

// Two quick starts: the last one wins and both calls finish.
const second = await freePort();
const [, last] = await Promise.all([start(), start({ port: second })]);
assert.deepEqual([last.listening, last.port], [true, second]);
(await bind("udp4", port, "127.0.0.1")).close();

stopCompanionRemote();
sender.close();
console.log("test-companion-remote: ok");
