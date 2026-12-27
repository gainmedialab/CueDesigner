import {
  createId,
  createSetlist,
  createSong,
  touchProject,
} from "./project.js";
import type {
  MediaRef,
  Project,
  ProjectSettings,
  ProjectView,
  ProjectViewSettings,
  Setlist,
  SetlistItem,
  Song,
  SongTiming,
} from "./types.js";

/**
 * Multi-song accessors — songs, setlists, and the single-song view adapter.
 *
 * Sections: lookup · active song / setlist · edit (add / rename / delete / step)
 *           · view adapter (projectViewForSong / applyProjectView) · media files
 */

// ── Lookup ───────────────────────────────────────────────────────────

export function getSong(project: Project, songId: string): Song | undefined {
  return project.songs.find((s) => s.id === songId);
}

/** Active song; falls back to the first song so callers never see `undefined`. */
export function getActiveSong(project: Project): Song {
  return getSong(project, project.activeSongId) ?? project.songs[0]!;
}

export function getSetlist(
  project: Project,
  setlistId: string,
): Setlist | undefined {
  return project.setlists.find((l) => l.id === setlistId);
}

/** Active setlist; falls back to the first setlist. */
export function getActiveSetlist(project: Project): Setlist {
  return getSetlist(project, project.activeSetlistId) ?? project.setlists[0]!;
}

export interface SetlistSlot {
  /** 0-based slot index inside the setlist. */
  index: number;
  item: SetlistItem;
  song: Song;
  /** Effective Start TC for this slot (per-item override wins). */
  tcStartSec: number;
}

/** Resolved slots of a setlist (items whose song is missing are skipped). */
export function setlistSlots(
  project: Project,
  setlistId: string = project.activeSetlistId,
): SetlistSlot[] {
  const list = getSetlist(project, setlistId) ?? project.setlists[0];
  if (!list) return [];
  const out: SetlistSlot[] = [];
  list.items.forEach((item) => {
    const song = getSong(project, item.songId);
    if (!song) return;
    out.push({
      index: out.length,
      item,
      song,
      tcStartSec: item.tcStartSecOverride ?? song.timecode.tcStartSec,
    });
  });
  return out;
}

/**
 * Slot index of the active song in the active setlist, or -1 when the active
 * song is not part of it (e.g. a pool song opened directly).
 */
export function activeSlotIndex(project: Project): number {
  const slots = setlistSlots(project);
  if (project.activeItemId) {
    const exact = slots.findIndex(
      (slot) =>
        slot.item.itemId === project.activeItemId &&
        slot.song.id === project.activeSongId,
    );
    if (exact >= 0) return exact;
  }
  return slots.findIndex((slot) => slot.song.id === project.activeSongId);
}

/** Display title: `02/12 · Name` style pieces for the Song Switcher. */
export function songSwitcherLabel(project: Project): {
  slot: number;
  total: number;
  title: string;
} {
  const slots = setlistSlots(project);
  const idx = activeSlotIndex(project);
  return {
    slot: idx >= 0 ? idx + 1 : 0,
    total: slots.length,
    title: getActiveSong(project).name,
  };
}

// ── Edit (all return a new Project) ──────────────────────────────────

/**
 * Switch the active song (no-op when the id is unknown). Pass `itemId` to pick
 * a specific setlist slot when the song appears more than once (reprise);
 * otherwise the first slot of that song is active.
 */
export function setActiveSong(
  project: Project,
  songId: string,
  itemId?: string,
): Project {
  if (!getSong(project, songId)) return project;
  const slotItem = itemId
    ? setlistSlots(project).find(
        (slot) => slot.item.itemId === itemId && slot.song.id === songId,
      )?.item.itemId
    : undefined;
  if (project.activeSongId === songId && project.activeItemId === slotItem) {
    return project;
  }
  const { activeItemId: _drop, ...rest } = project;
  return slotItem
    ? { ...rest, activeSongId: songId, activeItemId: slotItem }
    : { ...rest, activeSongId: songId };
}

/**
 * Step the active song by `delta` slots inside the active setlist (clamped).
 * When the active song is outside the setlist, steps from its edge.
 */
export function stepActiveSong(project: Project, delta: number): Project {
  const slots = setlistSlots(project);
  if (slots.length === 0) return project;
  const idx = activeSlotIndex(project);
  const from = idx >= 0 ? idx : delta >= 0 ? -1 : slots.length;
  const to = Math.max(0, Math.min(slots.length - 1, from + delta));
  return setActiveSong(project, slots[to]!.song.id, slots[to]!.item.itemId);
}

export interface AddSongOptions {
  name?: string;
  /** Add to the active setlist after the active song (default true). */
  addToActiveSetlist?: boolean;
  /** Make the new song active (default true). */
  activate?: boolean;
  tcStartSec?: number;
}

