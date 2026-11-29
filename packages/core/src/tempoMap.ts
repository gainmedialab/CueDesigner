import type { ProjectSettings, TempoEvent } from "./types.js";

/** Settings fields the tempo map reads (`tempoMap` optional for legacy partials). */
export type TempoMapSettings = Pick<
  ProjectSettings,
  "bpm" | "timeSignature" | "downbeatOffsetSec"
> & { tempoMap?: TempoEvent[] };

/** Local clamp (avoids circular import with project.ts). */
function clampBpmLocal(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.max(20, Math.min(400, Math.round(bpm)));
}

/** Local beat duration (avoids circular import with grid.ts). */
function beatSec(bpm: number, timeSignature: [number, number]): number {
  const den = timeSignature[1] > 0 ? timeSignature[1] : 4;
  const safeBpm = Math.max(1, Math.round(bpm > 0 && Number.isFinite(bpm) ? bpm : 120));
  return (60 / safeBpm) * (4 / den);
}

/**
 * Sanitize / sort tempo events. Always returns ≥1 event.
 * Dedupes by tAbs (last write wins); clamps BPM; drops non-finite times.
 */
export function normalizeTempoMap(
  events: readonly TempoEvent[] | undefined | null,
  fallbackBpm: number,
  downbeatOffsetSec = 0,
): TempoEvent[] {
  const bpm0 = clampBpmLocal(fallbackBpm);
  const origin = Number.isFinite(downbeatOffsetSec)
    ? Math.max(0, downbeatOffsetSec)
    : 0;
  const byT = new Map<number, number>();
  if (Array.isArray(events)) {
    for (const ev of events) {
      if (!ev || typeof ev !== "object") continue;
      const tAbs = Number(ev.tAbs);
      const bpm = Number(ev.bpm);
      if (!Number.isFinite(tAbs) || tAbs < 0) continue;
      if (!Number.isFinite(bpm) || bpm <= 0) continue;
      // Quantize tAbs lightly so float noise does not spawn duplicates
      const key = Math.round(tAbs * 1e6) / 1e6;
      byT.set(key, clampBpmLocal(bpm));
    }
  }
  if (byT.size === 0) {
    return [{ tAbs: origin, bpm: bpm0 }];
  }
  const sorted = [...byT.entries()]
    .map(([tAbs, bpm]) => ({ tAbs, bpm }))
    .sort((a, b) => a.tAbs - b.tAbs);

  // Ensure coverage from the downbeat: if the first event is after origin,
  // prepend an event at origin using fallback (or first) BPM so early music
  // still has a defined tempo.
  const first = sorted[0]!;
  if (first.tAbs > origin + 1e-9) {
    sorted.unshift({ tAbs: origin, bpm: bpm0 });
  } else if (Math.abs(first.tAbs - origin) <= 1e-9) {
    // Snap first event exactly onto origin for stable math
    sorted[0] = { tAbs: origin, bpm: first.bpm };
  }
  return sorted;
}

/** Effective map from project settings (synthesizes from bpm when empty). */
export function tempoMapFromSettings(settings: TempoMapSettings): TempoEvent[] {
  return normalizeTempoMap(
    settings.tempoMap,
    settings.bpm,
    settings.downbeatOffsetSec || 0,
  );
}

/** BPM active at absolute time tAbs (piecewise-constant, holds until next). */
export function bpmAt(tAbs: number, settings: TempoMapSettings): number {
  const map = tempoMapFromSettings(settings);
  const t = Number.isFinite(tAbs) ? tAbs : 0;
  let bpm = map[0]!.bpm;
  for (const ev of map) {
    if (ev.tAbs <= t + 1e-9) bpm = ev.bpm;
    else break;
  }
  return bpm;
}

/**
 * Cumulative notated beats from downbeat → tAbs.
 * Beat unit follows the time-signature denominator (same as grid.ts).
 */
export function absoluteToBeats(
  tAbs: number,
  settings: TempoMapSettings,
): number {
  const origin = settings.downbeatOffsetSec || 0;
  if (!(tAbs > origin)) return 0;
  const map = tempoMapFromSettings(settings);
  const sig = settings.timeSignature;

  // Index of the segment covering `origin` (last event with tAbs <= origin)
  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= origin + 1e-9) i = k;
    else break;
  }

  let beats = 0;
  let tCursor = origin;
  while (tCursor < tAbs - 1e-12) {
    const bpm = map[i]!.bpm;
    const step = beatSec(bpm, sig);
    if (!(step > 0)) break;
    const nextT =
      i + 1 < map.length ? map[i + 1]!.tAbs : Number.POSITIVE_INFINITY;
    const segmentEnd = Math.min(tAbs, nextT);
    if (segmentEnd > tCursor) {
      beats += (segmentEnd - tCursor) / step;
    }
    tCursor = segmentEnd;
    if (i + 1 < map.length && tCursor >= map[i + 1]!.tAbs - 1e-12) {
      i += 1;
    } else if (!(segmentEnd < tAbs)) {
      break;
    } else {
      break;
    }
  }
  return beats;
}

