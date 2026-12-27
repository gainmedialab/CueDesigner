import {
  DEFAULT_CONSOLE_TARGET,
  normalizeConsoleTarget,
  type ConsoleTarget,
} from "./deskPack.js";
import { createSeededDepartments } from "./departments.js";
import {
  normalizeDeskGoBinding,
  normalizeDeskGoBindings,
  type DeskGoBinding,
  type DeskGoBindings,
  type DeskGoKind,
} from "./deskGo.js";
import {
  defaultEosBinding,
  normalizeEosBinding,
  pinEosDepartment,
  type EosBinding,
} from "./eosSync.js";
import { defaultMa3Binding, normalizeMa3Binding, type Ma3Binding } from "./ma3Sync.js";
import {
  defaultMagicqBinding,
  normalizeMagicqBinding,
  type MagicqBinding,
} from "./magicqFollow.js";
import {
  defaultNetworkIoBinding,
  normalizeNetworkIoBinding,
  type NetworkIoBinding,
} from "./networkTimecode.js";
import { normalizeMidiTargets, type MidiTarget } from "./midiLibrary.js";
import { normalizeRawTargets, type RawTarget } from "./rawLibrary.js";
import {
  normalizeOscTargets,
  type OscTarget,
} from "./oscLibrary.js";
import {
  normalizeTempoMap,
  rebaseTempoMapDownbeat,
  syncTempoMapPrimaryBpm,
} from "./tempoMap.js";
import {
  type Department,
  PROJECT_SCHEMA_VERSION,
  type MediaRef,
  type Project,
  type ProjectSettings,
  type ProjectView,
  type ProjectViewSettings,
  type Setlist,
  type Song,
  type SongTiming,
} from "./types.js";

/** Clamp timeline zoom to a practical range (1 = fit, higher = denser). */
export function clampTimelineZoom(zoom: number): number {
  if (!Number.isFinite(zoom) || zoom < 1) return 1;
  return Math.min(64, zoom);
}

/** Clamp metronome volume to 0..1. */
export function clampMetronomeVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.5;
  return Math.max(0, Math.min(1, volume));
}

/** Whole-number BPM only (quarter-notes per minute), clamped to a practical range. */
export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.max(20, Math.min(400, Math.round(bpm)));
}

/** Project-wide defaults (shared by every song). */
export function defaultSettings(): ProjectSettings {
  return {
    gridResolution: "1/4",
    snapEnabled: true,
    metronomeEnabled: false,
    metronomeVolume: 0.5,
    fps: "25",
    tcAutoSelect: true,
    tcMatchScope: "activeSetlist",
    audioWhileChase: "chaseOnly",
    songEndBehavior: "stop",
  };
}

/** Per-song tempo grid defaults. */
export function defaultSongTiming(): SongTiming {
  return {
    bpm: 120,
    tempoMap: [{ tAbs: 0, bpm: 120 }],
    tempoGeometry: "cubase",
    timeSignature: [4, 4],
    downbeatOffsetSec: 0,
    timelineZoom: 1,
  };
}

/**
 * Patch the flat single-song view (project-wide + active-song settings).
 * Write the result back with `applyProjectView`.
 */
