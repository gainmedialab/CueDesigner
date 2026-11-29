import type { ProjectSettings, TempoCurve, TempoEvent } from "./types.js";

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
  const safeBpm = Math.max(1, bpm > 0 && Number.isFinite(bpm) ? bpm : 120);
  return (60 / safeBpm) * (4 / den);
}

/** Normalize curve; unknown / missing → jump. */
export function normalizeTempoCurve(
  curve: TempoCurve | string | undefined | null,
): TempoCurve {
  return curve === "ramp" ? "ramp" : "jump";
}

function copyEvent(ev: TempoEvent): TempoEvent {
  const out: TempoEvent = { tAbs: ev.tAbs, bpm: ev.bpm };
  if (normalizeTempoCurve(ev.curve) === "ramp") out.curve = "ramp";
  return out;
}

/**
 * Sanitize / sort tempo events. Always returns ≥1 event.
 * Dedupes by tAbs (last write wins); clamps BPM; drops non-finite times.
 * Preserves `curve` (default jump omitted from stored shape when jump).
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
  const byT = new Map<number, { bpm: number; curve: TempoCurve }>();
  if (Array.isArray(events)) {
    for (const ev of events) {
      if (!ev || typeof ev !== "object") continue;
      const tAbs = Number(ev.tAbs);
      const bpm = Number(ev.bpm);
      if (!Number.isFinite(tAbs) || tAbs < 0) continue;
      if (!Number.isFinite(bpm) || bpm <= 0) continue;
      // Quantize tAbs lightly so float noise does not spawn duplicates
      const key = Math.round(tAbs * 1e6) / 1e6;
      byT.set(key, {
        bpm: clampBpmLocal(bpm),
        curve: normalizeTempoCurve(ev.curve),
      });
    }
  }
  if (byT.size === 0) {
    return [{ tAbs: origin, bpm: bpm0 }];
  }
  const sorted = [...byT.entries()]
    .map(([tAbs, { bpm, curve }]) => {
      const e: TempoEvent = { tAbs, bpm };
      if (curve === "ramp") e.curve = "ramp";
      return e;
    })
    .sort((a, b) => a.tAbs - b.tAbs);

  // Ensure coverage from the downbeat: if the first event is after origin,
  // prepend an event at origin using fallback (or first) BPM so early music
  // still has a defined tempo.
  const first = sorted[0]!;
  if (first.tAbs > origin + 1e-9) {
    sorted.unshift({ tAbs: origin, bpm: bpm0 });
  } else if (Math.abs(first.tAbs - origin) <= 1e-9) {
    // Snap first event exactly onto origin for stable math
    const snapped: TempoEvent = { tAbs: origin, bpm: first.bpm };
    if (normalizeTempoCurve(first.curve) === "ramp") snapped.curve = "ramp";
    sorted[0] = snapped;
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

/** Index of the map segment covering tAbs (last event with tAbs ≤ t). */
function segmentIndexAt(map: readonly TempoEvent[], tAbs: number): number {
  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= tAbs + 1e-9) i = k;
    else break;
  }
  return i;
}

/**
 * BPM active at absolute time tAbs.
 * Jump segments hold; ramp segments linearly interpolate toward the next point.
 */
export function bpmAt(tAbs: number, settings: TempoMapSettings): number {
  const map = tempoMapFromSettings(settings);
  const t = Number.isFinite(tAbs) ? tAbs : 0;
  const i = segmentIndexAt(map, t);
  const cur = map[i]!;
  const next = map[i + 1];
  if (
    next &&
    normalizeTempoCurve(cur.curve) === "ramp" &&
    next.tAbs > cur.tAbs + 1e-12
  ) {
    const frac = Math.max(
      0,
      Math.min(1, (t - cur.tAbs) / (next.tAbs - cur.tAbs)),
    );
    return cur.bpm + (next.bpm - cur.bpm) * frac;
  }
  return cur.bpm;
}

/**
 * Notated beats spanned by [t0, t1] under segment starting at `cur`
 * (optionally ramping to `next`).
 */
