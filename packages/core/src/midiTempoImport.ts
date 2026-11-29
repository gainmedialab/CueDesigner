import { parseMidi, type MidiData } from "midi-file";

import type { TempoEvent } from "./types.js";
import { normalizeTempoMap } from "./tempoMap.js";

type RawTempoPoint = {
  tick: number;
  tRelSec: number;
  bpmExact: number;
};

export interface MidiTempoImportOptions {
  /** Absolute anchor for MIDI tick 0 — usually the project's current downbeat. */
  anchorSec?: number;
  /** Tempo to assume before the first explicit setTempo event. MIDI default = 120. */
  fallbackBpm?: number;
  /** Collapse dense linear point-runs into Cubase ramps (different timestamps). */
  collapseRamps?: boolean;
}

export interface MidiTempoImportResult {
  tempoMap: TempoEvent[];
  bpm: number;
  sourceEventCount: number;
  importedEventCount: number;
  rampCount: number;
  jumpCount: number;
  ticksPerBeat: number;
  usedFallbackAtStart: boolean;
}

const MIDI_DEFAULT_US_PER_BEAT = 500_000;

function clampBpmLocal(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.max(20, Math.min(400, Math.round(bpm)));
}

function microsecondsPerBeatToBpm(usPerBeat: number): number {
  return 60_000_000 / usPerBeat;
}

function ticksToSeconds(
  deltaTicks: number,
  usPerBeat: number,
  ticksPerBeat: number,
): number {
  return (deltaTicks * usPerBeat) / ticksPerBeat / 1_000_000;
}

function collectRawTempoPoints(
  midi: MidiData,
  ticksPerBeat: number,
): RawTempoPoint[] {
  const tempoEvents: Array<{ tick: number; order: number; bpmExact: number }> =
    [];
  let order = 0;
  for (const track of midi.tracks) {
    let tick = 0;
    for (const event of track) {
      tick += Math.max(0, Number(event.deltaTime) || 0);
      if (event.type !== "setTempo") continue;
      const usPerBeat = Number(event.microsecondsPerBeat);
      if (!(usPerBeat > 0) || !Number.isFinite(usPerBeat)) continue;
      tempoEvents.push({
        tick,
        order: order++,
        bpmExact: microsecondsPerBeatToBpm(usPerBeat),
      });
    }
  }
  if (tempoEvents.length === 0) {
    throw new Error("MIDI file has no tempo meta events.");
  }
  tempoEvents.sort((a, b) => a.tick - b.tick || a.order - b.order);

  const deduped = new Map<number, number>();
  for (const event of tempoEvents) deduped.set(event.tick, event.bpmExact);

  let prevTick = 0;
  let usPerBeat = MIDI_DEFAULT_US_PER_BEAT;
  let elapsedSec = 0;
  const out: RawTempoPoint[] = [];
  for (const [tick, bpmExact] of deduped.entries()) {
    elapsedSec += ticksToSeconds(tick - prevTick, usPerBeat, ticksPerBeat);
    out.push({ tick, tRelSec: elapsedSec, bpmExact });
    prevTick = tick;
    usPerBeat = 60_000_000 / bpmExact;
  }
  return out;
}

function approxLinearRamp(
  points: readonly RawTempoPoint[],
  start: number,
  end: number,
): boolean {
  if (end - start < 2) return false;
  const first = points[start]!;
  const last = points[end]!;
  const dt = last.tRelSec - first.tRelSec;
  if (!(dt > 1e-9)) return false;
  const dbpm = last.bpmExact - first.bpmExact;
  if (Math.abs(dbpm) < 0.5) return false;
  const dir = Math.sign(dbpm);
  for (let i = start + 1; i < end; i += 1) {
    const prev = points[i - 1]!;
    const cur = points[i]!;
    if (!(cur.tRelSec > prev.tRelSec + 1e-9)) return false;
    const localDir = Math.sign(cur.bpmExact - prev.bpmExact);
    if (localDir !== 0 && localDir !== dir) return false;
    const frac = (cur.tRelSec - first.tRelSec) / dt;
    const expected = first.bpmExact + dbpm * frac;
    if (Math.abs(cur.bpmExact - expected) > 0.75) return false;
  }
  return true;
}

/**
 * Convert raw MIDI tempo points into Cubase geometry:
 * - linear dense runs → two points at different times (ramp)
 * - abrupt changes → coincident pair at the change time (jump)
 */
