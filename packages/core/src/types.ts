/** Schema version for project migrations. */
export const PROJECT_SCHEMA_VERSION = 1 as const;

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
  /** Optional relative path inside a .cueproj package */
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
 * Outgoing segment shape from this tempo event to the next:
 * - `jump` — hold this BPM until the next event (piecewise constant)
 * - `ramp` — linearly interpolate BPM from this event to the next event's BPM
 * The last event's curve is unused (tempo holds forever after it).
 * Absent / legacy → treated as `jump`.
 */
export type TempoCurve = "jump" | "ramp";

/**
 * Tempo-track event (Cubase-style points + optional ramps).
 * Times are file-relative absolute seconds.
 */
export interface TempoEvent {
  /** Absolute time where this BPM becomes active (or ramp starts). */
  tAbs: number;
  /** Whole BPM (integer quarter-notes per minute) at this point. */
  bpm: number;
  /** Transition toward the next event. Default / omitted = jump. */
  curve?: TempoCurve;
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
  media: MediaRef | null;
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
