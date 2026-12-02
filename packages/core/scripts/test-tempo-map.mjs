/**
 * Unit checks for tempo map math + persist round-trip.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-tempo-map.mjs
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
  gridStepSec,
  musicalToAbsolute,
  normalizeTempoMap,
  serializeProject,
  snapToGrid,
  updateSettings,
  upsertTempoEvent,
  removeTempoEventAt,
} from "../dist/index.js";

function approx(a, b, eps = 1e-6) {
  assert.ok(
    Math.abs(a - b) <= eps,
    `expected ${a} ≈ ${b} (eps ${eps}), diff ${Math.abs(a - b)}`,
  );
}

// --- Constant map ≡ legacy single-BPM math ---------------------------------
{
  const settings = {
    bpm: 120,
    tempoMap: [{ tAbs: 0, bpm: 120 }],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
    gridResolution: /** @type {const} */ ("1/4"),
  };
  // 1/4 note at 120 BPM = 0.5 s
  assert.equal(gridStepSec(settings), 0.5);
  approx(beatsToAbsolute(0, settings), 0);
  approx(beatsToAbsolute(1, settings), 0.5); // one quarter in 4/4 = one beat
  approx(absoluteToBeats(2.0, settings), 4); // 4 beats
  approx(snapToGrid(0.24, settings), 0);
  approx(snapToGrid(0.26, settings), 0.5);
  assert.equal(formatMusicalPosition(0, settings), "1.1");
  assert.equal(formatMusicalPosition(0.5, settings), "1.2");
  assert.equal(formatMusicalPosition(2.0, settings), "2.1");
  approx(musicalToAbsolute(2, 1, 0, settings), 2.0);
  // Round-trip
  for (const t of [0, 0.5, 1.0, 3.75, 10]) {
    const mus = absoluteToMusical(t, settings);
    approx(musicalToAbsolute(mus.bar, mus.beat, mus.sub, settings), t, 1e-5);
  }
}

// --- Mid-track tempo change (Cubase jump = coincident pair) -----------------
{
  // 120 BPM for 4 beats (2.0 s), then jump to 60 BPM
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
  assert.equal(bpmAt(0, settings), 120);
  assert.equal(bpmAt(1.9, settings), 120);
  assert.equal(bpmAt(2.0, settings), 60);
  assert.equal(bpmAt(10, settings), 60);

  // 4 beats at 120 → t=2.0; next beat at 60 BPM takes 1.0 s → t=3.0
  approx(absoluteToBeats(2.0, settings), 4);
  approx(beatsToAbsolute(4, settings), 2.0);
  approx(beatsToAbsolute(5, settings), 3.0);
  approx(absoluteToBeats(3.0, settings), 5);

  // Snap across the change: just before change snaps to beat; just after too
  approx(snapToGrid(1.9, settings), 2.0); // nearest beat boundary
  approx(snapToGrid(2.4, settings), 2.0); // closer to beat 4 than beat 5
  approx(snapToGrid(2.6, settings), 3.0);

  // Musical labels continue across the change
  assert.equal(formatMusicalPosition(2.0, settings), "2.1");
  assert.equal(formatMusicalPosition(3.0, settings), "2.2");

  // Grid lines are monotonic and include the tempo-change boundary
  const lines = gridLineTimes(settings, 6, 500);
  assert.ok(lines.length > 4);
  for (let i = 1; i < lines.length; i++) {
    assert.ok(lines[i].t >= lines[i - 1].t - 1e-9);
  }
  assert.ok(lines.some((l) => Math.abs(l.t - 2.0) < 1e-6));
}

// --- Downbeat offset + map --------------------------------------------------
{
  const settings = {
    bpm: 100,
    tempoMap: [
      { tAbs: 1.0, bpm: 100 },
      { tAbs: 3.4, bpm: 100 },
      { tAbs: 3.4, bpm: 150 },
    ],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 1.0,
    gridResolution: /** @type {const} */ ("beat"),
  };
  approx(absoluteToBeats(1.0, settings), 0);
  // beat at 100 BPM = 0.6 s
  approx(beatsToAbsolute(1, settings), 1.6, 1e-5);
  assert.equal(bpmAt(3.4, settings), 150);
}

// --- normalize / upsert / remove --------------------------------------------
{
  const n = normalizeTempoMap(undefined, 93.7, 0);
  assert.equal(n.length, 1);
  assert.equal(n[0].bpm, 94); // clamped round
  assert.equal(n[0].tAbs, 0);

  const base = {
    bpm: 120,
    tempoMap: [{ tAbs: 0, bpm: 120 }],
    timeSignature: /** @type {[number, number]} */ ([4, 4]),
    downbeatOffsetSec: 0,
  };
  const up = upsertTempoEvent(base, 8, 140);
  assert.equal(up.tempoMap.length, 2);
  assert.equal(up.tempoMap[1].bpm, 140);
  assert.equal(up.bpm, 120);

  const rm = removeTempoEventAt(
    { ...base, tempoMap: up.tempoMap },
    1,
  );
  assert.equal(rm.tempoMap.length, 1);
  // Cannot remove last
  const rm0 = removeTempoEventAt({ ...base, tempoMap: rm.tempoMap }, 0);
  assert.equal(rm0.tempoMap.length, 1);
}

// --- Persist: legacy file without tempoMap synthesizes one ------------------
{
  const legacy = {
    project: {
      schemaVersion: 1,
      id: "legacy",
      name: "Legacy",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      settings: {
        bpm: 128,
        timeSignature: [4, 4],
        downbeatOffsetSec: 0.5,
        gridResolution: "1/8",
        snapEnabled: true,
        timelineZoom: 1,
        metronomeEnabled: false,
        metronomeVolume: 0.5,
        fps: "25",
        showTcOffsetSec: 0,
      },
      departments: [],
      cues: [],
      media: null,
    },
  };
  const file = projectViewForSong(
    deserializeProject(JSON.stringify(legacy)).project,
  );
  assert.equal(file.settings.bpm, 128);
  assert.equal(file.settings.tempoMap.length, 1);
  assert.equal(file.settings.tempoMap[0].bpm, 128);
  approx(file.settings.tempoMap[0].tAbs, 0.5);
}

// --- Persist: map round-trips; updateSettings syncs primary bpm -------------
{
  const doc = createProject("Tempo Map Persist");
  let p = projectViewForSong(doc);
  p = updateSettings(p, {
    tempoMap: [
      { tAbs: 0, bpm: 110 },
      { tAbs: 16, bpm: 132 },
    ],
  });
  assert.equal(p.settings.bpm, 110);
  assert.equal(p.settings.tempoMap.length, 2);

  const json = serializeProject(applyProjectView(doc, p));
  const back = projectViewForSong(deserializeProject(json).project);
  assert.equal(back.settings.tempoMap.length, 2);
  assert.equal(back.settings.tempoMap[1].bpm, 132);
  assert.equal(back.settings.bpm, 110);

  // Primary BPM edit updates first segment
  p = updateSettings(p, { bpm: 115 });
  assert.equal(p.settings.bpm, 115);
  assert.equal(p.settings.tempoMap[0].bpm, 115);
  assert.equal(p.settings.tempoMap[1].bpm, 132);
}

console.log("test-tempo-map: ok");
