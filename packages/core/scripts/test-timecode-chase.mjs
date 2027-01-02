/**
 * Freewheel expiry, lock-error measurement and correction, on simulated streams.
 * Run: npm run test:timecode-chase
 */
import assert from "node:assert/strict";
import {
  AudioBlockClock,
  DEFAULT_TC_CHASE_PREFS,
  TimecodeChaseClock,
  chaseAdvanceIsForwardJump,
  chaseJumpSkipLogLine,
  chaseJumpSlackSec,
  chaseLandingWindowSec,
  cuesCrossedForward,
  formatDrift,
  formatFreewheelTime,
  formatSignedMs,
  normalizeTcChasePrefs,
  planChaseCrossing,
} from "../dist/index.js";

const FRAME = 40; // ms at 25 fps
const BASE = 3600; // show seconds

/** Repeatable noise in −1…1. */
function noise(seed) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return (x / 2147483648) * 2 - 1;
  };
}

function clock(prefs = {}) {
  const c = new TimecodeChaseClock();
  c.setPrefs({ ...DEFAULT_TC_CHASE_PREFS, ...prefs });
  return c;
}

/** Push `count` frames from frame `from`; `at(i)` gives the arrival time. */
function run(c, from, count, at = (i) => i * FRAME, opts = {}) {
  for (let i = from; i < from + count; i++) {
    c.push(BASE + i / 25, at(i), { fpsMatch: true, ...opts });
  }
}

const close = (a, b, eps, msg) =>
  assert.ok(a != null && Math.abs(a - b) <= eps, `${msg}: ${a} vs ${b}`);

// ── Settings ─────────────────────────────────────────────────────────
assert.deepEqual(normalizeTcChasePrefs(null), {
  freewheelSec: 2,
  correctionEnabled: false,
  correctionLimitMs: 50,
});
assert.deepEqual(
  normalizeTcChasePrefs({ freewheelSec: 0, correctionEnabled: 1, correctionLimitMs: 9999 }),
  { freewheelSec: 0, correctionEnabled: false, correctionLimitMs: 250 },
);
assert.equal(normalizeTcChasePrefs({ freewheelSec: "90" }).freewheelSec, 90);
assert.equal(normalizeTcChasePrefs({ freewheelSec: 1e9 }).freewheelSec, 3600);
assert.equal(normalizeTcChasePrefs({ freewheelSec: -3 }).freewheelSec, 0);
assert.equal(normalizeTcChasePrefs({ freewheelSec: "x" }).freewheelSec, 2);

assert.equal(formatSignedMs(3.24), "+3.2 ms");
assert.equal(formatSignedMs(-3.24), "−3.2 ms");
assert.equal(formatSignedMs(-0.01), "0.0 ms");
assert.equal(formatSignedMs(null), "—");
assert.equal(formatDrift(100), "+6.0 ms/min");
assert.equal(formatFreewheelTime(2), "2.0 s");
assert.equal(formatFreewheelTime(245), "4:05");

// ── Freewheel: runs for the length the user set, then ends ───────────
for (const freewheelSec of [1, 2, 10, 600]) {
  const c = clock({ freewheelSec });
  run(c, 0, 50);
  const lastAt = 49 * FRAME;
  const last = BASE + 49 / 25;
  c.noteFreewheel();
  const half = freewheelSec * 500;
  close(c.sample(lastAt + half).showSec, last + half / 1000, 1e-6, "advances at 1×");
  assert.ok(c.sample(lastAt + freewheelSec * 1000 - 1), "still running just before the end");
  assert.equal(c.sample(lastAt + freewheelSec * 1000 + 1), null, "stops at the end");
  assert.equal(c.report().dropouts, 1);
}
{
  const c = clock({ freewheelSec: 0 });
  run(c, 0, 50);
  const lastAt = 49 * FRAME;
  close(c.sample(lastAt + 300).showSec, BASE + 49 / 25, 1e-9, "0 = the clock holds");
  assert.equal(c.sample(lastAt + 321), null, "0 = unlock once loss is detected");
}
{
  // Stopped by the operator, then the signal returns somewhere else.
  const c = clock({ freewheelSec: 60 });
  run(c, 0, 50);
  c.noteFreewheel();
  c.noteLost();
  assert.equal(c.sample(49 * FRAME + 400), null);
  assert.equal(c.report().source, "lost");
  c.push(BASE + 500, 9000, { fpsMatch: true });
  close(c.sample(9000).showSec, BASE + 500, 1e-9, "follows the new signal");
}
{
  // A parked source holds; it does not run away for the freewheel length.
  const c = clock({ freewheelSec: 60 });
  run(c, 0, 50);
  for (let i = 1; i <= 10; i++) c.push(BASE + 49 / 25, (49 + i) * FRAME, { fpsMatch: true });
  assert.equal(c.report().source, "stopped");
  c.noteFreewheel();
  assert.equal(c.report().dropouts, 0);
  close(c.sample(59 * FRAME + 1000).showSec, BASE + 49 / 25, 1e-9, "holds the parked frame");
  assert.equal(c.sample(59 * FRAME + 1700), null, "and lets go after 40 frames");
}
{
  // MTC full frame = locate. The clock goes there and waits.
  const c = clock({ freewheelSec: 60 });
  run(c, 0, 50);
  c.push(BASE + 100, 50 * FRAME, { fpsMatch: true, locate: true });
  close(c.sample(50 * FRAME + 1000).showSec, BASE + 100, 1e-9, "waits at the locate");
}

