/**
 * Armed generate follows a chase clock, continues through freewheel, and
 * stops when freewheel ends. Art-Net and sACN are also sent over UDP loopback.
 * LTC and MTC use the same clock wiring; this script drives the real MTC
 * generator against a fake MIDI output. No audio interface or MIDI port.
 *   npm run test:timecode-chase
 */
import assert from "node:assert/strict";
import dgram from "node:dgram";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import {
  absoluteToSyncFrame,
  decodeArtNetTimecode,
  decodeSacnTimecode,
  encodeArtNetTimecode,
  encodeSacnTimecode,
  generateOutputRunning,
  MtcAssembler,
  syncFrameToShowSeconds,
} from "@cuedesigner/core";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tc-chase-out-"));
await build({
  root: web,
  configFile: false,
  logLevel: "error",
  build: {
    outDir: tmp,
    minify: false,
    lib: {
      entry: {
        timecodeSync: path.join(web, "src/timecodeSync.ts"),
        timecodeGenerate: path.join(web, "src/timecodeGenerate.ts"),
      },
      formats: ["es"],
      fileName: (_format, name) => `${name}.mjs`,
    },
  },
});

const define = (key, value) =>
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });

let packetHandler = null;
const sent = [];
const midiSent = [];
const midiOutput = {
  id: "sim-out",
  name: "Simulated MIDI out",
  manufacturer: "",
  state: "connected",
  send(data) {
    midiSent.push(Uint8Array.from(data));
  },
};
const midiAccess = {
  inputs: new Map(),
  outputs: new Map([["sim-out", midiOutput]]),
  onstatechange: null,
};

define("window", globalThis);
define("navigator", {
  requestMIDIAccess: async () => midiAccess,
});
define("performance", globalThis.performance ?? { now: () => Date.now() });
if (typeof globalThis.requestAnimationFrame !== "function") {
  define("requestAnimationFrame", (fn) => setTimeout(() => fn(performance.now()), 16));
  define("cancelAnimationFrame", (id) => clearTimeout(id));
}

window.isSecureContext = true;
window.cueDesktop = {
  isElectron: true,
  setArtNetListen: async () => ({ ok: true }),
  setSacnListen: async () => ({ ok: true }),
  sendNetworkPacket: async ({ host, port, packetBase64 }) => {
    const bytes = Buffer.from(packetBase64, "base64");
    sent.push({ host, port, bytes, at: performance.now() });
    await udpSend(bytes, port, host === "255.255.255.255" ? "127.0.0.1" : host);
    return { ok: true };
  },
  onNetworkPacket: (fn) => {
    packetHandler = fn;
    return () => {
      packetHandler = null;
    };
  },
};

const { TimecodeSync } = await import(pathToFileURL(path.join(tmp, "timecodeSync.mjs")).href);
const { NetworkTimecodeGenerator, MtcGenerator } = await import(
  pathToFileURL(path.join(tmp, "timecodeGenerate.mjs")).href
);

const OFFSET = 3600;
const FRAME_MS = 40;
const ARTNET_PORT = 6454;
const SACN_PORT = 5568;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function udpSend(bytes, port, host) {
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket("udp4");
    sock.send(bytes, port, host, (err) => {
      sock.close();
      if (err) reject(err);
      else resolve();
    });
  });
}

function listen(port) {
  const packets = [];
  const sock = dgram.createSocket({ type: "udp4", reuseAddr: true });
  const ready = new Promise((resolve, reject) => {
    sock.once("error", reject);
    sock.bind(port, "127.0.0.1", () => resolve());
  });
  sock.on("message", (msg) => packets.push(Buffer.from(msg)));
  return {
    packets,
    ready,
    close: () =>
      new Promise((resolve) => {
        sock.close(() => resolve());
      }),
  };
}

function showSecOf(tc) {
  return syncFrameToShowSeconds(tc, "25");
}