function beatsInInterval(
  t0: number,
  t1: number,
  cur: TempoEvent,
  next: TempoEvent | undefined,
  sig: [number, number],
): number {
  const dt = t1 - t0;
  if (!(dt > 0)) return 0;
  if (
    next &&
    normalizeTempoCurve(cur.curve) === "ramp" &&
    next.tAbs > cur.tAbs + 1e-12
  ) {
    // Linear BPM: ∫ bpm dt = mean(bpm at endpoints of this sub-interval) * dt
    const span = next.tAbs - cur.tAbs;
    const bpmA = cur.bpm + ((next.bpm - cur.bpm) * (t0 - cur.tAbs)) / span;
    const bpmB = cur.bpm + ((next.bpm - cur.bpm) * (t1 - cur.tAbs)) / span;
    const mean = (bpmA + bpmB) / 2;
    return dt / beatSec(mean, sig);
  }
  return dt / beatSec(cur.bpm, sig);
}

/**
 * Advance `remaining` beats from tCursor inside the segment [cur → next].
 * Returns absolute time and leftover beats (0 when fully consumed).
 */
function advanceBeatsInSegment(
  tCursor: number,
  remaining: number,
  cur: TempoEvent,
  next: TempoEvent | undefined,
  sig: [number, number],
): { t: number; remaining: number } {
  const nextT =
    next && Number.isFinite(next.tAbs)
      ? next.tAbs
      : Number.POSITIVE_INFINITY;
  if (!(nextT > tCursor)) {
    return { t: tCursor, remaining };
  }

  const isRamp =
    next &&
    normalizeTempoCurve(cur.curve) === "ramp" &&
    next.tAbs > cur.tAbs + 1e-12;

  if (!isRamp || !next) {
    const step = beatSec(cur.bpm, sig);
    if (!(step > 0)) return { t: tCursor, remaining: 0 };
    const maxBeats =
      Number.isFinite(nextT) && nextT > tCursor
        ? (nextT - tCursor) / step
        : Number.POSITIVE_INFINITY;
    if (remaining <= maxBeats + 1e-12) {
      return { t: tCursor + remaining * step, remaining: 0 };
    }
    return { t: nextT, remaining: remaining - maxBeats };
  }

  // Ramp: solve k*(bpm0*dt + slope/2*dt^2) = remaining
  const den = sig[1] > 0 ? sig[1] : 4;
  const k = den / 240; // beats per (BPM·second)
  const span = next.tAbs - cur.tAbs;
  const slope = (next.bpm - cur.bpm) / span;
  const bpm0 = cur.bpm + ((next.bpm - cur.bpm) * (tCursor - cur.tAbs)) / span;
  const maxDt = nextT - tCursor;
  const maxBeats = beatsInInterval(tCursor, nextT, cur, next, sig);

  if (remaining >= maxBeats - 1e-12) {
    return { t: nextT, remaining: Math.max(0, remaining - maxBeats) };
  }

  // Constant-BPM degenerate
  if (Math.abs(slope) < 1e-12) {
    const step = beatSec(bpm0, sig);
    if (!(step > 0)) return { t: tCursor, remaining: 0 };
    return { t: tCursor + remaining * step, remaining: 0 };
  }

  // a dt^2 + b dt - remaining = 0 with a = k*slope/2, b = k*bpm0
  const a = (k * slope) / 2;
  const b = k * bpm0;
  const disc = b * b + 4 * a * remaining;
  if (!(disc >= 0)) {
    // Numerical fallback: clamp into segment
    return { t: Math.min(nextT, tCursor + maxDt), remaining: 0 };
  }
  const dt = (-b + Math.sqrt(disc)) / (2 * a);
  if (!Number.isFinite(dt) || dt < 0) {
    // Wrong root / pathological — linear fallback with mean BPM
    const mean = bpm0 + (slope * Math.min(maxDt, remaining / (k * Math.max(1, bpm0)))) / 2;
    const step = beatSec(Math.max(1, mean), sig);
    return { t: Math.min(nextT, tCursor + remaining * step), remaining: 0 };
  }
  return { t: Math.min(nextT, tCursor + dt), remaining: 0 };
}

/**
 * Cumulative notated beats from downbeat → tAbs.
 * Beat unit follows the time-signature denominator (same as grid.ts).
 * Jump and ramp segments both supported.
 */