/** Add a blank song to the project (and, by default, the active setlist). */
export function addSong(
  project: Project,
  opts: AddSongOptions = {},
): { project: Project; song: Song } {
  const song = createSong(opts.name?.trim() || nextSongName(project), {
    tcStartSec: opts.tcStartSec,
  });
  const now = new Date().toISOString();
  let setlists = project.setlists;
  if (opts.addToActiveSetlist !== false) {
    setlists = project.setlists.map((list) => {
      if (list.id !== project.activeSetlistId) return list;
      const at = list.items.findIndex((it) =>
        project.activeItemId
          ? it.itemId === project.activeItemId
          : it.songId === project.activeSongId,
      );
      const items = [...list.items];
      const item: SetlistItem = { itemId: createId(), songId: song.id };
      if (at >= 0) items.splice(at + 1, 0, item);
      else items.push(item);
      return { ...list, items, updatedAt: now };
    });
  }
  return {
    project: touchProject({
      ...project,
      songs: [...project.songs, song],
      setlists,
      activeSongId: opts.activate === false ? project.activeSongId : song.id,
    }),
    song,
  };
}

function nextSongName(project: Project): string {
  const taken = new Set(project.songs.map((s) => s.name));
  let n = project.songs.length + 1;
  while (taken.has(`Song ${n}`)) n += 1;
  return `Song ${n}`;
}

export function renameSong(
  project: Project,
  songId: string,
  name: string,
): Project {
  const trimmed = name.trim();
  if (!trimmed) return project;
  if (!getSong(project, songId)) return project;
  return touchProject({
    ...project,
    songs: project.songs.map((s) =>
      s.id === songId ? { ...s, name: trimmed } : s,
    ),
  });
}

/**
 * Delete a song from the project and every setlist. The last remaining song
 * is never deleted. If the active song goes, the neighbouring slot in the
 * active setlist (next, else previous) takes over.
 */
export function deleteSong(project: Project, songId: string): Project {
  if (!getSong(project, songId) || project.songs.length <= 1) return project;
  let activeSongId = project.activeSongId;
  if (activeSongId === songId) {
    const slots = setlistSlots(project);
    const idx = slots.findIndex((s) => s.song.id === songId);
    const neighbour =
      (idx >= 0 ? slots[idx + 1] ?? slots[idx - 1] : undefined)?.song.id ??
      project.songs.find((s) => s.id !== songId)!.id;
    activeSongId = neighbour;
  }
  const now = new Date().toISOString();
  const { activeItemId: _dropItem, ...withoutItem } = project;
  return touchProject({
    ...(activeSongId === project.activeSongId ? project : withoutItem),
    songs: project.songs.filter((s) => s.id !== songId),
    setlists: project.setlists.map((list) =>
      list.items.some((it) => it.songId === songId)
        ? {
            ...list,
            items: list.items.filter((it) => it.songId !== songId),
            updatedAt: now,
          }
        : list,
    ),
    activeSongId,
  });
}

/** Re-point the active song at slot 1 when it is not part of `setlistId`. */
export function setActiveSetlist(project: Project, setlistId: string): Project {
  const list = getSetlist(project, setlistId);
  if (!list) return project;
  const next: Project = { ...project, activeSetlistId: setlistId };
  const slots = setlistSlots(next);
  if (slots.length === 0) return next;
  const keepItem = slots.find(
    (s) =>
      s.song.id === next.activeSongId &&
      (!next.activeItemId || s.item.itemId === next.activeItemId),
  );
  if (keepItem) return next;
  const sameSong = slots.find((s) => s.song.id === next.activeSongId);
  const target = sameSong ?? slots[0]!;
  return setActiveSong(
    { ...next, activeSongId: "" },
    target.song.id,
    target.item.itemId,
  );
}

/** Ensure at least one setlist holding every song (used by migration). */
export function ensureDefaultSetlist(project: Project): Project {
  if (project.setlists.length > 0) return project;
  const list = createSetlist(
    "Default Setlist",
    project.songs.map((s) => s.id),
  );
  return { ...project, setlists: [list], activeSetlistId: list.id };
}

// ── View adapter ─────────────────────────────────────────────────────

const TIMING_KEYS = [
  "bpm",
  "tempoMap",
  "tempoGeometry",
  "timeSignature",
  "downbeatOffsetSec",
  "timelineZoom",
] as const satisfies readonly (keyof SongTiming)[];

const GLOBAL_VIEW_KEYS = [
  "gridResolution",
  "snapEnabled",
  "metronomeEnabled",
  "metronomeVolume",
  "fps",
] as const satisfies readonly (keyof ProjectSettings)[];

/**
 * Keeps the flat settings object identity-stable while (settings, timing,
 * tcStart) are unchanged, so React effects keyed on `view.settings` do not
 * re-fire on every cue edit.
 */
