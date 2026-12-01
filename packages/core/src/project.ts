import {
  DEFAULT_CONSOLE_TARGET,
  normalizeConsoleTarget,
  type ConsoleTarget,
} from "./deskPack.js";
import { createSeededDepartments } from "./departments.js";
import {
  normalizeTempoMap,
  rebaseTempoMapDownbeat,
  syncTempoMapPrimaryBpm,
} from "./tempoMap.js";
import {
  PROJECT_SCHEMA_VERSION,
  type MediaRef,
  type Project,
  type ProjectSettings,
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

export function defaultSettings(): ProjectSettings {
  return {
    bpm: 120,
    tempoMap: [{ tAbs: 0, bpm: 120 }],
    tempoGeometry: "cubase",
    timeSignature: [4, 4],
    downbeatOffsetSec: 0,
    gridResolution: "1/4",
    snapEnabled: true,
    timelineZoom: 1,
    metronomeEnabled: false,
    metronomeVolume: 0.5,
    fps: "25",
    showTcOffsetSec: 0,
  };
}

export function updateSettings(
  project: Project,
  patch: Partial<ProjectSettings>,
): Project {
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
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: createId(),
    name,
    createdAt: now,
    updatedAt: now,
    settings: defaultSettings(),
    departments: createSeededDepartments(createId),
    cues: [],
    sections: [],
    media: null,
    consoleTarget: { ...DEFAULT_CONSOLE_TARGET },
  };
}

/** Update project-level console desk target (Wing + IP/port + dry-run). */
export function updateConsoleTarget(
  project: Project,
  patch: Partial<ConsoleTarget>,
): Project {
  const current = normalizeConsoleTarget(project.consoleTarget);
  const next = normalizeConsoleTarget({ ...current, ...patch });
  return touchProject({ ...project, consoleTarget: next });
}

export function touchProject(project: Project): Project {
  return { ...project, updatedAt: new Date().toISOString() };
}

export function setProjectMedia(
  project: Project,
  media: MediaRef | null,
): Project {
  return touchProject({ ...project, media });
}

export function renameProject(project: Project, name: string): Project {
  return touchProject({ ...project, name: name.trim() || project.name });
}
