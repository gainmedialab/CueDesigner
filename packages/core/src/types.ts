import type { AudioIoProjectOverrides } from "./audioIo.js";
import type { ConsoleTarget, CueConsole } from "./deskPack.js";
import type { DeskGoBindings } from "./deskGo.js";
import type { EosBinding } from "./eosSync.js";
import type { Ma3Binding } from "./ma3Sync.js";
import type { MagicqBinding } from "./magicqFollow.js";
import type { MidiTarget } from "./midiLibrary.js";
import type { NetworkIoBinding } from "./networkTimecode.js";
import type { CueOsc, OscTarget } from "./oscLibrary.js";
import type { RawTarget } from "./rawLibrary.js";

/** Schema version for project migrations. */
export const PROJECT_SCHEMA_VERSION = 2 as const;

export type {
  AudioIoProjectOverrides,
  ConsoleTarget,
  CueConsole,
  CueOsc,
  EosBinding,
  Ma3Binding,
  MagicqBinding,
  MidiTarget,
  NetworkIoBinding,
  OscTarget,
  RawTarget,
};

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
  /**
   * File name inside the project's sibling Media folder (desktop). Set when
   * the audio is saved next to the `.socd`; absent on web-only projects.
   */
  file?: string;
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
  /**
   * Library OSC / MIDI / DMX / raw arm for this department.
   * Absent / true → armed (library cues on this track may fire).
   * false → skip library OSC, MIDI, DMX, and raw for every cue on this department.
   * Wing console fire is unchanged.
   */
  oscArmed?: boolean;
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
  /**
   * Optional personal-library OSC / MIDI / DMX / raw binding (actionId + target / overrides).
   * Break-link stores a detached snapshot on the cue.
   */
  osc?: CueOsc;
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

/** Per-song tempo grid (everything the tempo/metronome/grid math reads). */
export interface SongTiming {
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
  /**
   * Timeline horizontal zoom factor (1 = fit duration in view).
   * Persisted optionally in the project file; also kept in session state.
   */
  timelineZoom: number;
}

/** Show-timecode assignment for one song. Start TC only; the end is derived. */
export interface SongTimecodeRange {
  /** Show timecode at song file tAbs = 0 (was `showTcOffsetSec` in v1). */
  tcStartSec: number;
  /** Lead-in seconds before `tcStartSec` that still selects this song (Phase C). */
  tcPreRollSec?: number;
  /** Explicit End TC (show seconds). Absent = derived from audio length / last cue. */
  tcEndSec?: number;
  /** When false, incoming TC ignores this song (Phase C). */
  tcTriggerEnabled?: boolean;
}

/** One piece of music: audio + cues + sections + tempo + timecode start. */
export interface Song {
  id: string;
  name: string;
  notes?: string;
  media: MediaRef | null;
  timing: SongTiming;
  timecode: SongTimecodeRange;
  cues: Cue[];
  sections: Section[];
}

export interface SetlistItem {
  /** Unique slot id so the same song can appear twice (reprise). */
  itemId: string;
  songId: string;
  /** Optional per-setlist Start TC override (does not touch the song). */
  tcStartSecOverride?: number;
}

export interface Setlist {
  id: string;
  name: string;
  items: SetlistItem[];
  updatedAt: string;
}

export type TcMatchScope = "activeSetlist" | "allSongs";

/** Local audio behaviour while chasing LTC/MTC (user preference). */
export type AudioWhileChase = "chaseOnly" | "playLocal";

/** What internal playback does when a song reaches its end (user preference). */
export type SongEndBehavior = "stop" | "cueNextPaused" | "autoPlayNext";

/** Project-wide settings (shared by every song). */
export interface ProjectSettings {
  /** Subdivision for magnetic snap and visible grid */
  gridResolution: GridResolution;
  /** When true, place/move snaps to grid (modifier key still bypasses) */
  snapEnabled: boolean;
  /** Audible metronome click locked to the BPM / downbeat grid */
  metronomeEnabled: boolean;
  /** Metronome level 0..1 */
  metronomeVolume: number;
  fps: FrameRateLabel;
  /** Auto-select song from incoming LTC/MTC (wired in Phase C). */
  tcAutoSelect: boolean;
  /** Which songs incoming TC may select (wired in Phase C). */
  tcMatchScope: TcMatchScope;
  /** Default `chaseOnly`: local audio stays paused while chasing LTC/MTC. */
  audioWhileChase: AudioWhileChase;
  /** Default `stop`. */
  songEndBehavior: SongEndBehavior;
}

/**
 * Flat settings the single-song code paths read (grid, tempo, time math,
 * exporters): project-wide settings + the song's timing + its TC start.
 */