const viewSettingsCache = new WeakMap<
  ProjectSettings,
  WeakMap<SongTiming, Map<number, ProjectViewSettings>>
>();

function viewSettingsFor(
  settings: ProjectSettings,
  timing: SongTiming,
  tcStartSec: number,
): ProjectViewSettings {
  let byTiming = viewSettingsCache.get(settings);
  if (!byTiming) {
    byTiming = new WeakMap();
    viewSettingsCache.set(settings, byTiming);
  }
  let byTc = byTiming.get(timing);
  if (!byTc) {
    byTc = new Map();
    byTiming.set(timing, byTc);
  }
  let flat = byTc.get(tcStartSec);
  if (!flat) {
    flat = {
      gridResolution: settings.gridResolution,
      snapEnabled: settings.snapEnabled,
      metronomeEnabled: settings.metronomeEnabled,
      metronomeVolume: settings.metronomeVolume,
      fps: settings.fps,
      bpm: timing.bpm,
      tempoMap: timing.tempoMap,
      tempoGeometry: timing.tempoGeometry,
      timeSignature: timing.timeSignature,
      downbeatOffsetSec: timing.downbeatOffsetSec,
      timelineZoom: timing.timelineZoom,
      showTcOffsetSec: tcStartSec,
    };
    byTc.set(tcStartSec, flat);
  }
  return flat;
}

/**
 * Project the document onto one song, producing the flat shape the existing
 * single-song code (cue editing, desk exports, Wing fire, metronome, tempo /
 * sections tracks, LTC/MTC generate) already understands.
 */
export function projectViewForSong(
  project: Project,
  songId: string = project.activeSongId,
): ProjectView {
  const song = getSong(project, songId) ?? getActiveSong(project);
  const tcStartSec = effectiveTcStartSec(project, song);
  return {
    schemaVersion: project.schemaVersion,
    id: project.id,
    name: project.name,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    settings: viewSettingsFor(
      project.settings,
      song.timing,
      tcStartSec,
    ),
    departments: project.departments,
    cues: song.cues,
    sections: song.sections,
    media: song.media,
    consoleTarget: project.consoleTarget,
    oscTargets: project.oscTargets,
    defaultOscTargetId: project.defaultOscTargetId,
    midiTargets: project.midiTargets,
    defaultMidiTargetId: project.defaultMidiTargetId,
    rawTargets: project.rawTargets,
    defaultRawTargetId: project.defaultRawTargetId,
    ma3Binding: project.ma3Binding,
    eosBinding: project.eosBinding,
    magicqBinding: project.magicqBinding,
    deskGo: project.deskGo,
    networkIo: project.networkIo,
    songId: song.id,
    songName: song.name,
  };
}

/** The active setlist item when it is the active song's slot and has a Start TC override. */
function activeOverrideItem(
  project: Project,
  songId: string,
): SetlistItem | null {
  if (songId !== project.activeSongId) return null;
  const slot = setlistSlots(project)[activeSlotIndex(project)];
  return slot && slot.song.id === songId && slot.item.tcStartSecOverride != null
    ? slot.item
    : null;
}

/**
 * Start TC used for the active song: its slot's override when set, else the
 * song's own Start TC. Other songs always use their own.
 */
export function effectiveTcStartSec(project: Project, song: Song): number {
  return (
    activeOverrideItem(project, song.id)?.tcStartSecOverride ??
    song.timecode.tcStartSec
  );
}

function sameTiming(a: SongTiming, b: SongTiming): boolean {
  return TIMING_KEYS.every((k) => a[k] === b[k]);
}

/**
 * Write an edited single-song view back into the document: project-wide
 * fields (name, departments, console target, grid/metronome/fps) plus the
 * view's song (media, cues, sections, timing, Start TC, name).
 * Unchanged parts keep their object identity.
 */
