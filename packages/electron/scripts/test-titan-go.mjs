/**
 * Avolites Titan Go against a local stand-in for the WebAPI. No desk involved.
 *   npm run build -w @cuedesigner/electron && node packages/electron/scripts/test-titan-go.mjs
 */
import assert from "node:assert/strict";
import http from "node:http";
import { titanGo } from "../dist/titanGo.js";

const seen = [];
/** Per-command reply; undefined means the normal Titan answer. */
let replies = {};
const server = http.createServer((req, res) => {
  seen.push(req.url);
  const command = req.url.match(/\/(\w+)\?/)?.[1];
  const reply = replies[command] ?? {
    body: command === "DoesCueExist" ? "true" : "",
  };
  if (reply.hang) return;
  setTimeout(() => {
    res.statusCode = reply.status ?? 200;
    res.end(reply.body ?? "");
  }, reply.delay ?? 0);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

const go = (over = {}) =>
  titanGo({ host: "127.0.0.1", port, cueList: 3, cueNo: "5.1", ...over });
const run = async (next, over) => {
  seen.length = 0;
  replies = next;
  return go(over);
};
const commands = () => seen.map((u) => u.match(/\/(\w+)\?/)[1]);

// Exact published paths, in order.
assert.deepEqual(await run({}), { ok: true });
assert.deepEqual(seen, [
  "/titan/script/2/Playbacks/DoesCueExist?handle_userNumber=3&cueNumber=5.1",
  "/titan/script/2/CueLists/SetNextCue?handle_userNumber=3&stepNumber=5.1",
  "/titan/script/2/CueLists/Play?handle_userNumber=3",
]);
assert.deepEqual(await run({}, { cueNo: "12" }), { ok: true });
assert.match(seen[1], /stepNumber=12\.0$/);

// A missing cue, or an answer that is not a clear yes, never reaches Play.
for (const [reply, want] of [
  [{ body: "false" }, /no cue 5\.1.*Go was not sent/],
  [{ body: "Handle not found" }, /Handle not found.*Go was not sent/],
  [{ body: "" }, /blank reply.*Go was not sent/],
  [{ status: 404, body: "nope" }, /HTTP 404.*Go was not sent/],
]) {
  const r = await run({ DoesCueExist: reply });
  assert.equal(r.ok, false);
  assert.match(r.error, want);
  assert.deepEqual(commands(), ["DoesCueExist"]);
}

const refusedNext = await run({ SetNextCue: { body: "Error: bad step" } });
assert.match(refusedNext.error, /bad step.*Go was not sent/);
assert.deepEqual(commands(), ["DoesCueExist", "SetNextCue"]);

const refusedPlay = await run({ Play: { status: 500, body: "boom" } });
assert.equal(refusedPlay.ok, false);
assert.match(refusedPlay.error, /did not run.*boom/);

// Play that is never answered may have run, so the text must say so.
const silentPlay = await run({ Play: { hang: true } });
assert.equal(silentPlay.ok, false);
assert.match(silentPlay.error, /may have run/);

// A slow desk drops the Go instead of running it late.
const t0 = Date.now();
const slow = await run({ DoesCueExist: { hang: true } });
assert.equal(slow.ok, false);
assert.match(slow.error, /Go was not sent/);
assert.ok(Date.now() - t0 < 3000);
assert.deepEqual(commands(), ["DoesCueExist"]);

// Two cues together do not interleave.
seen.length = 0;
replies = { SetNextCue: { delay: 50 } };
const pair = await Promise.all([go({ cueNo: "1" }), go({ cueNo: "2" })]);
assert.ok(pair.every((r) => r.ok));
assert.deepEqual(commands(), [
  "DoesCueExist",
  "SetNextCue",
  "Play",
  "DoesCueExist",
  "SetNextCue",
  "Play",
]);
assert.match(seen[1], /=1\.0$/);
assert.match(seen[4], /=2\.0$/);

// Bad input is refused before any request.
seen.length = 0;
replies = {};
for (const over of [
  { host: "http://nope" },
  { host: "10.0.0" },
  { host: "a/b" },
  { port: 0 },
  { cueList: 1.5 },
  { cueNo: "1&x=2" },
  { cueNo: "5A" },
]) {
  const r = await go(over);
  assert.equal(r.ok, false, JSON.stringify(over));
  assert.match(r.error, /Invalid.*Go was not sent/);
}
assert.equal(seen.length, 0);

server.closeAllConnections();
await new Promise((resolve) => server.close(resolve));
const refused = await go();
assert.equal(refused.ok, false);
assert.match(refused.error, /ECONNREFUSED.*Go was not sent/);

console.log("test-titan-go: ok");
