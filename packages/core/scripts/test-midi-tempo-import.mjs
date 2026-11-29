/**
 * Unit checks for MIDI tempo-map import (Logic/Cubase-compatible setTempo meta events).
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-midi-tempo-import.mjs
 */
import assert from "node:assert/strict";

import { writeMidi } from "midi-file";

import {
  createProject,
  deserializeProject,
  importTempoMapFromMidi,
  serializeProject,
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
  assert.equal(imported.tempoMap.length, 2);
  assert.equal(imported.tempoMap[0].bpm, 120);
  approx(imported.tempoMap[0].tAbs, 2);
  // 480 ticks at MIDI default 120 BPM = 0.5 s
  approx(imported.tempoMap[1].tAbs, 2.5);
  assert.equal(imported.tempoMap[1].bpm, 90);
}

// --- Tempo events are gathered across tracks; later same-tick event wins ----
{
  const midi = buildMidi([
    [
      { deltaTime: 0, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(100) },
      { deltaTime: 960, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(140) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
    [
      { deltaTime: 960, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(144) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi);
  assert.equal(imported.sourceEventCount, 2);
  assert.equal(imported.tempoMap.length, 2);
  assert.equal(imported.tempoMap[0].bpm, 100);
  assert.equal(imported.tempoMap[1].bpm, 144);
}

// --- Dense linear runs collapse into CueDesigner ramps ----------------------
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
  assert.equal(imported.rampCount, 1);
  assert.equal(imported.tempoMap.length, 2);
  assert.equal(imported.tempoMap[0].curve, "ramp");
  assert.equal(imported.tempoMap[0].bpm, 120);
  assert.equal(imported.tempoMap[1].bpm, 140);
  // 480 ticks at 120 BPM = 0.5 s, then 480 ticks at 130 BPM ≈ 0.461538 s
  approx(imported.tempoMap[1].tAbs, 0.961538, 1e-6);
}

// --- Imported maps persist through project JSON round-trip ------------------
{
  const midi = buildMidi([
    [
      { deltaTime: 0, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(110) },
      { deltaTime: 960, meta: true, type: "setTempo", microsecondsPerBeat: bpmToUsPerBeat(150) },
      { deltaTime: 0, meta: true, type: "endOfTrack" },
    ],
  ]);
  const imported = importTempoMapFromMidi(midi, { anchorSec: 4 });
  let project = createProject("Imported MIDI");
  project = updateSettings(project, {
    bpm: imported.bpm,
    tempoMap: imported.tempoMap,
    downbeatOffsetSec: 4,
  });
  const roundTrip = deserializeProject(serializeProject(project)).project.settings;
  assert.equal(roundTrip.bpm, imported.bpm);
  assert.deepEqual(roundTrip.tempoMap, imported.tempoMap);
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

console.log("test-midi-tempo-import: ok");