export function applyProjectView(
  project: Project,
  view: ProjectView,
): Project {
  const song = getSong(project, view.songId);
  if (!song) return project;
  const vs = view.settings;

  let settings = project.settings;
  if (GLOBAL_VIEW_KEYS.some((k) => settings[k] !== vs[k])) {
    settings = { ...settings };
    for (const k of GLOBAL_VIEW_KEYS) {
      (settings as unknown as Record<string, unknown>)[k] = vs[k];
    }
  }

  const nextTiming: SongTiming = {
    bpm: vs.bpm,
    tempoMap: vs.tempoMap,
    tempoGeometry: vs.tempoGeometry,
    timeSignature: vs.timeSignature,
    downbeatOffsetSec: vs.downbeatOffsetSec,
    timelineZoom: vs.timelineZoom,
  };
  const timing = sameTiming(song.timing, nextTiming) ? song.timing : nextTiming;
  // Editing the view's Start TC edits the slot override when the active slot
  // has one; otherwise the song's own Start TC.
  const activeItem = activeOverrideItem(project, song.id);
  const effectiveStart = effectiveTcStartSec(project, song);
  const startChanged = effectiveStart !== vs.showTcOffsetSec;
  const editOverride = startChanged && activeItem != null;
  const timecode =
    !startChanged || editOverride
      ? song.timecode
      : { ...song.timecode, tcStartSec: vs.showTcOffsetSec };

  const songChanged =
    song.cues !== view.cues ||
    song.sections !== view.sections ||
    song.media !== view.media ||
    song.timing !== timing ||
    song.timecode !== timecode ||
    song.name !== view.songName;

  const nextSong: Song = songChanged
    ? {
        ...song,
        name: view.songName,
        media: view.media,
        cues: view.cues,
        sections: view.sections,
        timing,
        timecode,
      }
    : song;

  const setlists = editOverride
    ? project.setlists.map((l) => ({
        ...l,
        items: l.items.map((it) =>
          it.itemId === activeItem!.itemId
            ? { ...it, tcStartSecOverride: Math.max(0, vs.showTcOffsetSec) }
            : it,
        ),
      }))
    : project.setlists;

  const unchanged =
    nextSong === song &&
    setlists === project.setlists &&
    settings === project.settings &&
    project.name === view.name &&
    project.departments === view.departments &&
    project.consoleTarget === view.consoleTarget &&
    project.oscTargets === view.oscTargets &&
    project.defaultOscTargetId === view.defaultOscTargetId &&
    project.midiTargets === view.midiTargets &&
    project.defaultMidiTargetId === view.defaultMidiTargetId &&
    project.rawTargets === view.rawTargets &&
    project.defaultRawTargetId === view.defaultRawTargetId &&
    project.ma3Binding === view.ma3Binding &&
    project.eosBinding === view.eosBinding &&
    project.magicqBinding === view.magicqBinding &&
    project.deskGo === view.deskGo &&
    project.networkIo === view.networkIo &&
    project.updatedAt === view.updatedAt;
  if (unchanged) return project;

  return {
    ...project,
    name: view.name,
    updatedAt: view.updatedAt,
    settings,
    departments: view.departments,
    consoleTarget: view.consoleTarget,
    oscTargets: view.oscTargets,
    defaultOscTargetId: view.defaultOscTargetId,
    midiTargets: view.midiTargets,
    defaultMidiTargetId: view.defaultMidiTargetId,
    rawTargets: view.rawTargets,
    defaultRawTargetId: view.defaultRawTargetId,
    ma3Binding: view.ma3Binding,
    eosBinding: view.eosBinding,
    magicqBinding: view.magicqBinding,
    deskGo: view.deskGo,
    networkIo: view.networkIo,
    setlists,
    songs:
      nextSong === song
        ? project.songs
        : project.songs.map((s) => (s.id === song.id ? nextSong : s)),
  };
}

// ── Media files (desktop Media folder) ───────────────────────────────

/** Sibling Media folder name for a project file, e.g. `Tour_Media`. */
export function mediaFolderNameForProject(projectFilename: string): string {
  const base = projectFilename
    .replace(/^.*[\\/]/, "")
    .replace(/\.(socd|cueproj\.json|json)$/i, "");
  const safe = base.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
  return `${safe || "show"}_Media`;
}

function safeMediaFileName(name: string): string {
  const cleaned = name
    .replace(/^.*[\\/]/, "")
    .replace(/[^\w. -]+/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return cleaned || "track";
}

/**
 * Give every song's media a unique `file` name for the Media folder.
 * Existing `file` values are kept; collisions get a short id suffix.
 */
export function ensureMediaFileNames(project: Project): Project {
  const used = new Set<string>();
  for (const song of project.songs) {
    const f = song.media?.file;
    if (f) used.add(f.toLowerCase());
  }
  let changed = false;
  const songs = project.songs.map((song) => {
    const media = song.media;
    if (!media || media.file) return song;
    let file = safeMediaFileName(media.name);
    if (used.has(file.toLowerCase())) {
      const dot = file.lastIndexOf(".");
      const stem = dot > 0 ? file.slice(0, dot) : file;
      const ext = dot > 0 ? file.slice(dot) : "";
      file = `${stem}-${media.id.replace(/[^\w]/g, "").slice(0, 6) || "x"}${ext}`;
      let n = 2;
      while (used.has(file.toLowerCase())) {
        file = `${stem}-${media.id.slice(0, 6)}-${n}${ext}`;
        n += 1;
      }
    }
    used.add(file.toLowerCase());
    changed = true;
    const next: MediaRef = { ...media, file };
    return { ...song, media: next };
  });
  return changed ? { ...project, songs } : project;
}
