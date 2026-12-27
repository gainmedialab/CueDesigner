import { normalizeAudioIoProjectOverrides } from "./audioIo.js";
import { normalizeConsoleTarget } from "./deskPack.js";
import { normalizeDepartments } from "./departments.js";
import { normalizeDeskGoBindings } from "./deskGo.js";
import { normalizeEosBinding, pinEosDepartment } from "./eosSync.js";
import { normalizeMa3Binding } from "./ma3Sync.js";
import { normalizeMagicqBinding } from "./magicqFollow.js";
import { normalizeMidiTargets } from "./midiLibrary.js";
import { normalizeRawTargets } from "./rawLibrary.js";
import { normalizeNetworkIoBinding } from "./networkTimecode.js";
import {
  normalizeCueOsc,
  normalizeOscTargets,
} from "./oscLibrary.js";
import {
  clampBpm,
  clampMetronomeVolume,
  clampTimelineZoom,
  createId,
  createSetlist,
  defaultSettings,
  defaultSongTiming,
} from "./project.js";
import { normalizeSections } from "./sections.js";
import { normalizeTempoMap } from "./tempoMap.js";
import { isFrameRateLabel } from "./time.js";
import {
  PROJECT_SCHEMA_VERSION,
  type Cue,
  type GridResolution,
  type MediaRef,
  type Project,
  type ProjectFile,
  type ProjectSettings,
  type Setlist,
  type SetlistItem,
  type Song,
  type SongTiming,
  type TempoEvent,
} from "./types.js";

/** Sanitize cue.osc on load; leave other cue fields intact. */
function normalizeProjectCues(raw: unknown): Cue[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const cue = item as Cue;
    if (!cue || typeof cue !== "object") return cue;
    const osc = normalizeCueOsc((cue as { osc?: unknown }).osc);
    if (osc) return { ...cue, osc };
    if ("osc" in cue) {
      const { osc: _drop, ...rest } = cue as Cue & { osc?: unknown };
      return rest as Cue;
    }
    return cue;
  });
}

export class PersistError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PersistError";
  }
}

const GRID_RESOLUTIONS: ReadonlySet<string> = new Set([
  "bar",
  "beat",
  "1/4",
  "1/8",
  "1/16",
  "1/32",
]);

/** Song tempo grid from a v1 `settings` blob or a v2 `song.timing` blob. */
function normalizeSongTiming(raw: unknown): SongTiming {
  const defaults = defaultSongTiming();
  if (!raw || typeof raw !== "object") return defaults;
  const s = raw as Record<string, unknown>;
  const bpm =
    typeof s.bpm === "number" && Number.isFinite(s.bpm) && s.bpm > 0
      ? clampBpm(s.bpm)
      : defaults.bpm;
  let timeSignature: [number, number] = defaults.timeSignature;
  if (Array.isArray(s.timeSignature) && s.timeSignature.length >= 2) {
    const n = Number(s.timeSignature[0]);
    const d = Number(s.timeSignature[1]);
    if (Number.isFinite(n) && n > 0 && Number.isFinite(d) && d > 0) {
      timeSignature = [n, d];
    }
  }
  const downbeatOffsetSec =
    typeof s.downbeatOffsetSec === "number" &&
    Number.isFinite(s.downbeatOffsetSec)
      ? s.downbeatOffsetSec
      : defaults.downbeatOffsetSec;
  const timelineZoom =
    typeof s.timelineZoom === "number" && Number.isFinite(s.timelineZoom)
      ? clampTimelineZoom(s.timelineZoom)
      : defaults.timelineZoom;
  const rawMap = Array.isArray(s.tempoMap)
    ? (s.tempoMap as TempoEvent[])
    : undefined;
  // Pre-Cubase files (no tempoGeometry) migrate omitted curve = jump into
  // coincident pairs once; then stamp cubase so later math never re-migrates.
  const loadGeometry = s.tempoGeometry === "cubase" ? "cubase" : "legacy";
  const tempoMap = normalizeTempoMap(
    rawMap,
    bpm,
    downbeatOffsetSec,
    loadGeometry,
  );
  // Primary bpm follows the first map segment (covers downbeat)
  const primaryBpm = tempoMap[0]?.bpm ?? bpm;
  return {
    bpm: primaryBpm,
    tempoMap,
    tempoGeometry: "cubase",
    timeSignature,
    downbeatOffsetSec,
    timelineZoom,
  };
}