// ── Return after freewheel ───────────────────────────────────────────
{
  const c = clock({ freewheelSec: 30 });
  run(c, 0, 50);
  c.noteFreewheel();
  // Back after 10 s, 12 ms behind the freewheeling clock.
  assert.equal(c.push(BASE + 299 / 25 - 0.012, 299 * FRAME, { fpsMatch: true }), "followed");
  close(c.report().relockErrorMs, -12, 0.01, "error on return");
}
{
  // One bad frame on reconnect must not throw the playhead across the show.
  const c = clock({ freewheelSec: 30 });
  run(c, 0, 50);
  c.noteFreewheel();
  assert.equal(c.push(BASE + 9000, 100 * FRAME, { fpsMatch: true }), "ignored");
  close(c.sample(100 * FRAME).showSec, BASE + 4, 1e-6, "keeps freewheeling");
  assert.equal(c.push(BASE + 101 / 25, 101 * FRAME, { fpsMatch: true }), "followed");
  assert.equal(c.report().ignoredFrames, 1);
}
{
  // A real new position is taken after three matching frames, running or parked.
  for (const step of [1 / 25, 0]) {
    const c = clock({ freewheelSec: 30 });
    run(c, 0, 50);
    c.noteFreewheel();
    const got = [0, 1, 2].map((i) =>
      c.push(BASE + 700 + i * step, (100 + i) * FRAME, { fpsMatch: true }),
    );
    assert.deepEqual(got, ["ignored", "ignored", "followed"]);
    close(c.sample(102 * FRAME).showSec, BASE + 700 + 2 * step, 1e-6, "new position");
  }
}

// ── Measurement ──────────────────────────────────────────────────────
{
  const c = clock();
  run(c, 0, 20);
  assert.equal(c.report().source, "measuring");
  assert.equal(c.report().jitterMs, null, "no number before 2 s");
  run(c, 20, 230);
  const r = c.report();
  assert.equal(r.source, "steady");
  close(r.jitterMs, 0, 0.001, "perfect stream jitter");
  close(r.driftPpm, 0, 0.01, "perfect stream drift");
  assert.equal(r.missingFrames, 0);
}
{
  // 1000 ppm fast (a pulled-up source) with ±4 ms arrival jitter.
  const n = noise(7);
  const c = clock();
  run(c, 0, 500, (i) => (i * FRAME) / 1.001 + 10 + n() * 4);
  const r = c.report();
  close(r.driftPpm, 1000, 150, "drift");
  close(r.jitterMs, 4 / Math.sqrt(3), 0.4, "jitter RMS");
  assert.ok(r.peakMs > 3 && r.peakMs < 5, `peak ${r.peakMs}`);
}
{
  const c = clock();
  run(c, 0, 100);
  c.push(BASE + 100 / 25, 100 * FRAME + 30, { fpsMatch: true });
  close(c.report().errorMs, -30, 0.01, "a late frame reads as behind");
}
{
  // Drop three frames; then MTC-style every-second-frame counts as complete.
  const c = clock();
  run(c, 0, 60);
  run(c, 63, 60);
  assert.equal(c.report().missingFrames, 3);
  c.resetCounters();
  assert.equal(c.report().missingFrames, 0);

  const mtc = clock();
  for (let i = 0; i < 200; i += 2) mtc.push(BASE + i / 25, i * FRAME, { fpsMatch: true });
  assert.equal(mtc.report().missingFrames, 0);
}
{
  // Several packets per frame (common for Art-Net senders) are not an error.
  const c = clock();
  for (let t = 0; t < 8000; t += 10) {
    c.push(BASE + Math.floor(t / FRAME) / 25, t, { fpsMatch: true });
  }
  close(c.report().jitterMs, 0, 0.001, "repeats do not add jitter");
  assert.equal(c.report().source, "steady");
}
{
  // Correction off follows a jump at once, counts it once, and measures afresh.
  const c = clock();
  run(c, 0, 100);
  run(c, 5000, 1, () => 100 * FRAME);
  close(c.sample(100 * FRAME).showSec, BASE + 200, 1e-9, "follows immediately");
  run(c, 5001, 100, (i) => (i - 4900) * FRAME);
  const r = c.report();
  assert.equal(r.jumps, 1);
  assert.equal(r.missingFrames, 0);
  close(r.jitterMs, 0, 0.001, "old position is out of the measurement");
}

