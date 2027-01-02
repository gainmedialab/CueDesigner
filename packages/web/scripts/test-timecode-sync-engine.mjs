/**
 * Runs the real TimecodeSync engine on simulated inputs: decoded LTC audio,
 * MTC bytes, and Art-Net / sACN packets. No hardware, no browser.
 *   npm run test:timecode-chase
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import {
  absoluteToSyncFrame,
  chaseAdvanceIsForwardJump,
  chaseJumpSlackSec,
  chaseLandingWindowSec,
  cuesCrossedForward,
  encodeArtNetTimecode,
  encodeLtcFrameBits,
  encodeMtcQuarterFrameData,
  encodeSacnTimecode,
  ltcBitsToBiphasePcm,
  planChaseCrossing,
} from "@cuedesigner/core";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tc-sync-"));
const outfile = path.join(tmp, "timecodeSync.mjs");
await build({
  root: web,
  configFile: false,
  logLevel: "error",
  build: {
    outDir: tmp,
    minify: false,
    lib: {
      entry: path.join(web, "src/timecodeSync.ts"),
      formats: ["es"],
      fileName: () => "timecodeSync.mjs",
    },
  },
});

// ── Simulated clock and devices ──────────────────────────────────────
let now = 0;
let rafId = 0;
const rafs = new Map();
const define = (key, value) =>
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
define("performance", { now: () => now });
Date.now = () => 1_700_000_000_000 + now;
define("requestAnimationFrame", (fn) => (rafs.set(++rafId, fn), rafId));
define("cancelAnimationFrame", (id) => rafs.delete(id));

let packetHandler = null;
let midiHandler = null;
let audio = null;
const midiInput = {
  id: "sim",
  name: "Simulated MIDI",
  state: "connected",
  addEventListener: (_type, fn) => (midiHandler = fn),
  removeEventListener: () => (midiHandler = null),
};
const midiAccess = { inputs: new Map([["sim", midiInput]]), onstatechange: null };
const node = () => ({ connect() {}, disconnect() {}, gain: {} });
class SimAudioContext {
  sampleRate = 48000;
  state = "running";
  destination = {};
  createMediaStreamSource = node;
  createChannelSplitter = node;
  createGain = node;
  createScriptProcessor = () => (audio = node());
  close = async () => {};
}
define("window", {
  isSecureContext: true,
  AudioContext: SimAudioContext,
  cueDesktop: {
    isElectron: true,
    setArtNetListen: async () => ({ ok: true }),
    setSacnListen: async () => ({ ok: true }),
    sendNetworkPacket: async () => ({ ok: true }),
    onNetworkPacket: (fn) => ((packetHandler = fn), () => (packetHandler = null)),
  },
});
define("navigator", {
  requestMIDIAccess: async () => midiAccess,
  mediaDevices: {
    getUserMedia: async () => ({
      getAudioTracks: () => [{ label: "Simulated input", getSettings: () => ({ channelCount: 1 }) }],
      getTracks: () => [{ stop() {} }],
    }),
  },
});

const { TimecodeSync } = await import(pathToFileURL(outfile).href);
fs.rmSync(tmp, { recursive: true, force: true });

const BASE = 3600;
const FRAME = 40;
const tcAt = (i) => absoluteToSyncFrame(BASE + i / 25, "25", 0);

/** Events are {at, fire}; RAF runs every 16 ms of simulated time. */
function play(events, until) {
  const queue = [...events].sort((a, b) => a.at - b.at);
  while (now < until) {
    now += 1;
    while (queue.length && queue[0].at <= now) queue.shift().fire();
    if (now % 16 === 0) {
      const due = [...rafs.values()];
      rafs.clear();
      for (const fn of due) fn(now);
    }
  }
}

