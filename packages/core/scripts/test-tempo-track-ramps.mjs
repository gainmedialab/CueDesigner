/**
 * Unit checks for Cubase-style tempo geometry:
 * different timestamps = ramp; same timestamp = jump.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-tempo-track-ramps.mjs
 */
import assert from "node:assert/strict";
import {
  absoluteToBeats,
  absoluteToMusical,
  beatsToAbsolute,
  bpmAt,
  createProject,
  projectViewForSong,
  applyProjectView,
  deserializeProject,
  formatMusicalPosition,
  gridLineTimes,
  isSameTempoTime,
  musicalToAbsolute,
  normalizeTempoMap,
  serializeProject,
  setTempoEventCurve,
  snapToGrid,
  tempoSegmentKind,
  updateSettings,
  upsertTempoEvent,
} from "../dist/index.js";

function approx(a, b, eps = 1e-5) {
  assert.ok(
    Math.abs(a - b) <= eps,
    `expected ${a} ≈ ${b} (eps ${eps}), diff ${Math.abs(a - b)}`,
  );
}

// --- Hold via coincident jump geometry --------------------------------------
{
  // Cubase jump: (0,120) → (2,120)+(2,60)
  const settings = {
    bpm: 120,
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 2.0, bpm: 120 },
      { tAbs: 2.0, bpm: 60 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  assert.equal(tempoSegmentKind(settings.tempoMap[0], settings.tempoMap[1]), "ramp");
  assert.equal(tempoSegmentKind(settings.tempoMap[1], settings.tempoMap[2]), "jump");
  assert.equal(bpmAt(1.0, settings), 120);
  assert.equal(bpmAt(2.0, settings), 60);
  approx(absoluteToBeats(2.0, settings), 4);
  approx(beatsToAbsolute(5, settings), 3.0);
}

// --- Different timestamps = linear ramp -------------------------------------
{
  const settings = {
    bpm: 120,
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 4.0, bpm: 60 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  assert.equal(tempoSegmentKind(settings.tempoMap[0], settings.tempoMap[1]), "ramp");
  approx(bpmAt(0, settings), 120);
  approx(bpmAt(2.0, settings), 90);
  approx(bpmAt(4.0, settings), 60);
  approx(bpmAt(5.0, settings), 60);
  approx(absoluteToBeats(4.0, settings), 6);
  approx(beatsToAbsolute(6, settings), 4.0);

  const tMidBeats = beatsToAbsolute(3, settings);
  assert.ok(tMidBeats > 0 && tMidBeats < 4);
  approx(absoluteToBeats(tMidBeats, settings), 3);

  // Same endpoints as jump geometry pack fewer early beats than a ramp
  const jumpSettings = {
    ...settings,
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 4.0, bpm: 120 },
      { tAbs: 4.0, bpm: 60 },
    ],
  };
  approx(absoluteToBeats(4.0, jumpSettings), 8);
  assert.ok(absoluteToBeats(4.0, settings) < absoluteToBeats(4.0, jumpSettings));
}

// --- Mixed hold + ramp ------------------------------------------------------
{
  // Hold 100 for 2.4s (flat span), then ramp 100→140 over next 2.4s
  const settings = {
    bpm: 100,
    tempoMap: [
      { tAbs: 0, bpm: 100 },
      { tAbs: 2.4, bpm: 100 },
      { tAbs: 4.8, bpm: 140 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  approx(absoluteToBeats(2.4, settings), 4);
  assert.equal(bpmAt(2.4, settings), 100);
  approx(bpmAt(3.6, settings), 120);
  approx(absoluteToBeats(4.8, settings), 8.8, 1e-4);
  approx(beatsToAbsolute(8.8, settings), 4.8, 1e-4);
  approx(snapToGrid(2.3, settings), 2.4, 1e-4);
  assert.equal(formatMusicalPosition(2.4, settings), "2.1");
  const lines = gridLineTimes(settings, 8, 500);
  assert.ok(lines.length > 4);
  for (let i = 1; i < lines.length; i++) {
    assert.ok(lines[i].t >= lines[i - 1].t - 1e-9);
  }
}

// --- setTempoEventCurve converts geometry; normalize strips curve -----------
{
  const base = {
    bpm: 120,
    tempoMap: [{ tAbs: 0, bpm: 120 }],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
  };
  const up = upsertTempoEvent(base, 8, 140); // different t → ramp
  assert.equal(up.tempoMap.length, 2);
  assert.equal(tempoSegmentKind(up.tempoMap[0], up.tempoMap[1]), "ramp");

  const asJump = setTempoEventCurve(
    { ...base, tempoMap: up.tempoMap },
    0,
    "jump",
  );
  assert.ok(asJump.tempoMap.length >= 3);
  assert.equal(
    tempoSegmentKind(asJump.tempoMap[asJump.tempoMap.length - 2], asJump.tempoMap[asJump.tempoMap.length - 1]),
    "jump",
  );
  assert.ok(
    isSameTempoTime(
      asJump.tempoMap[asJump.tempoMap.length - 2].tAbs,
      asJump.tempoMap[asJump.tempoMap.length - 1].tAbs,
    ),
  );

  // Legacy curve:jump between different times migrates to coincident pair
  const n = normalizeTempoMap(
    [
      { tAbs: 0, bpm: 110, curve: "jump" },
      { tAbs: 10, bpm: 130 },
    ],
    110,
    0,
  );
  assert.ok(n.length >= 3);
  assert.ok(isSameTempoTime(n[n.length - 2].tAbs, n[n.length - 1].tAbs));
  assert.equal(n[n.length - 1].bpm, 130);
  assert.equal(n.every((e) => e.curve == null), true);
}

// --- Persist round-trip with geometry (no curve field) ----------------------
{
  const doc = createProject("Tempo Ramps");
  let p = projectViewForSong(doc);
  p = updateSettings(p, {
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 16, bpm: 90 },
    ],
  });
  assert.equal(p.settings.tempoMap[0].curve, undefined);
  assert.equal(p.settings.tempoGeometry, "cubase");
  const json = serializeProject(applyProjectView(doc, p));
  const back = projectViewForSong(deserializeProject(json).project);
  assert.equal(back.settings.tempoGeometry, "cubase");
  assert.equal(back.settings.tempoMap.length, 2);
  assert.equal(back.settings.tempoMap[1].bpm, 90);
  assert.equal(
    tempoSegmentKind(back.settings.tempoMap[0], back.settings.tempoMap[1]),
    "ramp",
  );

  const settings = back.settings;
  for (const t of [0, 4, 8, 12, 16, 20]) {
    const mus = absoluteToMusical(t, settings);
    approx(
      musicalToAbsolute(mus.bar, mus.beat, mus.sub, settings),
      t,
      2e-4,
    );
  }
}

// --- Abs/TC independence ----------------------------------------------------
{
  let p = projectViewForSong(createProject("Abs Stable"));
  p = updateSettings(p, {
    tempoMap: [
      { tAbs: 0, bpm: 120 },
      { tAbs: 4, bpm: 60 },
      { tAbs: 8, bpm: 120 },
    ],
  });
  const tAbs = 5;
  const beatsBefore = absoluteToBeats(tAbs, p.settings);
  p = updateSettings(p, {
    tempoMap: setTempoEventCurve(p.settings, 0, "jump").tempoMap,
  });
  assert.notEqual(absoluteToBeats(tAbs, p.settings), beatsBefore);
  approx(tAbs, 5);
}

console.log("test-tempo-track-ramps: ok");
