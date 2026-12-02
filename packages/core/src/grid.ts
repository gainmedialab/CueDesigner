import type { GridResolution, ProjectViewSettings } from "./types.js";
import {
  absoluteToBeats,
  beatsToAbsolute,
  bpmAt,
  gridStepBeats,
} from "./tempoMap.js";

/**
 * Musical grid + ruler marks. Snap / grid lines honor the tempo map when present.
 * Absolute ruler uses "nice" second intervals; musical ruler uses bar/beat edges.
 */

/** Quarter-note duration in seconds from whole BPM (standard metronome BPM). */
export function quarterNoteSec(bpm: number): number {
  const raw = Number.isFinite(bpm) && bpm > 0 ? bpm : 120;
  const safe = Math.max(1, Math.round(raw));
  return 60 / safe;
}

/** Duration of one notated beat for the time signature (denominator note). */
export function beatDurationSec(
  bpm: number,
  timeSignature: [number, number],
): number {
  const [, den] = timeSignature;
  const safeDen = den > 0 ? den : 4;
  return quarterNoteSec(bpm) * (4 / safeDen);
}

/** Duration of one bar. */
export function barDurationSec(
  bpm: number,
  timeSignature: [number, number],
): number {
  const [num] = timeSignature;
  const safeNum = num > 0 ? num : 4;
  return beatDurationSec(bpm, timeSignature) * safeNum;
}

/**
 * Grid step size in seconds at the primary (first-segment) BPM.
 * Prefer beat-space snap (`snapToGrid`) when a tempo map is present.
 */
export function gridStepSec(
  settings: Pick<ProjectViewSettings, "bpm" | "timeSignature" | "gridResolution">,
): number {
  const { bpm, timeSignature, gridResolution } = settings;
  const q = quarterNoteSec(bpm);
  switch (gridResolution) {
    case "bar":
      return barDurationSec(bpm, timeSignature);
    case "beat":
      return beatDurationSec(bpm, timeSignature);
    case "1/4":
      return q;
    case "1/8":
      return q / 2;
    case "1/16":
      return q / 4;
    case "1/32":
      return q / 8;
    default:
      return beatDurationSec(bpm, timeSignature);
  }
}

/** Local step under the BPM active at tAbs (tempo-map aware). */
export function gridStepSecAt(
  tAbs: number,
  settings: Pick<
    ProjectViewSettings,
    "bpm" | "timeSignature" | "downbeatOffsetSec" | "gridResolution" | "tempoMap"
  >,
): number {
  const localBpm = bpmAt(tAbs, settings);
  return gridStepSec({
    bpm: localBpm,
    timeSignature: settings.timeSignature,
    gridResolution: settings.gridResolution,
  });
}

/**
 * Snap absolute time to the nearest grid line.
 * Grid origin is `downbeatOffsetSec` (file-relative).
 * Uses cumulative beat space so snap stays musical across tempo changes.
 */
export function snapToGrid(
  tAbs: number,
  settings: Pick<
    ProjectViewSettings,
    | "bpm"
    | "timeSignature"
    | "downbeatOffsetSec"
    | "gridResolution"
    | "tempoMap"
  >,
  opts?: { enabled?: boolean },
): number {
  if (opts?.enabled === false) return Math.max(0, tAbs);
  const stepBeats = gridStepBeats(settings);
  if (!(stepBeats > 0) || !Number.isFinite(stepBeats)) {
    return Math.max(0, tAbs);
  }
  const beats = absoluteToBeats(tAbs, settings);
  const snappedBeats = Math.round(beats / stepBeats) * stepBeats;
  return Math.max(0, beatsToAbsolute(snappedBeats, settings));
}

export interface MusicalPosition {
  bar: number;
  beat: number;
  /** Subdivision within the beat (0-based), at 1/16 resolution for display. */
  sub: number;
}

/** Convert absolute seconds → 1-based bar / 1-based beat / 0-based 16th subdivision. */
export function absoluteToMusical(
  tAbs: number,
  settings: Pick<
    ProjectViewSettings,
    "bpm" | "timeSignature" | "downbeatOffsetSec" | "tempoMap"
  >,
): MusicalPosition {
  const [beatsPerBar] = settings.timeSignature;
  const safeBpb = beatsPerBar > 0 ? beatsPerBar : 4;
  const totalBeatsRaw = absoluteToBeats(tAbs, settings);
  // Quantize to 1/16-beat grid so exact beat boundaries never format as *.*.3
  const sixteenths = Math.round(totalBeatsRaw * 4 - 1e-9);
  const totalBeats = Math.max(0, sixteenths) / 4;
  const barIndex = Math.floor(totalBeats / safeBpb + 1e-9);
  const beatInBar = totalBeats - barIndex * safeBpb;
  const beat = Math.floor(beatInBar + 1e-9);
  const frac = beatInBar - beat;
  const sub = Math.min(3, Math.max(0, Math.round(frac * 4 - 1e-9)));
  return {
    bar: barIndex + 1,
    beat: beat + 1,
    sub,
  };
}

/** Format as "bar.beat" (e.g. 3.2) or "bar.beat.sub" when sub > 0. */
export function formatMusicalPosition(
  tAbs: number,
  settings: Pick<
    ProjectViewSettings,
    "bpm" | "timeSignature" | "downbeatOffsetSec" | "tempoMap"
  >,
): string {
  const { bar, beat, sub } = absoluteToMusical(tAbs, settings);
  if (sub > 0) return `${bar}.${beat}.${sub}`;
  return `${bar}.${beat}`;
}

