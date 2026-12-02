import type { ProjectViewSettings, TempoCurve, TempoEvent } from "./types.js";

/**
 * Tempo map — Cubase-style events (jump pairs + ramps) over absolute seconds.
 *
 * Sections: normalize/migrate · bpmAt / beats↔absolute · mutate (upsert/curve/remove)
 */

/** Settings fields the tempo map reads (`tempoMap` optional for legacy partials). */
export type TempoMapSettings = Pick<
  ProjectViewSettings,
  "bpm" | "timeSignature" | "downbeatOffsetSec"
> & { tempoMap?: TempoEvent[]; tempoGeometry?: "cubase" };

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

const SAME_T_EPS = 1e-6;

/** True when two points share a timestamp (Cubase jump pair). */
export function isSameTempoTime(a: number, b: number): boolean {
  return Math.abs(a - b) <= SAME_T_EPS;
}

// ── Normalize / migrate ──────────────────────────────────────────────
/**
 * Cubase-style segment kind between consecutive points:
 * - same tAbs → jump
 * - different tAbs → ramp (degenerate same-BPM ramp = hold)
 */
export function tempoSegmentKind(
  cur: TempoEvent,
  next: TempoEvent | undefined,
): "jump" | "ramp" | "hold" {
  if (!next) return "hold";
  if (isSameTempoTime(cur.tAbs, next.tAbs)) return "jump";
  return "ramp";
}

/**
 * Legacy helper: derive display kind from geometry.
 * Kept so older UI/tests can still call normalizeTempoCurve while we migrate.
 * Prefer tempoSegmentKind(cur, next) for real segment shape.
 */
export function normalizeTempoCurve(
  curve: TempoCurve | string | undefined | null,
): TempoCurve {
  return curve === "ramp" ? "ramp" : "jump";
}

function copyEvent(ev: TempoEvent): TempoEvent {
  // Geometry owns jump/ramp now — strip legacy curve from the live model.
  return { tAbs: ev.tAbs, bpm: ev.bpm };
}

function quantizeTime(tAbs: number): number {
  return Math.round(Math.max(0, tAbs) * 1e6) / 1e6;
}

/**
 * Expand legacy jumps between different times into coincident pairs.
 * Legacy default (omitted curve) was jump; `curve:"ramp"` stays a time span.
 * Cubase geometry mode skips this — different timestamps already mean ramp.
 */
function migrateLegacyCurveEvents(
  events: readonly TempoEvent[],
  geometry: "cubase" | "legacy",
): TempoEvent[] {
  if (events.length === 0) return [];
  if (geometry === "cubase") {
    return events.map((ev) => ({
      tAbs: quantizeTime(ev.tAbs),
      bpm: clampBpmLocal(ev.bpm),
    }));
  }
  const out: TempoEvent[] = [];
  for (let i = 0; i < events.length; i += 1) {
    const cur = events[i]!;
    const next = events[i + 1];
    out.push({ tAbs: quantizeTime(cur.tAbs), bpm: clampBpmLocal(cur.bpm) });
    if (!next) continue;
    const sameT = isSameTempoTime(cur.tAbs, next.tAbs);
    const isLegacyJump = cur.curve !== "ramp";
    if (!sameT && isLegacyJump && cur.bpm !== clampBpmLocal(next.bpm)) {
      out.push({
        tAbs: quantizeTime(next.tAbs),
        bpm: clampBpmLocal(cur.bpm),
      });
    }
  }
  return out;
}

/**
 * Sanitize / sort tempo events. Always returns ≥1 event.
 * Allows coincident timestamps (Cubase jumps). Strips legacy `curve`.
 */