const TC_MATCH_SCOPES: ReadonlySet<string> = new Set([
  "activeSetlist",
  "allSongs",
]);
const AUDIO_WHILE_CHASE: ReadonlySet<string> = new Set([
  "chaseOnly",
  "playLocal",
]);
const SONG_END_BEHAVIORS: ReadonlySet<string> = new Set([
  "stop",
  "cueNextPaused",
  "autoPlayNext",
]);

/** Project-wide settings from a v1 or v2 `settings` blob. */
function normalizeProjectSettings(raw: unknown): ProjectSettings {
  const defaults = defaultSettings();
  if (!raw || typeof raw !== "object") return defaults;
  const s = raw as Record<string, unknown>;
  return {
    gridResolution:
      typeof s.gridResolution === "string" &&
      GRID_RESOLUTIONS.has(s.gridResolution)
        ? (s.gridResolution as GridResolution)
        : defaults.gridResolution,
    snapEnabled:
      typeof s.snapEnabled === "boolean" ? s.snapEnabled : defaults.snapEnabled,
    metronomeEnabled:
      typeof s.metronomeEnabled === "boolean"
        ? s.metronomeEnabled
        : defaults.metronomeEnabled,
    metronomeVolume:
      typeof s.metronomeVolume === "number" &&
      Number.isFinite(s.metronomeVolume)
        ? clampMetronomeVolume(s.metronomeVolume)
        : defaults.metronomeVolume,
    fps:
      typeof s.fps === "string" && isFrameRateLabel(s.fps)
        ? s.fps
        : defaults.fps,
    tcAutoSelect:
      typeof s.tcAutoSelect === "boolean"
        ? s.tcAutoSelect
        : defaults.tcAutoSelect,
    tcMatchScope:
      typeof s.tcMatchScope === "string" && TC_MATCH_SCOPES.has(s.tcMatchScope)
        ? (s.tcMatchScope as ProjectSettings["tcMatchScope"])
        : defaults.tcMatchScope,
    audioWhileChase:
      typeof s.audioWhileChase === "string" &&
      AUDIO_WHILE_CHASE.has(s.audioWhileChase)
        ? (s.audioWhileChase as ProjectSettings["audioWhileChase"])
        : defaults.audioWhileChase,
    songEndBehavior:
      typeof s.songEndBehavior === "string" &&
      SONG_END_BEHAVIORS.has(s.songEndBehavior)
        ? (s.songEndBehavior as ProjectSettings["songEndBehavior"])
        : defaults.songEndBehavior,
  };
}

function finiteNonNeg(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : fallback;
}

function normalizeMedia(raw: unknown): MediaRef | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  if (typeof m.id !== "string" || typeof m.name !== "string") return null;
  return raw as MediaRef;
}

function assertProjectRoot(raw: unknown): asserts raw is Record<string, unknown> {
  if (!raw || typeof raw !== "object") {
    throw new PersistError("Project root must be an object");
  }
  const p = raw as Record<string, unknown>;
  if (p.schemaVersion !== 1 && p.schemaVersion !== PROJECT_SCHEMA_VERSION) {
    throw new PersistError(
      `Unsupported schema version: ${String(p.schemaVersion)} (expected ${PROJECT_SCHEMA_VERSION})`,
    );
  }
  if (typeof p.id !== "string" || typeof p.name !== "string") {
    throw new PersistError("Project missing id/name");
  }
  if (!Array.isArray(p.departments)) {
    throw new PersistError("Project missing departments array");
  }
  if (!p.settings || typeof p.settings !== "object") {
    throw new PersistError("Project missing settings");
  }
  if (p.schemaVersion === 1) {
    if (!Array.isArray(p.cues)) {
      throw new PersistError("Project missing departments/cues arrays");
    }
  } else if (!Array.isArray(p.songs) || p.songs.length === 0) {
    throw new PersistError("Project missing songs array");
  }
}