// ── Correction ───────────────────────────────────────────────────────
{
  // Off: the clock is the incoming frame, whatever was measured.
  const n = noise(3);
  const c = clock();
  run(c, 0, 200, (i) => i * FRAME + 10 + n() * 8);
  assert.equal(c.report().correction, "off");
  assert.equal(c.report().appliedMs, 0);
  assert.equal(c.sample(199 * FRAME + 25).showSec, BASE + 199 / 25);
}
{
  // On: closer to the true position than the raw frames are.
  const n = noise(3);
  const c = clock({ correctionEnabled: true });
  const at = (i) => i * FRAME + 10 + n() * 8;
  run(c, 0, 30, at);
  assert.equal(c.report().correction, "waiting");
  assert.equal(c.sample(29 * FRAME + 20).showSec, BASE + 29 / 25, "raw until measured");
  let worst = 0;
  let previous = 0;
  for (let i = 30; i < 300; i++) {
    run(c, i, 1, at);
    const now = i * FRAME + 20;
    const got = c.sample(now).showSec;
    assert.ok(got >= previous, "never steps back");
    previous = got;
    if (i > 100) worst = Math.max(worst, Math.abs(got - (BASE + (now - 10) / 1000)) * 1000);
  }
  assert.equal(c.report().correction, "on");
  assert.ok(worst < 3, `corrected clock within 3 ms of true, got ${worst}`);
}
{
  // The limit is a hard bound on what a frame can be moved by.
  const c = clock({ correctionEnabled: true, correctionLimitMs: 20 });
  run(c, 0, 200);
  c.push(BASE + 200 / 25, 200 * FRAME + 90, { fpsMatch: true });
  close(c.report().errorMs, -90, 0.01, "measured in full");
  close(c.report().appliedMs, 20, 1e-6, "applied up to the limit");
}
{
  // Bad measurements pause it, and say why.
  const n = noise(5);
  const noisy = clock({ correctionEnabled: true, correctionLimitMs: 10 });
  run(noisy, 0, 200, (i) => i * FRAME + 40 + n() * 35);
  assert.equal(noisy.report().correction, "paused");
  assert.match(noisy.report().correctionReason, /Jitter/);
  assert.equal(noisy.report().appliedMs, 0);

  const fps = clock({ correctionEnabled: true });
  run(fps, 0, 200, undefined, { fpsMatch: false });
  assert.equal(fps.report().correction, "paused");
  assert.match(fps.report().correctionReason, /frame rate/);

  const vari = clock({ correctionEnabled: true });
  run(vari, 0, 200, (i) => (i * FRAME) / 1.05);
  assert.equal(vari.report().correction, "paused");
  assert.match(vari.report().correctionReason, /normal speed/);
}
{
  // Stray frame: ignored while correcting, followed when off.
  const c = clock({ correctionEnabled: true });
  run(c, 0, 100);
  assert.equal(c.push(BASE + 9000, 100 * FRAME, { fpsMatch: true }), "ignored");
  close(c.sample(100 * FRAME).showSec, BASE + 4, 1e-6, "clock unmoved");
  run(c, 101, 5);
  assert.equal(c.report().ignoredFrames, 1);
  assert.equal(c.report().jumps, 0);
  assert.equal(c.report().correction, "on");
  // A real jump is followed on the third frame, and correction starts over.
  run(c, 5000, 3, (i) => (i - 4894) * FRAME);
  close(c.sample(108 * FRAME).showSec, BASE + 5002 / 25, 1e-6, "jump followed");
  assert.equal(c.report().jumps, 1);
  assert.equal(c.report().correction, "waiting");
}
{
  // Switching off takes effect at once, even in the middle of a freewheel.
  const c = clock({ correctionEnabled: true, freewheelSec: 60 });
  run(c, 0, 500, (i) => (i * FRAME) / 1.001);
  const lastAt = (499 * FRAME) / 1.001;
  const last = BASE + 499 / 25;
  c.noteFreewheel();
  close(c.sample(lastAt + 50_000).showSec, last + 50.05, 1e-3, "measured speed");
  c.setPrefs({ ...DEFAULT_TC_CHASE_PREFS, freewheelSec: 60 });
  assert.equal(c.report().correction, "off");
  close(c.sample(lastAt + 55_000).showSec, last + 55, 1e-6, "back to 1×");
}
{
  // A small step back waits for the source, so no cue is crossed twice.
  const c = clock();
  run(c, 0, 50);
  const ahead = c.sample(49 * FRAME + 300).showSec;
  run(c, 50, 1, () => 49 * FRAME + 310);
  assert.equal(c.sample(49 * FRAME + 311).showSec, ahead);
}