export function normalizeTempoMap(
  events: readonly TempoEvent[] | undefined | null,
  fallbackBpm: number,
  downbeatOffsetSec = 0,
  geometry: "cubase" | "legacy" = "legacy",
): TempoEvent[] {
  const bpm0 = clampBpmLocal(fallbackBpm);
  const origin = Number.isFinite(downbeatOffsetSec)
    ? Math.max(0, downbeatOffsetSec)
    : 0;

  const raw: TempoEvent[] = [];
  if (Array.isArray(events)) {
    for (const ev of events) {
      if (!ev || typeof ev !== "object") continue;
      const tAbs = Number(ev.tAbs);
      const bpm = Number(ev.bpm);
      if (!Number.isFinite(tAbs) || tAbs < 0) continue;
      if (!Number.isFinite(bpm) || bpm <= 0) continue;
      raw.push({
        tAbs: quantizeTime(tAbs),
        bpm: clampBpmLocal(bpm),
        ...(ev.curve === "ramp" || ev.curve === "jump"
          ? { curve: ev.curve }
          : {}),
      });
    }
  }

  // Preserve relative order for coincident timestamps (hold bpm, then jump bpm).
  const migrated = migrateLegacyCurveEvents(raw, geometry)
    .map(copyEvent)
    .map((ev, index) => ({ ev, index }))
    .sort((a, b) => a.ev.tAbs - b.ev.tAbs || a.index - b.index)
    .map(({ ev }) => ev);

  // Drop exact adjacent duplicates (same t + same bpm).
  const deduped: TempoEvent[] = [];
  for (const ev of migrated) {
    const prev = deduped[deduped.length - 1];
    if (prev && isSameTempoTime(prev.tAbs, ev.tAbs) && prev.bpm === ev.bpm) {
      continue;
    }
    deduped.push(ev);
  }

  if (deduped.length === 0) {
    return [{ tAbs: origin, bpm: bpm0 }];
  }

  const first = deduped[0]!;
  if (first.tAbs > origin + SAME_T_EPS) {
    deduped.unshift({ tAbs: origin, bpm: bpm0 });
  } else if (isSameTempoTime(first.tAbs, origin)) {
    deduped[0] = { tAbs: origin, bpm: first.bpm };
    // Keep any additional coincident points at origin (jump right at downbeat).
    for (let i = 1; i < deduped.length; i += 1) {
      if (!isSameTempoTime(deduped[i]!.tAbs, origin)) break;
      deduped[i] = { tAbs: origin, bpm: deduped[i]!.bpm };
    }
  }
  return deduped;
}

function geometryFromSettings(
  _settings: TempoMapSettings,
): "cubase" | "legacy" {
  // Runtime math always uses Cubase geometry. Legacy curve→pair migration
  // happens once on project load in persist.ts, which then stamps tempoGeometry.
  return "cubase";
}

/** Effective map from project settings (synthesizes from bpm when empty). */
export function tempoMapFromSettings(settings: TempoMapSettings): TempoEvent[] {
  return normalizeTempoMap(
    settings.tempoMap,
    settings.bpm,
    settings.downbeatOffsetSec || 0,
    geometryFromSettings(settings),
  );
}

// ── Query: bpmAt + beats ↔ absolute (tempo-map aware) ────────────────
/** Index of the map segment covering tAbs (last event with tAbs ≤ t). */
function segmentIndexAt(map: readonly TempoEvent[], tAbs: number): number {
  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= tAbs + SAME_T_EPS) i = k;
    else break;
  }
  return i;
}

/**
 * BPM active at absolute time tAbs.
 * Different timestamps → linear ramp; coincident timestamps → jump.
 */
export function bpmAt(tAbs: number, settings: TempoMapSettings): number {
  const map = tempoMapFromSettings(settings);
  const t = Number.isFinite(tAbs) ? tAbs : 0;
  const i = segmentIndexAt(map, t);
  const cur = map[i]!;
  const next = map[i + 1];
  const kind = tempoSegmentKind(cur, next);
  if (kind === "ramp" && next) {
    const span = next.tAbs - cur.tAbs;
    if (span > SAME_T_EPS) {
      const frac = Math.max(0, Math.min(1, (t - cur.tAbs) / span));
      return cur.bpm + (next.bpm - cur.bpm) * frac;
    }
  }
  // Jump pair or hold: once we're at/after this index, use this point's BPM
  // (for a jump pair at the same t, segmentIndexAt lands on the later point).
  return cur.bpm;
}

