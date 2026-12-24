/**
 * Desktop UDP probe: send accepted vs invalid host.
 *   npm run build -w @cuedesigner/electron && node packages/electron/scripts/test-osc-target-probe.mjs
 */
import assert from "node:assert/strict";
import dgram from "node:dgram";
import { probeOscTarget } from "../dist/oscTargetProbe.js";

const invalid = await probeOscTarget({ host: "http://nope", port: 9001 });
assert.equal(invalid.sendAccepted, false);
assert.match(invalid.error ?? "", /Invalid OSC host/);

const port = 19190 + Math.floor(Math.random() * 400);
const server = dgram.createSocket("udp4");
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.bind(port, "127.0.0.1", resolve);
});

let sawProbe = false;
server.on("message", (msg, rinfo) => {
  sawProbe = true;
  server.send(msg, rinfo.port, rinfo.address);
});

const local = await probeOscTarget({ host: "127.0.0.1", port });
assert.equal(local.sendAccepted, true, local.error ?? "local send");
assert.equal(local.error, null);
assert.equal(sawProbe, true);
assert.equal(local.replyReceived, true);

server.close();

const silentPort = port + 1;
const silent = await probeOscTarget({ host: "127.0.0.1", port: silentPort });
assert.equal(typeof silent.sendAccepted, "boolean");
assert.equal(typeof silent.detail, "string");
if (silent.error) {
  assert.match(silent.error, /ECONNREFUSED|ICMP|UDP/);
} else {
  assert.equal(silent.sendAccepted, true);
  assert.match(silent.detail, /UDP send accepted|do not reply|replied/);
}

console.log("test-osc-target-probe: ok");