export function updateSettings(
  project: ProjectView,
  patch: Partial<ProjectViewSettings>,
): ProjectView {
  const next = { ...project.settings, ...patch };
  if (patch.downbeatOffsetSec != null && Number.isFinite(patch.downbeatOffsetSec)) {
    next.downbeatOffsetSec = Math.max(0, patch.downbeatOffsetSec);
    // Rebase map origin unless the caller also supplied an explicit tempoMap
    if (patch.tempoMap == null) {
      next.tempoMap = rebaseTempoMapDownbeat(
        { ...project.settings, ...next },
        next.downbeatOffsetSec,
      );
    }
  }
  if (patch.bpm != null) {
    next.bpm = clampBpm(patch.bpm);
    // Keep primary segment in sync unless an explicit map was provided
    if (patch.tempoMap == null) {
      next.tempoMap = syncTempoMapPrimaryBpm(
        { ...project.settings, bpm: next.bpm, tempoMap: next.tempoMap },
        next.bpm,
      );
    }
  }
  if (patch.tempoMap != null) {
    // New map writes use Cubase geometry (same t = jump, different t = ramp).
    next.tempoGeometry = "cubase";
    next.tempoMap = normalizeTempoMap(
      patch.tempoMap,
      next.bpm,
      next.downbeatOffsetSec || 0,
      "cubase",
    );
    next.bpm = next.tempoMap[0]?.bpm ?? next.bpm;
  }
  // Always ensure a sanitized map exists
  if (!Array.isArray(next.tempoMap) || next.tempoMap.length === 0) {
    next.tempoMap = normalizeTempoMap(
      undefined,
      next.bpm,
      next.downbeatOffsetSec || 0,
      next.tempoGeometry === "cubase" ? "cubase" : "legacy",
    );
  }
  if (patch.timelineZoom != null) {
    next.timelineZoom = clampTimelineZoom(patch.timelineZoom);
  }
  if (patch.metronomeVolume != null) {
    next.metronomeVolume = clampMetronomeVolume(patch.metronomeVolume);
  }
  return touchProject({
    ...project,
    settings: next,
  });
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createProject(name = "Untitled Show"): Project {
  const now = new Date().toISOString();
  const song = createSong("Song 1");
  const setlist = createSetlist("Default Setlist", [song.id], now);
  const departments = createSeededDepartments(createId);
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: createId(),
    name,
    createdAt: now,
    updatedAt: now,
    settings: defaultSettings(),
    departments,
    consoleTarget: { ...DEFAULT_CONSOLE_TARGET },
    oscTargets: [],
    midiTargets: [],
    rawTargets: [],
    ma3Binding: defaultMa3Binding(),
    eosBinding: pinEosDepartment(defaultEosBinding(), departments),
    magicqBinding: defaultMagicqBinding(),
    deskGo: normalizeDeskGoBindings(undefined, departments),
    networkIo: defaultNetworkIoBinding(),
    songs: [song],
    setlists: [setlist],
    activeSetlistId: setlist.id,
    activeSongId: song.id,
  };
}

/** Blank song with default tempo grid and TC start 00:00:00:00. */
export function createSong(
  name = "Untitled Song",
  opts?: { id?: string; tcStartSec?: number },
): Song {
  return {
    id: opts?.id ?? createId(),
    name,
    media: null,
    timing: defaultSongTiming(),
    timecode: { tcStartSec: Math.max(0, opts?.tcStartSec ?? 0) },
    cues: [],
    sections: [],
  };
}

export function createSetlist(
  name: string,
  songIds: readonly string[],
  now = new Date().toISOString(),
): Setlist {
  return {
    id: createId(),
    name,
    items: songIds.map((songId) => ({ itemId: createId(), songId })),
    updatedAt: now,
  };
}

/** Update project-level console desk target (Wing + IP/port + dry-run). */
export function updateConsoleTarget<
  T extends { consoleTarget?: ConsoleTarget; updatedAt: string },
>(project: T, patch: Partial<ConsoleTarget>): T {
  const current = normalizeConsoleTarget(project.consoleTarget);
  const next = normalizeConsoleTarget({ ...current, ...patch });
  return touchProject({ ...project, consoleTarget: next });
}

/** Replace project-level personal-library OSC targets. */
export function updateOscTargets<
  T extends {
    oscTargets?: OscTarget[];
    defaultOscTargetId?: string;
    updatedAt: string;
  },
>(
  project: T,
  targets: OscTarget[],
  defaultOscTargetId?: string | null,
): T {
  const nextTargets = normalizeOscTargets(targets);
  const nextDefault =
    defaultOscTargetId === null
      ? undefined
      : defaultOscTargetId &&
          nextTargets.some((t) => t.id === defaultOscTargetId)
        ? defaultOscTargetId
        : nextTargets.some((t) => t.id === project.defaultOscTargetId)
          ? project.defaultOscTargetId
          : nextTargets[0]?.id;
  const out: T = {
    ...project,
    oscTargets: nextTargets,
  };
  if (nextDefault) {
    (out as { defaultOscTargetId?: string }).defaultOscTargetId = nextDefault;
  } else {
    delete (out as { defaultOscTargetId?: string }).defaultOscTargetId;
  }
  return touchProject(out);
}

/** Replace project-level personal-library MIDI targets. */
export function updateMidiTargets<
  T extends {
    midiTargets?: MidiTarget[];
    defaultMidiTargetId?: string;
    updatedAt: string;
  },