export function absoluteToBeats(
  tAbs: number,
  settings: TempoMapSettings,
): number {
  const origin = settings.downbeatOffsetSec || 0;
  if (!(tAbs > origin)) return 0;
  const map = tempoMapFromSettings(settings);
  const sig = settings.timeSignature;

  let i = segmentIndexAt(map, origin);
  let beats = 0;
  let tCursor = origin;
  while (tCursor < tAbs - 1e-12) {
    const cur = map[i]!;
    const next = map[i + 1];
    const nextT = next ? next.tAbs : Number.POSITIVE_INFINITY;
    const segmentEnd = Math.min(tAbs, nextT);
    beats += beatsInInterval(tCursor, segmentEnd, cur, next, sig);
    tCursor = segmentEnd;
    if (next && tCursor >= next.tAbs - 1e-12) {
      i += 1;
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

  let i = segmentIndexAt(map, origin);
  let remaining = beats;
  let tCursor = origin;
  for (let guard = 0; guard < map.length + 4 && remaining > 1e-12; guard++) {
    const cur = map[i]!;
    const next = i + 1 < map.length ? map[i + 1] : undefined;
    const advanced = advanceBeatsInSegment(tCursor, remaining, cur, next, sig);
    tCursor = advanced.t;
    remaining = advanced.remaining;
    if (remaining <= 1e-12) {
      return Math.max(0, tCursor);
    }
    if (next && tCursor >= next.tAbs - 1e-12) {
      i += 1;
      if (i >= map.length) {
        // Past last event — continue at final BPM forever
        i = map.length - 1;
        const step = beatSec(map[i]!.bpm, sig);
        return Math.max(0, tCursor + remaining * step);
      }
    } else if (!next) {
      const step = beatSec(cur.bpm, sig);
      return Math.max(0, tCursor + remaining * step);
    } else {
      break;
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
 * When replacing, preserves existing curve unless `curve` is passed.
 */
export function upsertTempoEvent(
  settings: TempoMapSettings,
  tAbs: number,
  bpm: number,
  curve?: TempoCurve,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const t = Math.max(0, Number.isFinite(tAbs) ? tAbs : 0);
  const map = tempoMapFromSettings(settings).map(copyEvent);
  const clamped = clampBpmLocal(bpm);
  // Replace nearest existing within 1 ms, else insert
  const existing = map.findIndex((e) => Math.abs(e.tAbs - t) < 0.001);
  if (existing >= 0) {
    const prev = map[existing]!;
    const nextCurve =
      curve != null
        ? normalizeTempoCurve(curve)
        : normalizeTempoCurve(prev.curve);
    const ev: TempoEvent = { tAbs: prev.tAbs, bpm: clamped };
    if (nextCurve === "ramp") ev.curve = "ramp";
    map[existing] = ev;
  } else {
    const ev: TempoEvent = { tAbs: t, bpm: clamped };
    if (normalizeTempoCurve(curve) === "ramp") ev.curve = "ramp";
    map.push(ev);
  }
  const tempoMap = normalizeTempoMap(map, clamped, origin);
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

/** Set outgoing curve on the event at index (jump | ramp). */
export function setTempoEventCurve(
  settings: TempoMapSettings,
  index: number,
  curve: TempoCurve,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const map = tempoMapFromSettings(settings).map(copyEvent);
  if (index < 0 || index >= map.length) {
    return { tempoMap: map, bpm: map[0]?.bpm ?? clampBpmLocal(settings.bpm) };
  }
  const ev: TempoEvent = { tAbs: map[index]!.tAbs, bpm: map[index]!.bpm };
  if (normalizeTempoCurve(curve) === "ramp") ev.curve = "ramp";
  map[index] = ev;
  const tempoMap = normalizeTempoMap(map, settings.bpm, origin);
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

/** Remove a tempo event by index. Keeps ≥1 event. */
export function removeTempoEventAt(
  settings: TempoMapSettings,
  index: number,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const map = tempoMapFromSettings(settings).map(copyEvent);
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
  const map = tempoMapFromSettings(settings).map(copyEvent);
  // Update the event that covers the origin (last with tAbs <= origin)
  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= origin + 1e-9) i = k;
    else break;
  }
  const prev = map[i]!;
  const ev: TempoEvent = { tAbs: prev.tAbs, bpm: clamped };
  if (normalizeTempoCurve(prev.curve) === "ramp") ev.curve = "ramp";
  map[i] = ev;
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
  const map = tempoMapFromSettings(settings).map(copyEvent);
  if (map.length === 0) {
    return [{ tAbs: origin, bpm: clampBpmLocal(settings.bpm) }];
  }
  // Move first event to new origin; drop any events that would land before it
  const first: TempoEvent = { tAbs: origin, bpm: map[0]!.bpm };
  if (normalizeTempoCurve(map[0]!.curve) === "ramp") first.curve = "ramp";
  const rest = map.slice(1).filter((e) => e.tAbs > origin + 1e-9);
  return normalizeTempoMap([first, ...rest], first.bpm, origin);
}