// ── Audio block timing ───────────────────────────────────────────────
{
  const sr = 48000;
  const len = 4096;
  const n = noise(11);
  const blocks = new AudioBlockClock(sr);
  let worst = 0;
  for (let b = 1; b <= 200; b++) {
    const end = ((b * len) / sr) * 1000;
    const late = b % 5 === 0 ? 0 : Math.abs(n()) * 30;
    const at = blocks.block(len, 1000 + end + late);
    const truth = 1000 + (((b - 1) * len + 100) / sr) * 1000;
    if (b > 5) worst = Math.max(worst, Math.abs(at(100) - truth));
  }
  assert.ok(worst < 0.01, `late callbacks do not move frames, got ${worst}`);

  // Audio stops for 5 s and comes back: new frames are not dated in the past.
  const resumed = 1000 + ((201 * len) / sr) * 1000 + 5000;
  close(blocks.block(len, resumed)(len), resumed, 0.01, "after a gap");
}

// ── Forward jump skips cues; a normal advance fires every cue ────────
{
  const cues = [];
  for (let s = 31; s <= 40; s++) {
    cues.push({
      id: `c${s}`,
      tAbs: s,
      departmentId: "d",
      cueNoDept: String(s),
      ordinalGlobal: s,
      label: `Cue ${s}`,
    });
  }
  const fps = 25;
  const slack = chaseJumpSlackSec(fps, 50, false);
  const land = chaseLandingWindowSec(fps);
  const frame = 1 / fps;

  // Jump from 0:30 to 0:40 in one RAF: only the cue at 0:40 fires.
  assert.equal(chaseAdvanceIsForwardJump(30, 40, 0.016, slack), true);
  const jumped = planChaseCrossing(cues, 30, 40, true, land);
  assert.deepEqual(
    cuesCrossedForward(cues, jumped.firePrevT, jumped.fireNextT).map((c) => c.id),
    ["c40"],
  );
  assert.deepEqual(
    jumped.skipped.map((c) => c.id),
    ["c31", "c32", "c33", "c34", "c35", "c36", "c37", "c38", "c39"],
  );
  assert.match(
    chaseJumpSkipLogLine(30, 40, jumped.skipped, (t) => t.toFixed(0)),
    /skipped 9 cues/,
  );

  // Jump that lands between cues, past the landing window, fires nothing.
  const between = planChaseCrossing(cues, 30, 40.5, true, land);
  assert.deepEqual(
    cuesCrossedForward(cues, between.firePrevT, between.fireNextT),
    [],
  );
  assert.equal(between.skipped.length, 10);

  // A locate to 0:40 that is sampled a few frames later still fires cue 40.
  const late = planChaseCrossing(cues, 30, 40.16, true, land);
  assert.deepEqual(
    cuesCrossedForward(cues, late.firePrevT, late.fireNextT).map((c) => c.id),
    ["c40"],
  );

  // A normal one-frame advance still fires every cue it passes.
  assert.equal(chaseAdvanceIsForwardJump(30, 30 + frame, 0.016, slack), false);
  const stepped = planChaseCrossing(cues, 30.5, 31, false);
  assert.deepEqual(
    cuesCrossedForward(cues, stepped.firePrevT, stepped.fireNextT).map((c) => c.id),
    ["c31"],
  );
  assert.deepEqual(stepped.skipped, []);

  // Several cues on a continuous run still all fire.
  assert.equal(chaseAdvanceIsForwardJump(30, 40, 10, slack), false);
  const caughtUp = planChaseCrossing(cues, 30, 40, false);
  assert.equal(
    cuesCrossedForward(cues, caughtUp.firePrevT, caughtUp.fireNextT).length,
    10,
  );

  // Return after unlock (elapsed 0) at a new position is a jump.
  assert.equal(chaseAdvanceIsForwardJump(32, 40, 0, slack), true);
  // Return at the held position is not.
  assert.equal(chaseAdvanceIsForwardJump(32, 32.02, 0, slack), false);
}

console.log("test-timecode-chase: ok");