export type ProjectViewSettings = Pick<
  ProjectSettings,
  "gridResolution" | "snapEnabled" | "metronomeEnabled" | "metronomeVolume" | "fps"
> &
  SongTiming & {
    /** Alias of the active song's `timecode.tcStartSec`. */
    showTcOffsetSec: number;
  };

/** The `.socd` document (schema v2): shared show config + songs + setlists. */
export interface Project {
  schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  departments: Department[];
  /**
   * Project-level audio desk OSC target (Wing + IP/port + dry-run).
   * Absent on legacy files — normalized to defaults on load.
   */
  consoleTarget?: ConsoleTarget;
  /**
   * UDP destinations for personal-library OSC actions (saved with the show).
   * Absent on legacy files — normalized to [].
   */
  oscTargets?: OscTarget[];
  /** Preferred OscTarget.id when a cue omits targetId. */
  defaultOscTargetId?: string;
  /**
   * MIDI output destinations for personal-library MIDI / MSC actions.
   * Absent on legacy files — normalized to [].
   */
  midiTargets?: MidiTarget[];
  /** Preferred MidiTarget.id when a MIDI cue omits targetId. */
  defaultMidiTargetId?: string;
  /**
   * UDP / TCP destinations for personal-library raw actions.
   * Absent on legacy files — normalized to [].
   */
  rawTargets?: RawTarget[];
  /** Preferred RawTarget.id when a raw cue omits targetId. */
  defaultRawTargetId?: string;
  /**
   * grandMA3 Timecode-event sync binding (pool slots + OSC host).
   * Absent on legacy files — normalized to defaults on load.
   */
  ma3Binding?: Ma3Binding;
  /**
   * Eos OSC fire / follow + limited cue push.
   * Absent on legacy files — normalized to defaults on load.
   */
  eosBinding?: EosBinding;
  /**
   * MagicQ live follow (display only).
   * Absent on legacy files — normalized to defaults on load.
   */
  magicqBinding?: MagicqBinding;
  /**
   * Hog and Avolites live Go, one binding per desk.
   * Absent on legacy files — normalized to defaults on load.
   */
  deskGo?: DeskGoBindings;
  /**
   * Art-Net / sACN timecode destinations + thin one-universe DMX trigger
   * (Art-Net, sACN start code 0x00, or USB dongle).
   * Absent on legacy files — normalized to defaults on load.
   */
  networkIo?: NetworkIoBinding;
  /**
   * Per-project audio-device overrides (LTC in/out, Play out/in).
   * Travel with the `.socd`; missing devices fall back to machine prefs.
   */
  audioIo?: AudioIoProjectOverrides;
  songs: Song[];
  setlists: Setlist[];
  activeSetlistId: string;
  activeSongId: string;
  /**
   * Active slot (`SetlistItem.itemId`) when the same song appears more than
   * once in the active setlist (reprise). Absent = first slot of the song.
   */
  activeItemId?: string;
}

/**
 * Single-song projection of a {@link Project} — the shape v1 code (cue
 * editing, exports, grid/tempo math) expects. Built by `projectViewForSong`
 * and written back with `applyProjectView`.
 */
export interface ProjectView {
  schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectViewSettings;
  departments: Department[];
  cues: Cue[];
  sections: Section[];
  media: MediaRef | null;
  consoleTarget?: ConsoleTarget;
  oscTargets?: OscTarget[];
  defaultOscTargetId?: string;
  midiTargets?: MidiTarget[];
  defaultMidiTargetId?: string;
  rawTargets?: RawTarget[];
  defaultRawTargetId?: string;
  ma3Binding?: Ma3Binding;
  eosBinding?: EosBinding;
  magicqBinding?: MagicqBinding;
  deskGo?: DeskGoBindings;
  networkIo?: NetworkIoBinding;
  /** Song this view projects. */
  songId: string;
  songName: string;
}

export interface ProjectFile {
  project: Project;
  /**
   * Embedded audio (web, small files) keyed by `MediaRef.id`. Desktop saves
   * audio to the project's sibling Media folder instead.
   */
  mediaDataUrls?: Record<string, string>;
  /**
   * Legacy v1 single-song embed. Migration maps it onto `mediaDataUrls` for
   * the first song; never written by v2.
   */
  mediaDataUrl?: string;
  /**
   * When present on a share package / project file, Open shared honors this:
   * true/omitted → enter Show Mode (view-only); false → open in Edit Mode.
   * Session Show Mode itself is not persisted in project.settings.
   */
  preferShowMode?: boolean;
}
