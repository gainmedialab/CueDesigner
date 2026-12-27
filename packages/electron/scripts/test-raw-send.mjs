/**
 * Raw UDP / TCP sends against local listeners. No real device involved.
 *   npm run build -w @cuedesigner/electron && node packages/electron/scripts/test-raw-send.mjs
 */
import assert from "node:assert/strict";
import dgram from "node:dgram";
import net from "node:net";
import { sendRaw } from "../dist/rawSend.js";

const HOST = "127.0.0.1";
const send = (transport, port, payload, over = {}) =>
  sendRaw({ transport, host: HOST, port, payload: Buffer.from(payload), ...over });
const settle = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));

// UDP: one datagram per send, exact bytes, in order.
const udp = dgram.createSocket("udp4");
const datagrams = [];
udp.on("message", (m) => datagrams.push(m.toString("latin1")));
await new Promise((resolve) => udp.bind(0, HOST, resolve));
const udpPort = udp.address().port;
const burst = ["\x00\xff\r\n", "two", "three"];
const results = await Promise.all(
  burst.map((b) => send("udp", udpPort, Buffer.from(b, "latin1"))),
);
assert.deepEqual(results, burst.map(() => ({ ok: true })));
await settle();
assert.deepEqual(datagrams, burst);
udp.close();

// UDP to a closed port on this machine comes back as a failure.
await settle();
assert.equal((await send("udp", udpPort, "x")).ok, false);

// TCP: a connection per send, exact bytes, in order. Replies are ignored.
const received = [];
const device = net.createServer((socket) => {
  const chunks = [];
  socket.write("READY\r\n".repeat(1000));
  socket.on("data", (d) => chunks.push(d));
  socket.on("end", () => received.push(Buffer.concat(chunks).toString("latin1")));
  socket.on("error", () => {});
});
await new Promise((resolve) => device.listen(0, HOST, resolve));
const tcpPort = device.address().port;
const tcpResults = await Promise.all(
  burst.map((b) => send("tcp", tcpPort, Buffer.from(b, "latin1"))),
);
assert.deepEqual(tcpResults, burst.map(() => ({ ok: true })));
await settle();
assert.deepEqual(received, burst);

// A device that keeps the connection open still counts as sent.
const holder = net.createServer({ allowHalfOpen: true }, (s) => {
  s.resume();
  s.on("error", () => {});
});
await new Promise((resolve) => holder.listen(0, HOST, resolve));
const started = Date.now();
assert.deepEqual(await send("tcp", holder.address().port, "x"), { ok: true });
assert.ok(Date.now() - started < 1000);
holder.close();

// Refused.
device.close();
await settle();
const refused = await send("tcp", tcpPort, "x");
assert.equal(refused.ok, false);
assert.match(refused.error, /ECONNREFUSED.*Nothing was sent/);

// Bad input never reaches a socket.
for (const over of [
  { transport: "sctp" },
  { host: "" },
  { host: "10.0.0" },
  { host: "http://x" },
  { port: 0 },
  { port: 70000 },
  { port: Number.NaN },
  { payload: Buffer.alloc(0) },
  { payload: Buffer.alloc(1401) },
]) {
  const r = await send("tcp", 9, "x", over);
  assert.equal(r.ok, false);
  assert.match(r.error, /Nothing was sent/);
}

// A device that never answers fails on time, later sends to it are dropped
// rather than delivered late, and other devices are not held up.
const realConnect = net.connect;
let attempts = 0;
net.connect = (opts) => {
  if (opts.port !== 9999) return realConnect(opts);
  attempts += 1;
  return new net.Socket();
};
const other = net.createServer((s) => s.resume());
await new Promise((resolve) => other.listen(0, HOST, resolve));
const t0 = Date.now();
const stuck = [send("tcp", 9999, "a"), send("tcp", 9999, "b")];
assert.deepEqual(await send("tcp", other.address().port, "c"), { ok: true });
assert.ok(Date.now() - t0 < 1000);
for (const r of await Promise.all(stuck)) {
  assert.equal(r.ok, false);
  assert.match(r.error, /Nothing was sent/);
}
assert.ok(Date.now() - t0 < 2600);
assert.equal(attempts, 1);
net.connect = realConnect;
other.close();

console.log("test-raw-send: ok");