const sources = {
  artnet: (from, count, t0) =>
    network("artnet", (i) => encodeArtNetTimecode(tcAt(i), "25"), from, count, t0),
  sacn: (from, count, t0) =>
    network("sacn", (i) => encodeSacnTimecode(tcAt(i), {
      universe: 63999,
      cid: new Uint8Array(16),
      sequence: i & 255,
      projectFps: "25",
    }), from, count, t0),
  mtc: (from, count, t0) => {
    const events = [];
    for (let i = from; i + 1 < from + count; i += 2) {
      encodeMtcQuarterFrameData(tcAt(i)).forEach((byte, q) => {
        const at = t0 + (i - from) * FRAME + q * 10;
        events.push({
          at,
          fire: () => midiHandler?.({ data: Uint8Array.of(0xf1, byte), timeStamp: at }),
        });
      });
    }
    return events;
  },
  // The browser hands LTC over in 4096-sample blocks, 85 ms apart.
  ltc: (from, count, t0) => {
    const pcm = new Float32Array(count * 1920);
    let level = 1;
    for (let i = 0; i < count; i++) {
      const frame = ltcBitsToBiphasePcm(encodeLtcFrameBits(tcAt(from + i)), 24);
      const flip = frame[0] === level ? -1 : 1;
      for (let s = 0; s < 1920; s++) pcm[i * 1920 + s] = frame[s] * flip * 0.5;
      level = pcm[i * 1920 + 1919] > 0 ? 1 : -1;
    }
    const events = [];
    for (let o = 0; o + 4096 <= pcm.length; o += 4096) {
      const block = pcm.subarray(o, o + 4096);
      events.push({
        at: t0 + ((o + 4096) / 48000) * 1000,
        fire: () =>
          audio.onaudioprocess({
            inputBuffer: { getChannelData: () => block },
            outputBuffer: { getChannelData: () => new Float32Array(4096) },
          }),
      });
    }
    return events;
  },
};

function network(kind, encode, from, count, t0) {
  return Array.from({ length: count }, (_, i) => ({
    at: t0 + i * FRAME,
    fire: () =>
      packetHandler?.({
        kind,
        packetBase64: Buffer.from(encode(from + i)).toString("base64"),
        receivedAtMs: Date.now(),
      }),
  }));
}

async function open(source, prefs, liveLock = true) {
  const state = { prefs, view: null, status: null, frames: [] };
  const sync = new TimecodeSync({
    getProjectFps: () => "25",
    getShowTcOffsetSec: () => BASE,
    getNetworkBinding: () => ({ artnetPort: 6454, sacnUniverse: 63999 }),
    getChasePrefs: () => state.prefs,
    liveLock,
  });
  sync.onStatus((status, view) => Object.assign(state, { status, view }));
  sync.onFrame((ev) => state.frames.push(ev));
  await sync.setSource(source);
  return { sync, state };
}

const prefs = (over = {}) => ({
  freewheelSec: 2,
  correctionEnabled: false,
  correctionLimitMs: 50,
  ...over,
});