async function openChase(source, freewheelSec) {
  const state = { status: null, prefs: { freewheelSec, correctionEnabled: false, correctionLimitMs: 50 } };
  const sync = new TimecodeSync({
    getProjectFps: () => "25",
    getShowTcOffsetSec: () => OFFSET,
    getNetworkBinding: () => ({ artnetPort: ARTNET_PORT, sacnUniverse: 63999 }),
    getChasePrefs: () => state.prefs,
    liveLock: true,
  });
  sync.onStatus((status) => {
    state.status = status;
  });
  await sync.setSource(source);
  return { sync, state };
}

function feed(kind, startIndex, count) {
  let i = 0;
  const timer = setInterval(() => {
    if (i >= count) {
      clearInterval(timer);
      return;
    }
    const tc = absoluteToSyncFrame(startIndex + i, "25", OFFSET);
    const packet =
      kind === "artnet"
        ? encodeArtNetTimecode(tc, "25")
        : encodeSacnTimecode(tc, {
            universe: 63999,
            cid: new Uint8Array(16),
            sequence: (startIndex + i) & 255,
            projectFps: "25",
          });
    packetHandler?.({
      kind,
      packetBase64: Buffer.from(packet).toString("base64"),
      receivedAtMs: Date.now(),
    });
    i += 1;
  }, FRAME_MS);
  return () => clearInterval(timer);
}

function wireGenerate(sync, state, gen) {
  const apply = () => {
    const status = sync.getStatus();
    gen.setPlaying(
      generateOutputRunning(sync.getSource(), false, status.lock),
    );
  };
  sync.onStatus((status) => {
    state.status = status;
    apply();
  });
  apply();
  return apply;
}

function followedMediaTime(sync) {
  return () => sync.sampleChase()?.tAbs ?? 0;
}

async function waitFor(pred, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (pred()) return;
    await sleep(20);
  }
  throw new Error(`timed out waiting for ${label}`);
}

function latestShow(frames) {
  assert.ok(frames.length > 0, "expected outgoing frames");
  return frames[frames.length - 1];
}

async function runNetworkCase({ chase, out, listenPort, decode }) {
  sent.length = 0;
  const listener = listen(listenPort);
  await listener.ready;
  const { sync, state } = await openChase(chase, 1);
  const stopFeed = feed(chase, 0, 80);
  await waitFor(() => state.status?.lock === "locked", 2500, `${chase} lock`);

  const gen = new NetworkTimecodeGenerator({
    protocol: out,
    getProjectFps: () => "25",
    getShowTcOffsetSec: () => OFFSET,
    getMediaTime: followedMediaTime(sync),
    getBinding: () => ({
      artnetHost: "127.0.0.1",
      artnetPort: ARTNET_PORT,
      sacnUniverse: 63999,
      sacnHost: "127.0.0.1",
      dmxOutput: "artnet",
      dmxHost: "127.0.0.1",
      dmxUniverse: 0,
      sacnDmxUniverse: 1,
      sacnDmxHost: "",
      usbDmxAdapter: "pro",
      usbDmxPath: "",
      dmxDryRun: true,
      dmxChannel: 1,
      dmxValue: 255,
    }),
  });

  const decodedOut = () =>
    sent
      .map((p) => decode(p.bytes))
      .filter(Boolean)
      .map((d) => (out === "sacn" ? d.tc : d));

  await sleep(200);
  assert.equal(sent.length, 0, `${out} stays silent while disarmed`);

  await gen.setArmed(true);
  wireGenerate(sync, state, gen);
  await waitFor(() => decodedOut().length >= 8, 1500, `${out} chase output`);
  const chaseShow = sync.sampleChase().showSec;
  const chaseOut = showSecOf(latestShow(decodedOut()));
  assert.ok(
    Math.abs(chaseOut - chaseShow) < 0.12,
    `${out} follows chase: out ${chaseOut.toFixed(3)} show ${chaseShow.toFixed(3)}`,
  );

  stopFeed();
  await waitFor(() => state.status?.lock === "freewheel", 800, `${chase} freewheel`);
  const beforeFreewheel = decodedOut().length;
  const freewheelStart = sync.sampleChase().showSec;
  await sleep(450);
  assert.equal(state.status.lock, "freewheel", `${chase} still freewheeling`);
  const during = decodedOut();
  assert.ok(during.length > beforeFreewheel + 4, `${out} continues through freewheel`);
  const freewheelShow = sync.sampleChase().showSec;
  const freewheelOut = showSecOf(latestShow(during));
  assert.ok(freewheelShow > freewheelStart + 0.3, `${chase} clock advanced in freewheel`);
  assert.ok(
    Math.abs(freewheelOut - freewheelShow) < 0.12,
    `${out} freewheel out ${freewheelOut.toFixed(3)} show ${freewheelShow.toFixed(3)}`,
  );

  await waitFor(() => state.status?.lock === "unlocked", 1500, `${chase} freewheel end`);
  await sleep(80);
  const afterStop = sent.length;
  await sleep(250);
  assert.equal(sent.length, afterStop, `${out} stops when freewheel ends`);
  assert.equal(gen.getStatus().emitting, false, `${out} not emitting after stop`);
  assert.equal(gen.isArmed(), true, `${out} stays armed after the clock stops`);

  await waitFor(() => listener.packets.length >= 8, 500, `${out} loopback packets`);
  const loop = decode(listener.packets[listener.packets.length - 1]);
  assert.ok(loop, `${out} loopback decoded`);

  gen.dispose();
  await sync.setSource("internal");
  await listener.close();
}