function toCubaseGeometry(
  points: readonly RawTempoPoint[],
  collapseRamps: boolean,
): TempoEvent[] {
  if (points.length === 0) return [];
  if (!collapseRamps) {
    // Every MIDI setTempo is an instantaneous jump at its timestamp.
    const out: TempoEvent[] = [
      {
        tAbs: points[0]!.tRelSec,
        bpm: clampBpmLocal(points[0]!.bpmExact),
      },
    ];
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1]!;
      const cur = points[i]!;
      const prevBpm = clampBpmLocal(prev.bpmExact);
      const curBpm = clampBpmLocal(cur.bpmExact);
      if (Math.abs(cur.tRelSec - prev.tRelSec) <= 1e-9) {
        out.push({ tAbs: cur.tRelSec, bpm: curBpm });
        continue;
      }
      if (prevBpm === curBpm) {
        out.push({ tAbs: cur.tRelSec, bpm: curBpm });
        continue;
      }
      out.push({ tAbs: cur.tRelSec, bpm: prevBpm }, { tAbs: cur.tRelSec, bpm: curBpm });
    }
    return out;
  }

  const out: TempoEvent[] = [];
  let i = 0;
  while (i < points.length) {
    let bestEnd = -1;
    for (let end = i + 2; end < points.length; end += 1) {
      if (!approxLinearRamp(points, i, end)) continue;
      bestEnd = end;
    }
    const point = points[i]!;
    if (bestEnd >= i + 2) {
      // Ramp: different timestamps, start + end only
      const end = points[bestEnd]!;
      if (out.length === 0) {
        out.push({
          tAbs: point.tRelSec,
          bpm: clampBpmLocal(point.bpmExact),
        });
      } else {
        const last = out[out.length - 1]!;
        if (
          Math.abs(last.tAbs - point.tRelSec) > 1e-9 ||
          last.bpm !== clampBpmLocal(point.bpmExact)
        ) {
          // If last point isn't this ramp start, add it
          out.push({
            tAbs: point.tRelSec,
            bpm: clampBpmLocal(point.bpmExact),
          });
        }
      }
      out.push({
        tAbs: end.tRelSec,
        bpm: clampBpmLocal(end.bpmExact),
      });
      i = bestEnd;
      continue;
    }

    // Single / jump step
    if (out.length === 0) {
      out.push({
        tAbs: point.tRelSec,
        bpm: clampBpmLocal(point.bpmExact),
      });
      i += 1;
      continue;
    }

    const prevOut = out[out.length - 1]!;
    const bpm = clampBpmLocal(point.bpmExact);
    if (Math.abs(prevOut.tAbs - point.tRelSec) <= 1e-9) {
      out.push({ tAbs: point.tRelSec, bpm });
    } else if (prevOut.bpm === bpm) {
      out.push({ tAbs: point.tRelSec, bpm });
    } else {
      // Abrupt change at a new time → Cubase jump pair
      out.push(
        { tAbs: point.tRelSec, bpm: prevOut.bpm },
        { tAbs: point.tRelSec, bpm },
      );
    }
    i += 1;
  }
  return out;
}

function countGeometry(map: readonly TempoEvent[]): {
  rampCount: number;
  jumpCount: number;
} {
  let rampCount = 0;
  let jumpCount = 0;
  for (let i = 0; i < map.length - 1; i += 1) {
    const a = map[i]!;
    const b = map[i + 1]!;
    if (Math.abs(a.tAbs - b.tAbs) <= 1e-6) jumpCount += 1;
    else if (a.bpm !== b.bpm) rampCount += 1;
  }
  return { rampCount, jumpCount };
}

export function importTempoMapFromMidi(
  bytes: ArrayBuffer | Uint8Array | ArrayLike<number>,
  options: MidiTempoImportOptions = {},
): MidiTempoImportResult {
  const midi = parseMidi(
    bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
  );
  const ticksPerBeat = Number(midi.header.ticksPerBeat);
  if (!(ticksPerBeat > 0) || !Number.isFinite(ticksPerBeat)) {
    throw new Error(
      "Unsupported MIDI time division: SMPTE tempo maps are not supported.",
    );
  }
  const rawPoints = collectRawTempoPoints(midi, ticksPerBeat);
  const anchorSec = Math.max(0, Number(options.anchorSec) || 0);
  const fallbackBpm = clampBpmLocal(options.fallbackBpm ?? 120);
  const collapseRamps = options.collapseRamps !== false;
  const imported = toCubaseGeometry(rawPoints, collapseRamps);
  const anchored = imported.map((event) => ({
    ...event,
    tAbs: Math.round((anchorSec + event.tAbs) * 1e6) / 1e6,
  }));
  const tempoMap = normalizeTempoMap(
    anchored,
    fallbackBpm,
    anchorSec,
    "cubase",
  );
  const { rampCount, jumpCount } = countGeometry(tempoMap);
  return {
    tempoMap,
    bpm: tempoMap[0]!.bpm,
    sourceEventCount: rawPoints.length,
    importedEventCount: tempoMap.length,
    rampCount,
    jumpCount,
    ticksPerBeat,
    usedFallbackAtStart: rawPoints[0]!.tick > 0,
  };
}
