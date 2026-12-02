/**
 * Unit checks for MIDI tempo-map import (Cubase geometry).
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-midi-tempo-import.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { writeMidi } from "midi-file";

import {
  absoluteToBeats,
  bpmAt,
  createProject,
  projectViewForSong,
  applyProjectView,
  deserializeProject,
  importTempoMapFromMidi,
  isSameTempoTime,
  serializeProject,
  tempoSegmentKind,
  updateSettings,
} from "../dist/index.js";

function approx(a, b, eps = 1e-6) {
  assert.ok(
    Math.abs(a - b) <= eps,
    `expected ${a} ≈ ${b} (eps ${eps}), diff ${Math.abs(a - b)}`,
  );
}

function bpmToUsPerBeat(bpm) {
  return Math.round(60_000_000 / bpm);
}

function buildMidi(tracks, ticksPerBeat = 480) {
  return Uint8Array.from(
    writeMidi({
      header: { format: 1, numTracks: tracks.length, ticksPerBeat },
      tracks,
    }),
  );
}

// --- Tick 0 aligns to the project's current downbeat -----------------------
{
  const midi = buildMidi([
    [
      { deltaTime: 0, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(128) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi, { anchorSec: 3.25 });
  assert.equal(imported.sourceEventCount, 1);
  assert.equal(imported.importedEventCount, 1);
  assert.equal(imported.usedFallbackAtStart, false);
  assert.equal(imported.bpm, 128);
  approx(imported.tempoMap[0].tAbs, 3.25);
  assert.equal(imported.tempoMap[0].bpm, 128);
}

// --- First explicit change later than tick 0 keeps a fallback start segment -
{
  const midi = buildMidi([
    [
      { deltaTime: 480, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(90) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi, { anchorSec: 2, fallbackBpm: 120 });
  assert.equal(imported.usedFallbackAtStart, true);
  // Jump at 2.5s from fallback 120 → 90 as coincident pair (+ origin point)
  assert.ok(imported.tempoMap.length >= 2);
  assert.equal(imported.tempoMap[0].bpm, 120);
  approx(imported.tempoMap[0].tAbs, 2);
}

// --- Dense linear runs collapse into Cubase ramps (different timestamps) ----
{
  const midi = buildMidi([
    [
      { deltaTime: 0, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(120) },
      { deltaTime: 480, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(130) },
      { deltaTime: 480, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(140) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi);
  assert.ok(imported.rampCount >= 1);
  assert.equal(imported.tempoMap.length, 2);
  assert.equal(
    tempoSegmentKind(imported.tempoMap[0], imported.tempoMap[1]),
    "ramp",
  );
  assert.equal(imported.tempoMap[0].bpm, 120);
  assert.equal(imported.tempoMap[1].bpm, 140);
  approx(imported.tempoMap[1].tAbs, 0.961538, 1e-6);
}

// --- Abrupt MIDI change becomes a same-time jump pair -----------------------
{
  const midi = buildMidi([
    [
      { deltaTime: 0, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(100) },
      { deltaTime: 1920, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(160) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi);
  assert.ok(imported.jumpCount >= 1);
  const last = imported.tempoMap[imported.tempoMap.length - 1];
  const prev = imported.tempoMap[imported.tempoMap.length - 2];
  assert.ok(isSameTempoTime(prev.tAbs, last.tAbs));
  assert.equal(last.bpm, 160);
  assert.equal(prev.bpm, 100);
}

// --- Persist round-trip -----------------------------------------------------
{
  const midi = buildMidi([
    [
      { deltaTime: 0, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(110) },
      { deltaTime: 960, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(150) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi, { anchorSec: 4 });
  const doc = createProject("Imported MIDI");
  let project = projectViewForSong(doc);
  project = updateSettings(project, {
    bpm: imported.bpm,
    tempoMap: imported.tempoMap,
    downbeatOffsetSec: 4,
  });
  const roundTrip = projectViewForSong(
    deserializeProject(serializeProject(applyProjectView(doc, project))).project,
  ).settings;
  assert.equal(roundTrip.bpm, imported.bpm);
  assert.equal(roundTrip.tempoGeometry, "cubase");
  assert.deepEqual(roundTrip.tempoMap, imported.tempoMap);
}

// --- Uploaded Live and Let Die MIDI -----------------------------------------
{
  const uploaded = path.resolve(
    "/cursor/stores/bc-6623e2ad-0691-44e3-ba18-4394e3c15381/media/Live_and_let_die_tempo_9656.mid",
  );
  if (fs.existsSync(uploaded)) {
    const bytes = fs.readFileSync(uploaded);
    const imported = importTempoMapFromMidi(bytes, { anchorSec: 0, fallbackBpm: 120 });
    assert.equal(imported.sourceEventCount, 70);
    assert.ok(imported.importedEventCount < imported.sourceEventCount);
    assert.ok(imported.importedEventCount >= 2);
    assert.ok(imported.rampCount + imported.jumpCount >= 1);
    // Musical math stays finite across the map
    const settings = {
      bpm: imported.bpm,
      tempoMap: imported.tempoMap,
      timeSignature: /** @type {[number, number]} */ ([4, 4]),
      downbeatOffsetSec: 0,
      gridResolution: /** @type {const} */ ("beat"),
    };
    assert.ok(Number.isFinite(bpmAt(60, settings)));
    assert.ok(Number.isFinite(absoluteToBeats(120, settings)));
    assert.ok(imported.tempoMap.every((e) => e.curve == null));
    console.log(
      JSON.stringify({
        liveAndLetDie: {
          sourceEventCount: imported.sourceEventCount,
          importedEventCount: imported.importedEventCount,
          rampCount: imported.rampCount,
          jumpCount: imported.jumpCount,
          firstBpm: imported.tempoMap[0].bpm,
          lastBpm: imported.tempoMap[imported.tempoMap.length - 1].bpm,
          lastT: imported.tempoMap[imported.tempoMap.length - 1].tAbs,
        },
      }),
    );
  } else {
    console.log(
      JSON.stringify({
        liveAndLetDie: { skipped: true, path: uploaded },
      }),
    );
  }
}

// --- SMPTE time-division is rejected ---------------------------------------
{
  const midi = Uint8Array.from(
    writeMidi({
      header: { format: 1, numTracks: 1, framesPerSecond: 25, ticksPerFrame: 40 },
      tracks: [[{ deltaTime: 0, meta: true, type: "endOfTrack" }]],
    }),
  );
  assert.throws(
    () => importTempoMapFromMidi(midi),
    /SMPTE tempo maps are not supported/,
  );
}

void fileURLToPath;

console.log("test-midi-tempo-import: ok");