await runNetworkCase({
  chase: "artnet",
  out: "sacn",
  listenPort: SACN_PORT,
  decode: decodeSacnTimecode,
});
await runNetworkCase({
  chase: "sacn",
  out: "artnet",
  listenPort: ARTNET_PORT,
  decode: decodeArtNetTimecode,
});

// MTC generate uses the same followed clock. Fake MIDI output, no port.
{
  midiSent.length = 0;
  const { sync, state } = await openChase("artnet", 1);
  const stopFeed = feed("artnet", 0, 80);
  await waitFor(() => state.status?.lock === "locked", 2500, "mtc case lock");
  const gen = new MtcGenerator({
    getProjectFps: () => "25",
    getShowTcOffsetSec: () => OFFSET,
    getMediaTime: followedMediaTime(sync),
    getMidiOutputId: () => "sim-out",
  });
  await sleep(150);
  assert.equal(midiSent.length, 0, "MTC stays silent while disarmed");
  await gen.setArmed(true);
  wireGenerate(sync, state, gen);
  await waitFor(() => midiSent.length >= 16, 1500, "MTC chase output");
  const assembler = new MtcAssembler();
  let frame = null;
  for (const msg of midiSent) {
    if (msg[0] === 0xf1) frame = assembler.pushQuarterFrame(msg[1]) ?? frame;
  }
  assert.ok(frame, "MTC quarter frames assembled");
  // MTC schedules up to 0.32 s ahead of the followed clock.
  assert.ok(
    Math.abs(showSecOf(frame) - sync.sampleChase().showSec) < 0.4,
    "MTC follows chase",
  );
  stopFeed();
  await waitFor(() => state.status?.lock === "freewheel", 800, "mtc case freewheel");
  const before = midiSent.length;
  await sleep(400);
  assert.ok(midiSent.length > before + 8, "MTC continues through freewheel");
  await waitFor(() => state.status?.lock === "unlocked", 1500, "mtc case unlock");
  await sleep(80);
  const after = midiSent.length;
  await sleep(250);
  assert.equal(midiSent.length, after, "MTC stops when freewheel ends");
  gen.dispose();
  await sync.setSource("internal");
}

assert.equal(generateOutputRunning("internal", true, "unlocked"), true);
assert.equal(generateOutputRunning("ltc", false, "locked"), true);
assert.equal(generateOutputRunning("ltc", false, "freewheel"), true);
assert.equal(generateOutputRunning("ltc", false, "unlocked"), false);

fs.rmSync(tmp, { recursive: true, force: true });
console.log("test-timecode-chase-output: ok");