for (const source of Object.keys(sources)) {
  // ── Freewheel, expiry and return ───────────────────────────────────
  now = 1000;
  const { sync, state } = await open(source, prefs({ freewheelSec: 3 }));
  play(sources[source](0, 150, now), now + 6000);
  assert.equal(state.status.lock, "locked", `${source} locks: ${state.status.detail}`);
  assert.equal(state.view.report.source, "steady", source);
  assert.ok(state.view.report.jitterMs < 1, `${source} jitter ${state.view.report.jitterMs}`);
  assert.ok(Math.abs(state.view.report.driftPpm) < 200, `${source} drift ${state.view.report.driftPpm}`);
  assert.equal(state.view.report.missingFrames, 0, source);

  const lastAt = state.status.lastFrameAtMs;
  const last = sync.sampleChase(lastAt).showSec;
  play([], lastAt + 1500);
  assert.equal(state.status.lock, "freewheel", source);
  assert.equal(state.view.freewheel.totalSec, 3);
  assert.match(state.status.detail, /Signal lost — freewheel 1\.\d s of 3\.0 s/);
  assert.ok(Math.abs(sync.sampleChase(now).showSec - last - 1.5) < 0.01, `${source} keeps running`);
  assert.ok(state.frames.some((f) => f.lock === "freewheel"), "songs still follow");
  play([], lastAt + 2980);
  assert.equal(state.status.lock, "freewheel", source);
  play([], lastAt + 3040);
  assert.equal(state.status.lock, "unlocked", `${source} ends on time`);
  assert.match(state.status.detail, /freewheel ended after 3\.0 s/);
  assert.equal(sync.sampleChase(now), null);
  assert.equal(state.view.freewheel, null);
  assert.equal(state.view.report.dropouts, 1);

  play(sources[source](500, 50, now), now + 2000);
  assert.equal(state.status.lock, "locked", `${source} locks again`);

  // ── Stopped by the operator ────────────────────────────────────────
  play([], state.status.lastFrameAtMs + 800);
  assert.equal(state.status.lock, "freewheel");
  sync.stopFreewheel();
  assert.equal(state.status.lock, "unlocked");
  assert.equal(sync.sampleChase(now), null);
  await sync.setSource("internal");
}

// ── Correction on decoded LTC and jittery Art-Net ────────────────────
{
  now = 1000;
  const { sync, state } = await open("artnet", prefs({ correctionEnabled: true }));
  const events = sources.artnet(0, 250, now).map((e, i) => ({ ...e, at: e.at + ((i * 7) % 13) }));
  play(events, now + 9900);
  assert.equal(state.view.report.correction, "on");
  assert.ok(state.view.report.jitterMs > 2, "jitter is measured");
  assert.ok(state.view.report.appliedMs !== 0);
  const before = sync.sampleChase(now).showSec;
  packetHandler({
    kind: "artnet",
    packetBase64: Buffer.from(encodeArtNetTimecode(tcAt(90000), "25")).toString("base64"),
  });
  assert.ok(Math.abs(sync.sampleChase(now).showSec - before) < 0.001, "stray frame ignored");
  assert.equal(state.view.report.ignoredFrames, 1);

  state.prefs = prefs();
  sync.refreshChasePrefs();
  assert.equal(state.view.report.correction, "off", "switching off is immediate");
  assert.equal(state.view.report.appliedMs, 0);
  sync.resetLockCounters();
  assert.equal(state.view.report.ignoredFrames, 0);
  await sync.setSource("internal");
}

// ── Freewheel off, MIDI unplugged, browser wording ───────────────────
{
  now = 1000;
  const { sync, state } = await open("mtc", prefs({ freewheelSec: 0 }));
  play(sources.mtc(0, 50, now), now + 2000);
  play([], state.status.lastFrameAtMs + 400);
  assert.equal(state.status.lock, "unlocked");
  assert.match(state.status.detail, /chase unlocked/);
  await sync.setSource("internal");
}
{
  now = 1000;
  const { sync, state } = await open("mtc", prefs());
  play(sources.mtc(0, 50, now), now + 2000);
  midiInput.state = "disconnected";
  midiAccess.onstatechange();
  play([], now + 700);
  assert.equal(state.status.lock, "freewheel");
  assert.match(state.status.detail, /MIDI input disconnected — freewheel/);
  midiInput.state = "connected";
  await sync.setSource("internal");
}
{
  now = 1000;
  const { sync, state } = await open("ltc", prefs(), false);
  play(sources.ltc(0, 50, now), now + 2000);
  assert.match(state.status.detail, /browser preview/);
  assert.doesNotMatch(state.status.detail, /locked/i);
  await sync.setSource("internal");
}