/**
 * Notated beats spanned by [t0, t1] under segment starting at `cur`.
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
  const kind = tempoSegmentKind(cur, next);
  if (kind === "ramp" && next && next.tAbs > cur.tAbs + SAME_T_EPS) {
    const span = next.tAbs - cur.tAbs;
    const bpmA = cur.bpm + ((next.bpm - cur.bpm) * (t0 - cur.tAbs)) / span;
    const bpmB = cur.bpm + ((next.bpm - cur.bpm) * (t1 - cur.tAbs)) / span;
    const mean = (bpmA + bpmB) / 2;
    return dt / beatSec(mean, sig);
  }
  // Jump (zero span) or hold uses constant BPM at `cur`
  return dt / beatSec(cur.bpm, sig);
}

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
  if (!(nextT > tCursor + SAME_T_EPS) && next) {
    // Coincident jump — consume no time, move to next point
    return { t: nextT, remaining };
  }
  if (!(nextT > tCursor)) {
    return { t: tCursor, remaining };
  }

  const kind = tempoSegmentKind(cur, next);
  const isRamp = kind === "ramp" && next && next.tAbs > cur.tAbs + SAME_T_EPS;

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

  const den = sig[1] > 0 ? sig[1] : 4;
  const k = den / 240;
  const span = next.tAbs - cur.tAbs;
  const slope = (next.bpm - cur.bpm) / span;
  const bpm0 = cur.bpm + ((next.bpm - cur.bpm) * (tCursor - cur.tAbs)) / span;
  const maxDt = nextT - tCursor;
  const maxBeats = beatsInInterval(tCursor, nextT, cur, next, sig);

  if (remaining >= maxBeats - 1e-12) {
    return { t: nextT, remaining: Math.max(0, remaining - maxBeats) };
  }

  if (Math.abs(slope) < 1e-12) {
    const step = beatSec(bpm0, sig);
    if (!(step > 0)) return { t: tCursor, remaining: 0 };
    return { t: tCursor + remaining * step, remaining: 0 };
  }

  const a = (k * slope) / 2;
  const b = k * bpm0;
  const disc = b * b + 4 * a * remaining;
  if (!(disc >= 0)) {
    return { t: Math.min(nextT, tCursor + maxDt), remaining: 0 };
  }
  const dt = (-b + Math.sqrt(disc)) / (2 * a);
  if (!Number.isFinite(dt) || dt < 0) {
    const mean =
      bpm0 +
      (slope * Math.min(maxDt, remaining / (k * Math.max(1, bpm0)))) / 2;
    const step = beatSec(Math.max(1, mean), sig);
    return { t: Math.min(nextT, tCursor + remaining * step), remaining: 0 };
  }
  return { t: Math.min(nextT, tCursor + dt), remaining: 0 };
}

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
    if (next && isSameTempoTime(cur.tAbs, next.tAbs)) {
      // Zero-duration jump — advance index only
      i += 1;
      continue;
    }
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
  for (let guard = 0; guard < map.length + 8 && remaining > 1e-12; guard++) {
    const cur = map[i]!;
    const next = i + 1 < map.length ? map[i + 1] : undefined;
    if (next && isSameTempoTime(cur.tAbs, next.tAbs)) {
      i += 1;
      continue;
    }
    const advanced = advanceBeatsInSegment(tCursor, remaining, cur, next, sig);
    tCursor = advanced.t;
    remaining = advanced.remaining;
    if (remaining <= 1e-12) {
      return Math.max(0, tCursor);
    }
    if (next && tCursor >= next.tAbs - 1e-12) {
      i += 1;
      if (i >= map.length) {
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

export function gridStepBeats(
  settings: Pick<ProjectViewSettings, "timeSignature" | "gridResolution">,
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
 * Insert or replace a tempo point. Geometry owns jump/ramp:
 * - new unique tAbs → ramp to/from neighbors
 * - upsert on existing tAbs replaces that point's BPM
 * Optional `curve` is accepted for API compat and converted to geometry:
 * - ramp: single point at tAbs
 * - jump: coincident pair (prevBpm@t, newBpm@t) when possible
 */
// ── Mutate: upsert / curve / remove / rebase ─────────────────────────
function editableMap(settings: TempoMapSettings): TempoEvent[] {
  // Runtime edits always use Cubase geometry. Legacy migration happens on load.
  return normalizeTempoMap(
    settings.tempoMap,
    settings.bpm,
    settings.downbeatOffsetSec || 0,
    "cubase",
  ).map(copyEvent);
}

