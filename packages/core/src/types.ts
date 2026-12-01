import type { ConsoleTarget, CueConsole } from "./deskPack.js";

/** Schema version for project migrations. */
export const PROJECT_SCHEMA_VERSION = 1 as const;

export type { ConsoleTarget, CueConsole };

export type FrameRate =
  | 23.976
  | 24
  | 25
  | 29.97
  | 30;

export type FrameRateLabel =
  | "23.976"
  | "24"
  | "25"
  | "29.97 DF"
  | "29.97 NDF"
  | "30";

export interface MediaRef {
  /** Local blob/object URL or file path / relative media path */
  id: string;
  name: string;
  /** MIME type when known */
  mimeType?: string;
  /** Duration in seconds (file-relative) */
  durationSec: number;
  /** Optional relative path inside a .socd / share package */
  relativePath?: string;
  /** Content hash for integrity when media is external */
  hash?: string;
}

export interface Department {
  id: string;
  name: string;
  /** CSS color */
  color: string;
  /** Optional keyboard shortcut character */
  shortcut?: string;
  /** Soft-deleted departments keep cues but hide from UI */
  archived?: boolean;
}

export interface Cue {
  id: string;
  /** Canonical absolute time in seconds (file-relative) */
  tAbs: number;
  departmentId: string;
  /** Per-department cue number (decimals allowed), e.g. "5.1" */
  cueNoDept: string;
  /** Global show-order ordinal (1-based) */
  ordinalGlobal: number;
  label: string;
  note?: string;
  /** Fade duration in seconds */
  fadeSec?: number;
  /** Extensible fields for export adapters */
  fields?: Record<string, string | number | boolean>;
  /**
   * Optional ordered console actions (Wing pack, etc.).
   * Omitted on legacy cues; older builds ignore unknown keys.
   */
  console?: CueConsole;
}

/** Magnetic grid resolution for cue snap / overlay. */
export type GridResolution =
  | "bar"
  | "beat"
  | "1/4"
  | "1/8"
  | "1/16"
  | "1/32";

/**
 * Legacy segment label kept for older project files / API helpers.
 * Live geometry is Cubase-style and does not need this field:
 * - different timestamps → ramp between points
 * - same timestamp (coincident pair) → jump
 * On load, `curve: "jump"` between different times is expanded into a
 * coincident pair so behavior is preserved.
 */
export type TempoCurve = "jump" | "ramp";

/**
 * Tempo-track event (Cubase-style points).
 * Times are file-relative absolute seconds.
 * Coincident timestamps (two points at the same tAbs) encode a jump;
 * points at different times ramp between BPMs.
 */
export interface TempoEvent {
  /** Absolute time for this tempo point. */
  tAbs: number;
  /** Whole BPM (integer quarter-notes per minute) at this point. */
  bpm: number;
  /**
   * Legacy only — omitted on new writes. Prefer coincident points for jumps
   * and different timestamps for ramps.
   */
  curve?: TempoCurve;
}

/**
 * Named song section spanning a file-relative time range (Arrangement-style).
 * Inclusive of both ends for cue membership.
 */
export interface Section {
  id: string;
  name: string;
  /** Section start (file-relative seconds). */
  tStart: number;
  /** Section end (file-relative seconds). */
  tEnd: number;
  /** Lane / Inspector color (CSS hex), like department swatches. */
  color: string;
}

export interface ProjectSettings {
  /**
   * Primary / first-segment tempo (whole BPM only).
   * Kept in sync with `tempoMap[0]` (segment covering the downbeat).
   */
  bpm: number;
  /**
   * Mid-track tempo changes (sorted by tAbs). Always ≥1 event after normalize.
   * Absent on legacy files — synthesized from `bpm` + downbeat on load.
   */
  tempoMap: TempoEvent[];
  /**
   * `"cubase"` = geometry owns jump/ramp (same tAbs = jump, different = ramp).
   * Absent/legacy files migrate omitted `curve` (old jump default) into coincident pairs.
   */
  tempoGeometry?: "cubase";
  timeSignature: [number, number];
  /** Downbeat offset in seconds from file start */
  downbeatOffsetSec: number;
  /** Subdivision for magnetic snap and visible grid */
  gridResolution: GridResolution;
  /** When true, place/move snaps to grid (modifier key still bypasses) */
  snapEnabled: boolean;
  /**
   * Timeline horizontal zoom factor (1 = fit duration in view).
   * Persisted optionally in the project file; also kept in session state.
   */
  timelineZoom: number;
  /** Audible metronome click locked to the BPM / downbeat grid */
  metronomeEnabled: boolean;
  /** Metronome level 0..1 */
  metronomeVolume: number;
  fps: FrameRateLabel;
  /** Show timecode offset from file-relative zero */
  showTcOffsetSec: number;
}

export interface Project {
  schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  departments: Department[];
  cues: Cue[];
  /**
   * Arrangement-style named sections (song ranges).
   * Absent on legacy files — normalized to `[]` on load.
   */
  sections: Section[];
  media: MediaRef | null;
  /**
   * Project-level audio desk OSC target (Wing + IP/port + dry-run).
   * Absent on legacy files — normalized to defaults on load.
   */
  consoleTarget?: ConsoleTarget;
}

export interface ProjectFile {
  project: Project;
  /** Optional base64 or omitted when media is external / browser File */
  mediaDataUrl?: string;
  /**
   * When present on a share package / project file, Open shared honors this:
   * true/omitted → enter Show Mode (view-only); false → open in Edit Mode.
   * Session Show Mode itself is not persisted in project.settings.
   */
  preferShowMode?: boolean;
}