/** Strip the extension from an audio file name for a default song title. */
function songNameFromMedia(media: MediaRef | null, fallback: string): string {
  const base = media?.name?.replace(/\.[^./\\]+$/, "").trim();
  return base || fallback;
}

function rawTargetFields(
  raw: Record<string, unknown>,
): Pick<Project, "rawTargets" | "defaultRawTargetId"> {
  const rawTargets = normalizeRawTargets(raw.rawTargets);
  const chosen = rawTargets.find((t) => t.id === raw.defaultRawTargetId);
  return {
    rawTargets,
    ...(chosen ? { defaultRawTargetId: chosen.id } : {}),
  };
}

/**
 * Lossless v1 → v2 migration: the single song's media / cues / sections /
 * timing / `showTcOffsetSec` move onto `songs[0]`, and a Default Setlist
 * references it. Departments, console target and fps stay project-level.
 */
export function migrateProjectV1ToV2(raw: Record<string, unknown>): Project {
  const settingsRaw = (raw.settings ?? {}) as Record<string, unknown>;
  const media = normalizeMedia(raw.media);
  const song: Song = {
    id: createId(),
    name: songNameFromMedia(media, String(raw.name ?? "Song 1")),
    media,
    timing: normalizeSongTiming(settingsRaw),
    timecode: { tcStartSec: finiteNonNeg(settingsRaw.showTcOffsetSec) },
    cues: normalizeProjectCues(raw.cues),
    sections: normalizeSections(raw.sections),
  };
  const setlist = createSetlist("Default Setlist", [song.id]);
  const oscTargets = normalizeOscTargets(raw.oscTargets);
  const defaultOscTargetId =
    typeof raw.defaultOscTargetId === "string" &&
    raw.defaultOscTargetId &&
    oscTargets.some((t) => t.id === raw.defaultOscTargetId)
      ? (raw.defaultOscTargetId as string)
      : undefined;
  const audioIo = normalizeAudioIoProjectOverrides(raw.audioIo);
  const midiTargets = normalizeMidiTargets(raw.midiTargets);
  const defaultMidiTargetId =
    typeof raw.defaultMidiTargetId === "string" &&
    raw.defaultMidiTargetId &&
    midiTargets.some((t) => t.id === raw.defaultMidiTargetId)
      ? (raw.defaultMidiTargetId as string)
      : undefined;
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: raw.id as string,
    name: raw.name as string,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    settings: normalizeProjectSettings(settingsRaw),
    departments: normalizeDepartments(raw.departments),
    consoleTarget: normalizeConsoleTarget(raw.consoleTarget),
    oscTargets,
    ...(defaultOscTargetId ? { defaultOscTargetId } : {}),
    midiTargets,
    ...(defaultMidiTargetId ? { defaultMidiTargetId } : {}),
    ...rawTargetFields(raw),
    ma3Binding: normalizeMa3Binding(raw.ma3Binding),
    eosBinding: pinEosDepartment(
      normalizeEosBinding(raw.eosBinding),
      normalizeDepartments(raw.departments),
    ),
    magicqBinding: normalizeMagicqBinding(raw.magicqBinding),
    deskGo: normalizeDeskGoBindings(
      raw.deskGo,
      normalizeDepartments(raw.departments),
    ),
    networkIo: normalizeNetworkIoBinding(raw.networkIo),
    ...(audioIo ? { audioIo } : {}),
    songs: [song],
    setlists: [setlist],
    activeSetlistId: setlist.id,
    activeSongId: song.id,
  };
}

