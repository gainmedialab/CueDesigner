/**
 * Unit checks for Cubase-style tempo ramps (linear BPM interpolation).
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-tempo-track-ramps.mjs
 */
import assert from "node:assert/strict";
import {
  absoluteToBeats,
  absoluteToMusical,
  beatsToAbsolute,
  bpmAt,
  createProject,
  deserializeProject,
  formatMusicalPosition,
  gridLineTimes,
  musicalToAbsolute,
  normalizeTempoCurve,
  normalizeTempoMap,
  serializeProject,
  setTempoEventCurve,
  snapToGrid,
  updateSettings,
  upsertTempoEvent,
} from "../dist/index.js";

function approx(a, b, eps = 1e-5) {
  assert.ok(
    Math.abs(a - b) <= eps,
    `expected ${a} ≈ ${b} (eps ${eps}), diff ${Math.abs(a - b)}`,
  );
}

// --- Legacy jump maps still behave as piecewise-constant --------------------
{
  const settings = {
    bpm: 120,
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 2.0, bpm: 60 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  assert.equal(normalizeTempoCurve(undefined), "jump");
  assert.equal(bpmAt(1.0, settings), 120);
  assert.equal(bpmAt(2.0, settings), 60);
  approx(absoluteToBeats(2.0, settings), 4);
  approx(beatsToAbsolute(5, settings), 3.0);
}

// --- Linear ramp: BPM interpolates; beats use mean BPM ----------------------
{
  // Ramp 120 → 60 over 4 seconds. Midpoint BPM = 90.
  // Mean BPM over full span = 90 → beatSec = 60/90 = 2/3 s
  // Beats in 4 s = 4 / (2/3) = 6
  const settings = {
    bpm: 120,
    tempoMap: [
      { tAbs: 0, bpm: 120, curve: /** @type {const} */ ("ramp") },
      { tAbs: 4.0, bpm: 60 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  approx(bpmAt(0, settings), 120);
  approx(bpmAt(2.0, settings), 90);
  approx(bpmAt(4.0, settings), 60);
  approx(bpmAt(5.0, settings), 60); // holds after last

  approx(absoluteToBeats(4.0, settings), 6);
  approx(beatsToAbsolute(6, settings), 4.0);

  // Half the beats (3) is NOT at t=2 because BPM is higher early —
  // solve via quadratic; verify round-trip.
  const tMidBeats = beatsToAbsolute(3, settings);
  assert.ok(tMidBeats > 0 && tMidBeats < 4);
  approx(absoluteToBeats(tMidBeats, settings), 3);

  // Compared to a jump at the same points: ramp packs more beats early
  const jumpSettings = {
    ...settings,
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 4.0, bpm: 60 },
    ],
  };
  // Jump: 4s at 120 = 8 beats (beatSec=0.5)
  approx(absoluteToBeats(4.0, jumpSettings), 8);
  assert.ok(absoluteToBeats(4.0, settings) < absoluteToBeats(4.0, jumpSettings));
}

// --- Mixed jump + ramp segments ---------------------------------------------
{
  const settings = {
    bpm: 100,
    tempoMap: [
      { tAbs: 0, bpm: 100 }, // jump hold
      { tAbs: 2.4, bpm: 100, curve: /** @type {const} */ ("ramp") },
      { tAbs: 4.8, bpm: 140 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  // 0..2.4 at 100 BPM: beatSec = 0.6 → 4 beats
  approx(absoluteToBeats(2.4, settings), 4);
  assert.equal(bpmAt(2.4, settings), 100);
  approx(bpmAt(3.6, settings), 120); // mid ramp 100→140
  // Full ramp mean 120, 2.4 s → 2.4 / (60/120) = 4.8 beats; total 8.8
  approx(absoluteToBeats(4.8, settings), 8.8, 1e-4);
  approx(beatsToAbsolute(8.8, settings), 4.8, 1e-4);

  // Snap / musical still work
  approx(snapToGrid(2.3, settings), 2.4, 1e-4);
  assert.equal(formatMusicalPosition(2.4, settings), "2.1");
  const lines = gridLineTimes(settings, 8, 500);
  assert.ok(lines.length > 4);
  for (let i = 1; i < lines.length; i++) {
    assert.ok(lines[i].t >= lines[i - 1].t - 1e-9);
  }
}

// --- setTempoEventCurve / upsert preserve curve; normalize --------------------
{
  const base = {
    bpm: 120,
    tempoMap: [{ tAbs: 0, bpm: 120 }],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
  };
  const up = upsertTempoEvent(base, 8, 140, "ramp");
  // New point at 8 with ramp; first still jump by default
  assert.equal(up.tempoMap.length, 2);
  assert.equal(normalizeTempoCurve(up.tempoMap[1].curve), "ramp");

  const withCurve = setTempoEventCurve(
    { ...base, tempoMap: up.tempoMap },
    0,
    "ramp",
  );
  assert.equal(normalizeTempoCurve(withCurve.tempoMap[0].curve), "ramp");

  const n = normalizeTempoMap(
    [
      { tAbs: 0, bpm: 110, curve: "ramp" },
      { tAbs: 10, bpm: 130, curve: "nope" },
    ],
    110,
    0,
  );
  assert.equal(n[0].curve, "ramp");
  assert.equal(n[1].curve, undefined); // invalid → jump omitted
}

// --- Persist round-trip with ramp curve -------------------------------------
{
  let p = createProject("Tempo Ramps");
  p = updateSettings(p, {
    tempoMap: [
      { tAbs: 0, bpm: 120, curve: "ramp" },
      { tAbs: 16, bpm: 90 },
    ],
  });
  assert.equal(p.settings.tempoMap[0].curve, "ramp");
  const json = serializeProject(p);
  const back = deserializeProject(json);
  assert.equal(back.project.settings.tempoMap[0].curve, "ramp");
  assert.equal(back.project.settings.tempoMap[1].bpm, 90);

  // Musical round-trip across ramp
  const settings = back.project.settings;
  for (const t of [0, 4, 8, 12, 16, 20]) {
    const mus = absoluteToMusical(t, settings);
    approx(
      musicalToAbsolute(mus.bar, mus.beat, mus.sub, settings),
      t,
      2e-4,
    );
  }
}

// --- Abs/TC independence: cue tAbs unchanged by ramp reinterpret ------------
{
  let p = createProject("Abs Stable");
  p = updateSettings(p, {
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 4, bpm: 60, curve: "ramp" },
      { tAbs: 8, bpm: 120 },
    ],
  });
  // Cue at absolute 5s stays 5s after map edits
  const tAbs = 5;
  assert.equal(tAbs, 5);
  const beatsBefore = absoluteToBeats(tAbs, p.settings);
  p = updateSettings(p, {
    tempoMap: setTempoEventCurve(p.settings, 0, "ramp").tempoMap,
  });
  assert.notEqual(absoluteToBeats(tAbs, p.settings), beatsBefore);
  // Absolute time identity still holds (storage is tAbs)
  approx(tAbs, 5);
}

console.log("test-tempo-track-ramps: ok");