export const GRID_RESOLUTIONS: readonly GridResolution[] = [
  "bar",
  "beat",
  "1/4",
  "1/8",
  "1/16",
  "1/32",
] as const;

export function gridResolutionLabel(res: GridResolution): string {
  switch (res) {
    case "bar":
      return "Bar";
    case "beat":
      return "Beat";
    case "1/4":
      return "1/4";
    case "1/8":
      return "1/8";
    case "1/16":
      return "1/16";
    case "1/32":
      return "1/32";
    default:
      return String(res);
  }
}

// ── Ruler + grid-line mark generators ────────────────────────────────
/** Nice absolute-time intervals (seconds) for ruler marks. */
const RULER_INTERVALS_SEC = [
  0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600,
] as const;

/**
 * Absolute-time ruler mark times, denser when the timeline is wider (zoomed).
 * Targets ~`targetPx` pixels between marks given `contentWidthPx`.
 */
export function rulerMarkTimes(
  durationSec: number,
  contentWidthPx: number,
  targetPx = 80,
): number[] {
  if (!(durationSec > 0) || !(contentWidthPx > 0)) return [];
  const idealSec = (targetPx / contentWidthPx) * durationSec;
  let interval = RULER_INTERVALS_SEC[RULER_INTERVALS_SEC.length - 1]!;
  for (const candidate of RULER_INTERVALS_SEC) {
    if (candidate >= idealSec) {
      interval = candidate;
      break;
    }
  }
  return marksAtInterval(durationSec, interval);
}

/** Musical ruler marks at bar (and beat when dense enough) boundaries. */
export function musicalRulerMarkTimes(
  settings: Pick<
    ProjectViewSettings,
    "bpm" | "timeSignature" | "downbeatOffsetSec" | "tempoMap"
  >,
  durationSec: number,
  contentWidthPx: number,
  targetPx = 80,
): number[] {
  if (!(durationSec > 0) || !(contentWidthPx > 0)) return [];
  // Estimate density from primary BPM, then emit via beat-space walk
  const barSec = barDurationSec(settings.bpm, settings.timeSignature);
  const beatSecLocal = beatDurationSec(settings.bpm, settings.timeSignature);
  if (!(barSec > 0) || !(beatSecLocal > 0)) return [];
  const idealSec = (targetPx / contentWidthPx) * durationSec;
  const stepBeats = beatSecLocal >= idealSec * 0.55 ? 1 : (() => {
    const [num] = settings.timeSignature;
    return num > 0 ? num : 4;
  })();

  const endBeats = absoluteToBeats(durationSec, settings);
  const marks: number[] = [];
  const startIdx = 0;
  const endIdx = Math.floor(endBeats / stepBeats + 1e-9);
  for (let i = startIdx; i <= endIdx; i++) {
    const t = beatsToAbsolute(i * stepBeats, settings);
    if (t < -1e-9 || t > durationSec + 1e-9) continue;
    marks.push(Math.max(0, Math.min(durationSec, t)));
  }
  if (marks.length === 0 || marks[0]! > 1e-9) marks.unshift(0);
  return marks;
}

function marksAtInterval(durationSec: number, interval: number): number[] {
  const marks: number[] = [];
  const end = Math.ceil(durationSec / interval);
  for (let i = 0; i <= end; i++) {
    const t = i * interval;
    if (t > durationSec + 1e-9) break;
    marks.push(Math.min(durationSec, t));
  }
  if (marks.length === 0 || marks[marks.length - 1]! < durationSec - 1e-6) {
    marks.push(durationSec);
  }
  return marks;
}

/**
 * Visible grid line times from start..end (inclusive of lines in range).
 * Caps count so dense resolutions stay drawable.
 * Walks musical beat space so lines follow mid-track tempo changes.
 */
export function gridLineTimes(
  settings: Pick<
    ProjectViewSettings,
    | "bpm"
    | "timeSignature"
    | "downbeatOffsetSec"
    | "gridResolution"
    | "tempoMap"
  >,
  durationSec: number,
  maxLines = 500,
): { t: number; kind: "bar" | "beat" | "sub" }[] {
  if (!(durationSec > 0)) return [];
  const stepBeats = gridStepBeats(settings);
  if (!(stepBeats > 0)) return [];
  const [beatsPerBar] = settings.timeSignature;
  const safeBpb = beatsPerBar > 0 ? beatsPerBar : 4;

  const endBeats = absoluteToBeats(durationSec, settings);
  const startIdx = 0;
  const endIdx = Math.floor(endBeats / stepBeats + 1e-9);
  const total = endIdx - startIdx + 1;
  const stride = total > maxLines ? Math.ceil(total / maxLines) : 1;

  const lines: { t: number; kind: "bar" | "beat" | "sub" }[] = [];
  for (let i = startIdx; i <= endIdx; i += stride) {
    const beats = i * stepBeats;
    const t = beatsToAbsolute(beats, settings);
    if (t < -1e-9 || t > durationSec + 1e-9) continue;
    const nearBar =
      Math.abs(beats / safeBpb - Math.round(beats / safeBpb)) < 1e-6;
    const nearBeat = Math.abs(beats - Math.round(beats)) < 1e-6;
    lines.push({
      t: Math.max(0, Math.min(durationSec, t)),
      kind: nearBar ? "bar" : nearBeat ? "beat" : "sub",
    });
  }
  return lines;
}