>(
  project: T,
  targets: MidiTarget[],
  defaultMidiTargetId?: string | null,
): T {
  const nextTargets = normalizeMidiTargets(targets);
  const nextDefault =
    defaultMidiTargetId === null
      ? undefined
      : defaultMidiTargetId &&
          nextTargets.some((t) => t.id === defaultMidiTargetId)
        ? defaultMidiTargetId
        : nextTargets.some((t) => t.id === project.defaultMidiTargetId)
          ? project.defaultMidiTargetId
          : nextTargets[0]?.id;
  const out: T = {
    ...project,
    midiTargets: nextTargets,
  };
  if (nextDefault) {
    (out as { defaultMidiTargetId?: string }).defaultMidiTargetId = nextDefault;
  } else {
    delete (out as { defaultMidiTargetId?: string }).defaultMidiTargetId;
  }
  return touchProject(out);
}

/** Replace project-level raw UDP / TCP targets. The default stays valid. */
export function updateRawTargets<
  T extends {
    rawTargets?: RawTarget[];
    defaultRawTargetId?: string;
    updatedAt: string;
  },
>(project: T, targets: RawTarget[], defaultRawTargetId?: string): T {
  const rawTargets = normalizeRawTargets(targets);
  const has = (id: string | undefined) => rawTargets.some((t) => t.id === id);
  const nextDefault = [defaultRawTargetId, project.defaultRawTargetId].find(has);
  return touchProject({
    ...project,
    rawTargets,
    defaultRawTargetId: nextDefault ?? rawTargets[0]?.id,
  });
}

/** Replace the project-level grandMA3 Timecode sync binding. */
export function updateMa3Binding<
  T extends { ma3Binding?: Ma3Binding; updatedAt: string },
>(project: T, patch: Partial<Ma3Binding>): T {
  const current = normalizeMa3Binding(project.ma3Binding);
  const next = normalizeMa3Binding({ ...current, ...patch });
  return touchProject({ ...project, ma3Binding: next });
}

/** Replace the project-level Eos OSC I/O binding. */
export function updateEosBinding<
  T extends { eosBinding?: EosBinding; updatedAt: string },
>(project: T, patch: Partial<EosBinding>): T {
  const current = normalizeEosBinding(project.eosBinding);
  const next = normalizeEosBinding({ ...current, ...patch });
  return touchProject({ ...project, eosBinding: next });
}

/** Replace the project-level MagicQ follow binding. */
export function updateMagicqBinding<
  T extends { magicqBinding?: MagicqBinding; updatedAt: string },
>(project: T, patch: Partial<MagicqBinding>): T {
  const current = normalizeMagicqBinding(project.magicqBinding);
  const next = normalizeMagicqBinding({ ...current, ...patch }, current);
  return touchProject({ ...project, magicqBinding: next });
}

/** Change one desk's live Go binding (Hog or Avolites). */
export function updateDeskGoBinding<
  T extends {
    deskGo?: DeskGoBindings;
    departments: Department[];
    updatedAt: string;
  },
>(project: T, kind: DeskGoKind, patch: Partial<DeskGoBinding>): T {
  const all = normalizeDeskGoBindings(project.deskGo, project.departments);
  const next = normalizeDeskGoBinding(
    kind,
    { ...all[kind], ...patch },
    all[kind],
  );
  return touchProject({ ...project, deskGo: { ...all, [kind]: next } });
}

/** Replace the project-level Art-Net / sACN I/O binding. */
export function updateNetworkIoBinding<
  T extends { networkIo?: NetworkIoBinding; updatedAt: string },
>(project: T, patch: Partial<NetworkIoBinding>): T {
  const current = normalizeNetworkIoBinding(project.networkIo);
  const next = normalizeNetworkIoBinding({ ...current, ...patch });
  return touchProject({ ...project, networkIo: next });
}

export function touchProject<T extends { updatedAt: string }>(project: T): T {
  return { ...project, updatedAt: new Date().toISOString() };
}

export function setProjectMedia(
  project: ProjectView,
  media: MediaRef | null,
): ProjectView {
  return touchProject({ ...project, media });
}

export function renameProject<T extends { name: string; updatedAt: string }>(
  project: T,
  name: string,
): T {
  return touchProject({ ...project, name: name.trim() || project.name });
}