export function upsertTempoEvent(
  settings: TempoMapSettings,
  tAbs: number,
  bpm: number,
  curve?: TempoCurve,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const t = quantizeTime(Math.max(0, Number.isFinite(tAbs) ? tAbs : 0));
  const map = editableMap(settings);
  const clamped = clampBpmLocal(bpm);

  if (curve === "jump") {
    // Find BPM active just before t, then write coincident jump pair at t.
    const before = [...map].reverse().find((e) => e.tAbs < t - SAME_T_EPS);
    const holdBpm = before?.bpm ?? map[0]?.bpm ?? clamped;
    const withoutAtT = map.filter((e) => !isSameTempoTime(e.tAbs, t));
    if (holdBpm === clamped) {
      withoutAtT.push({ tAbs: t, bpm: clamped });
    } else {
      withoutAtT.push({ tAbs: t, bpm: holdBpm }, { tAbs: t, bpm: clamped });
    }
    const tempoMap = normalizeTempoMap(
      withoutAtT,
      clamped,
      origin,
      "cubase",
    );
    return { tempoMap, bpm: tempoMap[0]!.bpm };
  }

  // Default / ramp: single point at t (replace all coincident points at t).
  const withoutAtT = map.filter((e) => !isSameTempoTime(e.tAbs, t));
  withoutAtT.push({ tAbs: t, bpm: clamped });
  const tempoMap = normalizeTempoMap(withoutAtT, clamped, origin, "cubase");
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

/**
 * Convert the outgoing segment from `index` between jump and ramp geometry.
 * - ramp: ensure next point is at a different tAbs (collapse coincident pair)
 * - jump: ensure a coincident pair at next.tAbs (hold bpm then new bpm)
 */
export function setTempoEventCurve(
  settings: TempoMapSettings,
  index: number,
  curve: TempoCurve,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const map = editableMap(settings);
  if (index < 0 || index >= map.length - 1) {
    return { tempoMap: map, bpm: map[0]?.bpm ?? clampBpmLocal(settings.bpm) };
  }
  const cur = map[index]!;
  const next = map[index + 1]!;
  const want = normalizeTempoCurve(curve);

  if (want === "ramp") {
    // Collapse jump pair at next.t into a single ramp endpoint with next.bpm
    if (isSameTempoTime(cur.tAbs, next.tAbs)) {
      // Cur is the hold bpm of a jump pair — remove cur, keep next
      map.splice(index, 1);
    } else if (
      index + 2 < map.length &&
      isSameTempoTime(next.tAbs, map[index + 2]!.tAbs)
    ) {
      // cur → (next hold) → (next new): drop the hold duplicate
      map.splice(index + 1, 1);
    }
  } else {
    // jump: different times → insert hold bpm at next.t before next
    if (!isSameTempoTime(cur.tAbs, next.tAbs) && cur.bpm !== next.bpm) {
      // Avoid double-inserting if already a jump pair
      const alreadyJump =
        index + 2 < map.length &&
        isSameTempoTime(next.tAbs, map[index + 2]!.tAbs) &&
        map[index + 1]!.bpm === cur.bpm;
      if (!alreadyJump) {
        map.splice(index + 1, 0, { tAbs: next.tAbs, bpm: cur.bpm });
      }
    }
  }

  const tempoMap = normalizeTempoMap(map, settings.bpm, origin, "cubase");
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

export function removeTempoEventAt(
  settings: TempoMapSettings,
  index: number,
): { tempoMap: TempoEvent[]; bpm: number } {
  const origin = settings.downbeatOffsetSec || 0;
  const map = editableMap(settings);
  if (map.length <= 1 || index < 0 || index >= map.length) {
    return { tempoMap: map, bpm: map[0]?.bpm ?? clampBpmLocal(settings.bpm) };
  }
  map.splice(index, 1);
  const tempoMap = normalizeTempoMap(map, settings.bpm, origin, "cubase");
  return { tempoMap, bpm: tempoMap[0]!.bpm };
}

export function syncTempoMapPrimaryBpm(
  settings: TempoMapSettings,
  bpm: number,
): TempoEvent[] {
  const origin = settings.downbeatOffsetSec || 0;
  const clamped = clampBpmLocal(bpm);
  const map = tempoMapFromSettings(settings).map(copyEvent);
  let i = 0;
  for (let k = 0; k < map.length; k++) {
    if (map[k]!.tAbs <= origin + SAME_T_EPS) i = k;
    else break;
  }
  map[i] = { tAbs: map[i]!.tAbs, bpm: clamped };
  return normalizeTempoMap(
    map,
    clamped,
    origin,
    geometryFromSettings(settings),
  );
}

export function rebaseTempoMapDownbeat(
  settings: TempoMapSettings,
  newDownbeatSec: number,
): TempoEvent[] {
  const origin = Math.max(0, newDownbeatSec);
  const map = tempoMapFromSettings(settings).map(copyEvent);
  if (map.length === 0) {
    return [{ tAbs: origin, bpm: clampBpmLocal(settings.bpm) }];
  }
  const oldOrigin = map[0]!.tAbs;
  // Shift only the leading coincident group onto the new origin; keep relative
  // offsets for later points by preserving absolute times except the first group.
  const firstBpm = map[0]!.bpm;
  let i = 0;
  while (i < map.length && isSameTempoTime(map[i]!.tAbs, oldOrigin)) i += 1;
  const head = map.slice(0, Math.max(1, i)).map((e) => ({
    tAbs: origin,
    bpm: e.bpm,
  }));
  // Ensure first head bpm stays firstBpm
  head[0] = { tAbs: origin, bpm: firstBpm };
  const rest = map.slice(Math.max(1, i)).filter((e) => e.tAbs > origin + SAME_T_EPS);
  return normalizeTempoMap(
    [...head, ...rest],
    firstBpm,
    origin,
    geometryFromSettings(settings),
  );
}