function normalizeSong(raw: unknown, index: number): Song {
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const timecode = (
    s.timecode && typeof s.timecode === "object" ? s.timecode : {}
  ) as Record<string, unknown>;
  const song: Song = {
    id: typeof s.id === "string" && s.id ? s.id : createId(),
    name:
      typeof s.name === "string" && s.name.trim()
        ? s.name
        : `Song ${index + 1}`,
    media: normalizeMedia(s.media),
    timing: normalizeSongTiming(s.timing),
    timecode: { tcStartSec: finiteNonNeg(timecode.tcStartSec) },
    cues: normalizeProjectCues(s.cues),
    sections: normalizeSections(s.sections),
  };
  if (typeof s.notes === "string") song.notes = s.notes;
  if (typeof timecode.tcPreRollSec === "number" && timecode.tcPreRollSec > 0) {
    song.timecode.tcPreRollSec = timecode.tcPreRollSec;
  }
  if (typeof timecode.tcEndSec === "number" && Number.isFinite(timecode.tcEndSec) && timecode.tcEndSec > 0) {
    song.timecode.tcEndSec = timecode.tcEndSec;
  }
  if (typeof timecode.tcTriggerEnabled === "boolean") {
    song.timecode.tcTriggerEnabled = timecode.tcTriggerEnabled;
  }
  return song;
}

function normalizeSetlists(raw: unknown, songIds: ReadonlySet<string>): Setlist[] {
  if (!Array.isArray(raw)) return [];
  const out: Setlist[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const l = entry as Record<string, unknown>;
    const items: SetlistItem[] = [];
    if (Array.isArray(l.items)) {
      for (const it of l.items) {
        if (!it || typeof it !== "object") continue;
        const i = it as Record<string, unknown>;
        if (typeof i.songId !== "string" || !songIds.has(i.songId)) continue;
        const item: SetlistItem = {
          itemId: typeof i.itemId === "string" && i.itemId ? i.itemId : createId(),
          songId: i.songId,
        };
        if (typeof i.tcStartSecOverride === "number" && Number.isFinite(i.tcStartSecOverride)) {
          item.tcStartSecOverride = Math.max(0, i.tcStartSecOverride);
        }
        items.push(item);
      }
    }
    out.push({
      id: typeof l.id === "string" && l.id ? l.id : createId(),
      name: typeof l.name === "string" && l.name.trim() ? l.name : "Setlist",
      items,
      updatedAt:
        typeof l.updatedAt === "string" ? l.updatedAt : new Date().toISOString(),
    });
  }
  return out;
}

function normalizeProjectV2(raw: Record<string, unknown>): Project {
  const songs = (raw.songs as unknown[]).map(normalizeSong);
  // Duplicate song ids would corrupt lookups — re-id later duplicates.
  const seen = new Set<string>();
  for (const song of songs) {
    if (seen.has(song.id)) song.id = createId();
    seen.add(song.id);
  }
  const songIds = new Set(songs.map((s) => s.id));
  let setlists = normalizeSetlists(raw.setlists, songIds);
  if (setlists.length === 0) {
    setlists = [createSetlist("Default Setlist", songs.map((s) => s.id))];
  }
  const activeSetlistId =
    typeof raw.activeSetlistId === "string" &&
    setlists.some((l) => l.id === raw.activeSetlistId)
      ? raw.activeSetlistId
      : setlists[0]!.id;
  const activeSongId =
    typeof raw.activeSongId === "string" && songIds.has(raw.activeSongId)
      ? raw.activeSongId
      : (setlists.find((l) => l.id === activeSetlistId)?.items[0]?.songId ??
        songs[0]!.id);
  const activeItemId =
    typeof raw.activeItemId === "string" &&
    setlists
      .find((l) => l.id === activeSetlistId)
      ?.items.some(
        (it) => it.itemId === raw.activeItemId && it.songId === activeSongId,
      )
      ? raw.activeItemId
      : undefined;
  const audioIo = normalizeAudioIoProjectOverrides(raw.audioIo);
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: raw.id as string,
    name: raw.name as string,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    settings: normalizeProjectSettings(raw.settings),
    departments: normalizeDepartments(raw.departments),
    consoleTarget: normalizeConsoleTarget(raw.consoleTarget),
    oscTargets: normalizeOscTargets(raw.oscTargets),
    ...(typeof raw.defaultOscTargetId === "string" &&
    raw.defaultOscTargetId &&
    normalizeOscTargets(raw.oscTargets).some(
      (t) => t.id === raw.defaultOscTargetId,
    )
      ? { defaultOscTargetId: raw.defaultOscTargetId as string }
      : {}),
    midiTargets: normalizeMidiTargets(raw.midiTargets),
    ...(typeof raw.defaultMidiTargetId === "string" &&
    raw.defaultMidiTargetId &&
    normalizeMidiTargets(raw.midiTargets).some(
      (t) => t.id === raw.defaultMidiTargetId,
    )
      ? { defaultMidiTargetId: raw.defaultMidiTargetId as string }
      : {}),
    ...rawTargetFields(raw),
    ma3Binding: normalizeMa3Binding(raw.ma3Binding),
    eosBinding: pinEosDepartment(
      normalizeEosBinding(raw.eosBinding),
      normalizeDepartments(raw.departments),
    ),
    magicqBinding: normalizeMagicqBinding(raw.magicqBinding),
    deskGo: normalizeDeskGoBindings(
      raw.deskGo,
      normalizeDepartments(raw.departments),
    ),
    networkIo: normalizeNetworkIoBinding(raw.networkIo),
    ...(audioIo ? { audioIo } : {}),
    songs,
    setlists,
    activeSetlistId,
    activeSongId,
    ...(activeItemId ? { activeItemId } : {}),
  };
}