// ── Forward jump on each chase source fires only the landing cue ─────
{
  const cues = [];
  for (let s = 31; s <= 40; s++) {
    cues.push({ id: `c${s}`, tAbs: s, label: `Cue ${s}` });
  }
  const slack = chaseJumpSlackSec(25, 50, false);
  // Frame index 750 at 25 fps is song time 30.0 s (show offset BASE).
  const at30 = 750;
  const at40 = 1000;

  for (const source of Object.keys(sources)) {
    now = 1000;
    const { sync, state } = await open(source, prefs());
    play(sources[source](0, at30 + 10, now), now + (at30 + 10) * FRAME + 80);
    assert.equal(state.status.lock, "locked", `${source} locked before jump`);
    const before = sync.sampleChase(now);
    assert.ok(before, `${source} chase sample`);
    assert.ok(
      before.tAbs > 29 && before.tAbs < 32,
      `${source} near 0:30, got ${before.tAbs}`,
    );

    // Continuous frames around 0:30 are not a jump.
    const runFrom = before.tAbs;
    const runAt = now;
    play(sources[source](at30 + 10, 8, now), now + 8 * FRAME + 80);
    const runTo = sync.sampleChase(now);
    assert.ok(runTo, source);
    assert.equal(
      chaseAdvanceIsForwardJump(
        runFrom,
        runTo.tAbs,
        (now - runAt) / 1000,
        slack,
      ),
      false,
      `${source} continuous run is not a jump`,
    );

    const jumpFrom = runTo.tAbs;
    const jumpAt = now;
    play(sources[source](at40, 12, now), now + 12 * FRAME + 200);
    const landed = sync.sampleChase(now);
    assert.ok(landed, source);
    assert.ok(
      landed.tAbs > 39.5 && landed.tAbs < 41.2,
      `${source} landed near 0:40, got ${landed.tAbs}`,
    );
    assert.equal(
      chaseAdvanceIsForwardJump(
        jumpFrom,
        landed.tAbs,
        (now - jumpAt) / 1000,
        slack,
      ),
      true,
      `${source} 0:30 → 0:40 is a jump (from ${jumpFrom} to ${landed.tAbs})`,
    );
    const land = chaseLandingWindowSec(25);
    const plan = planChaseCrossing(cues, jumpFrom, landed.tAbs, true, land);
    const fired = cuesCrossedForward(cues, plan.firePrevT, plan.fireNextT);
    assert.ok(
      fired.every((c) => c.tAbs > landed.tAbs - land && c.tAbs <= landed.tAbs),
      `${source} fires only cues at the landing`,
    );
    assert.ok(
      plan.skipped.every((c) => c.tAbs <= plan.firePrevT),
      `${source} skipped cues sit before the landing window`,
    );
    assert.ok(
      plan.skipped.some((c) => c.id === "c31") &&
        plan.skipped.some((c) => c.id === "c39"),
      `${source} skipped cues 31–39`,
    );
    assert.ok(
      !fired.some((c) => Number(c.id.slice(1)) < 40),
      `${source} did not fire cues before the landing`,
    );
    await sync.setSource("internal");
  }

  // Freewheel, then the source returns at a new position.
  now = 1000;
  const { sync, state } = await open("artnet", prefs({ freewheelSec: 3 }));
  play(sources.artnet(0, at30 + 10, now), now + (at30 + 10) * FRAME + 80);
  assert.equal(state.status.lock, "locked");
  play([], state.status.lastFrameAtMs + 400);
  assert.equal(state.status.lock, "freewheel");
  const held = sync.sampleChase(now).tAbs;
  const backAt = now;
  play(sources.artnet(at40, 12, now), now + 12 * FRAME + 80);
  assert.equal(state.status.lock, "locked");
  const returned = sync.sampleChase(now);
  assert.equal(
    chaseAdvanceIsForwardJump(
      held,
      returned.tAbs,
      (now - backAt) / 1000,
      slack,
    ),
    true,
    "freewheel return at a new position is a jump",
  );
  await sync.setSource("internal");
}

console.log("test-timecode-sync-engine: ok");
