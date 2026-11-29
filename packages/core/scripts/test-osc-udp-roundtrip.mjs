/**
 * UDP OSC round-trip (Node dgram) — mimics Electron listen/send without Electron.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-osc-udp-roundtrip.mjs
 */
import assert from "node:assert/strict";
import dgram from "node:dgram";
import {
  OSC_PATHS,
  decodeOscPacket,
  encodeOscMessage,
  resolveOscAddress,
} from "../dist/index.js";

const port = 19090 + Math.floor(Math.random() * 1000);

await new Promise((resolve, reject) => {
  const server = dgram.createSocket("udp4");
  const client = dgram.createSocket("udp4");
  const timer = setTimeout(() => {
    server.close();
    client.close();
    reject(new Error("UDP OSC round-trip timed out"));
  }, 3000);

  server.on("error", (err) => {
    clearTimeout(timer);
    reject(err);
  });

  server.on("message", (msg) => {
    try {
      const decoded = decodeOscPacket(Uint8Array.from(msg));
      assert.ok(decoded);
      assert.equal(decoded.address, OSC_PATHS.record);
      const action = resolveOscAddress(decoded.address);
      assert.deepEqual(action, { type: "recordCue", bypassSnap: false });
      clearTimeout(timer);
      server.close();
      client.close();
      resolve(undefined);
    } catch (err) {
      clearTimeout(timer);
      server.close();
      client.close();
      reject(err);
    }
  });

  server.bind(port, "127.0.0.1", () => {
    const packet = encodeOscMessage(OSC_PATHS.record);
    client.send(Buffer.from(packet), port, "127.0.0.1", (err) => {
      if (err) {
        clearTimeout(timer);
        server.close();
        client.close();
        reject(err);
      }
    });
  });
});

console.log("test-osc-udp-roundtrip: ok");