/** Serialize a project to offline JSON (no network). */
export function serializeProject(
  project: Project,
  mediaDataUrls?: Record<string, string>,
  preferShowMode?: boolean,
): string {
  const file: ProjectFile = { project };
  if (mediaDataUrls && Object.keys(mediaDataUrls).length > 0) {
    file.mediaDataUrls = mediaDataUrls;
  }
  if (preferShowMode !== undefined) file.preferShowMode = preferShowMode;
  return JSON.stringify(file, null, 2);
}

/**
 * Parse a project JSON string. Accepts schema v1 (single song — migrated to
 * v2 in memory, losslessly) and v2.
 */
export function deserializeProject(json: string): ProjectFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new PersistError("Invalid JSON");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new PersistError("Project file must be an object");
  }
  const root = parsed as Record<string, unknown>;
  // Accept both wrapped { project } and bare Project for flexibility
  const projectRaw = "project" in root ? root.project : root;
  assertProjectRoot(projectRaw);
  const isV1 = projectRaw.schemaVersion === 1;
  const project = isV1
    ? migrateProjectV1ToV2(projectRaw)
    : normalizeProjectV2(projectRaw);

  let mediaDataUrls: Record<string, string> | undefined;
  if (root.mediaDataUrls && typeof root.mediaDataUrls === "object") {
    mediaDataUrls = {};
    for (const [k, v] of Object.entries(root.mediaDataUrls)) {
      if (typeof v === "string" && v) mediaDataUrls[k] = v;
    }
  }
  // v1 single embed → keyed by the migrated song's media id.
  if (typeof root.mediaDataUrl === "string" && root.mediaDataUrl) {
    const mediaId = project.songs[0]?.media?.id;
    if (mediaId) {
      mediaDataUrls = { ...(mediaDataUrls ?? {}), [mediaId]: root.mediaDataUrl };
    }
  }
  if (mediaDataUrls && Object.keys(mediaDataUrls).length === 0) {
    mediaDataUrls = undefined;
  }
  return {
    project,
    mediaDataUrls,
    preferShowMode:
      typeof root.preferShowMode === "boolean"
        ? root.preferShowMode
        : undefined,
  };
}

/** Browser File System Access / download helper payload. */
export function projectDownloadBlob(
  project: Project,
  mediaDataUrls?: Record<string, string>,
  preferShowMode?: boolean,
): Blob {
  return new Blob([serializeProject(project, mediaDataUrls, preferShowMode)], {
    type: "application/json",
  });
}