/** Inverse of absoluteToBeats: notated beats from downbeat → absolute seconds. */
export function beatsToAbsolute(
  beats: number,
  settings: TempoMapSettings,
): number {
  const origin = settings.downbeatOffsetSec || 0;
  if (!(beats > 0) || !Number.isFinite(beats)) return Math.max(0, origin);
  const map = tempoMapFromSettings(settings);
  const sig = settings.timeSignature;

  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= origin + 1e-9) i = k;
    else break;
  }

  let remaining = beats;
  let tCursor = origin;
  // Safety cap: avoid infinite loops on pathological maps
  for (let guard = 0; guard < map.length + 4 && remaining > 1e-12; guard++) {
    const bpm = map[i]!.bpm;
    const step = beatSec(bpm, sig);
    if (!(step > 0)) return Math.max(0, tCursor);
    const nextT =
      i + 1 < map.length ? map[i + 1]!.tAbs : Number.POSITIVE_INFINITY;
    const maxBeatsInSeg =
      Number.isFinite(nextT) && nextT > tCursor
        ? (nextT - tCursor) / step
        : Number.POSITIVE_INFINITY;
    if (remaining <= maxBeatsInSeg + 1e-12) {
      return Math.max(0, tCursor + remaining * step);
    }
    remaining -= maxBeatsInSeg;
    tCursor = nextT;
    i += 1;
    if (i >= map.length) {
      // Past last event — continue at final BPM forever
      i = map.length - 1;
      return Math.max(0, tCursor + remaining * beatSec(map[i]!.bpm, sig));
    }
  }
  return Math.max(0, tCursor);
}

/**
 * Grid step size in notated beats for the chosen resolution.
 * Independent of local BPM (seconds vary; beat fractions do not).
 */
export function gridStepBeats(
  settings: Pick<ProjectSettings, "timeSignature" | "gridResolution">,
): number {
  const [num, den] = settings.timeSignature;
  const safeNum = num > 0 ? num : 4;
  const safeDen = den > 0 ? den : 4;
  switch (settings.gridResolution) {
    case "bar":
      return safeNum;
    case "beat":
      return 1;
    case "1/4":
      return safeDen / 4;
    case "1/8":
      return safeDen / 8;
    case "1/16":
      return safeDen / 16;
    case "1/32":
      return safeDen / 32;
    default:
      return 1;
  }
}

/**
 * Insert or replace a tempo event at tAbs. Returns a new sorted map.
 * Also returns the primary bpm (first segment) for settings sync.
 */
export function upsertTempoEvent(
  settings: TempoMapSettings,
  tAbs: number,
  bpm: number,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const t = Math.max(0, Number.isFinite(tAbs) ? tAbs : 0);
  const map = tempoMapFromSettings(settings).map((e) => ({ ...e }));
  const clamped = clampBpmLocal(bpm);
  // Replace nearest existing within 1 ms, else insert
  const existing = map.findIndex((e) => Math.abs(e.tAbs - t) < 0.001);
  if (existing >= 0) {
    map[existing] = { tAbs: map[existing]!.tAbs, bpm: clamped };
  } else {
    map.push({ tAbs: t, bpm: clamped });
  }
  const tempoMap = normalizeTempoMap(map, clamped, origin);
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

/** Remove a tempo event by index. Keeps ≥1 event. */
export function removeTempoEventAt(
  settings: TempoMapSettings,
  index: number,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const map = tempoMapFromSettings(settings).map((e) => ({ ...e }));
  if (map.length <= 1 || index < 0 || index >= map.length) {
    return { tempoMap: map, bpm: map[0]?.bpm ?? clampBpmLocal(settings.bpm) };
  }
  map.splice(index, 1);
  const tempoMap = normalizeTempoMap(map, settings.bpm, origin);
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

/**
 * Keep primary bpm and map[0] in sync after a primary-BPM edit.
 * Updates the first map event's bpm (the segment covering the downbeat).
 */
export function syncTempoMapPrimaryBpm(
  settings: TempoMapSettings,
  bpm: number,
): TempoEvent[] {
  const origin = settings.downbeatOffsetSec || 0;
  const clamped = clampBpmLocal(bpm);
  const map = tempoMapFromSettings(settings).map((e) => ({ ...e }));
  // Update the event that covers the origin (last with tAbs <= origin)
  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= origin + 1e-9) i = k;
    else break;
  }
  map[i] = { tAbs: map[i]!.tAbs, bpm: clamped };
  return normalizeTempoMap(map, clamped, origin);
}

/**
 * When downbeat moves, rebase the first event onto the new origin if it was
 * previously anchored at the old origin (or is the only event).
 */
export function rebaseTempoMapDownbeat(
  settings: TempoMapSettings,
  newDownbeatSec: number,
): TempoEvent[] {
  const origin = Math.max(0, newDownbeatSec);
  const map = tempoMapFromSettings(settings).map((e) => ({ ...e }));
  if (map.length === 0) {
    return [{ tAbs: origin, bpm: clampBpmLocal(settings.bpm) }];
  }
  // Move first event to new origin; drop any events that would land before it
  map[0] = { tAbs: origin, bpm: map[0]!.bpm };
  const rest = map.slice(1).filter((e) => e.tAbs > origin + 1e-9);
  return normalizeTempoMap([map[0]!, ...rest], map[0]!.bpm, origin);
}
