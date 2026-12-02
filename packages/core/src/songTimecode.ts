import { touchProject } from "./project.js";
import { getActiveSetlist, setlistSlots } from "./song.js";
import type {
  Project,
  ProjectSettings,
  Setlist,
  Song,
  TcMatchScope,
} from "./types.js";

/**
 * Song Timecode Map (Phase C): which show-TC range selects which song, and the
 * pure matcher + stability gate that live LTC/MTC auto-select uses.
 *
 * Everything here works in show seconds (frames already converted with the
 * project FPS, incl. drop-frame, by `syncFrameToShowSeconds`).
 */

/** Consecutive valid frames that must agree before a song switch fires. */
export const TC_SELECT_STABLE_FRAMES = 3;
/** Seconds added after the last cue / audio end when End TC is derived. */
export const TC_DERIVED_END_TAIL_SEC = 5;
const EPS = 1e-6;

// ── Windows ──────────────────────────────────────────────────────────

export interface SongTcWindow {
  /** 1-based position in the scope list. */
  slot: number;
  /** Setlist item id, or `song:<songId>` for pool songs outside the setlist. */
  itemId: string;
  songId: string;
  name: string;
  startSec: number;
  preRollSec: number;
  /** `max(0, start - preRoll)`. */
  windowStartSec: number;
  endSec: number;
  /** True when End TC is derived from audio length / last cue. */
  endDerived: boolean;
  /** False when `tcTriggerEnabled === false` (ignored by incoming TC). */
  triggerEnabled: boolean;
  /** True when this slot's Start TC comes from a setlist-item override. */
  overridden: boolean;
  /** Same song is used by more than one slot of the setlist. */
  reprise: boolean;
}

/** Derived or explicit End TC of `song` when it starts at `startSec`. */
export function songTcEnd(
  song: Song,
  startSec: number,
): { endSec: number; derived: boolean } {
  const explicit = song.timecode.tcEndSec;
  if (explicit != null && explicit > startSec) {
    return { endSec: explicit, derived: false };
  }
  const lastCue = song.cues.reduce((m, c) => Math.max(m, c.tAbs), 0);
  const length = Math.max(
    song.media?.durationSec ?? 0,
    lastCue + TC_DERIVED_END_TAIL_SEC,
  );
  return { endSec: startSec + length, derived: true };
}

function windowFor(
  song: Song,
  slot: number,
  itemId: string,
  startSec: number,
  overridden: boolean,
  reprise: boolean,
): SongTcWindow {
  const preRollSec = Math.max(0, song.timecode.tcPreRollSec ?? 0);
  const end = songTcEnd(song, startSec);
  return {
    slot,
    itemId,
    songId: song.id,
    name: song.name,
    startSec,
    preRollSec,
    windowStartSec: Math.max(0, startSec - preRollSec),
    endSec: end.endSec,
    endDerived: end.derived,
    triggerEnabled: song.timecode.tcTriggerEnabled !== false,
    overridden,
    reprise,
  };
}

/** Windows of the active setlist's slots (reprises included), in order. */
export function setlistTcWindows(
  project: Project,
  setlistId: string = project.activeSetlistId,
): SongTcWindow[] {
  const slots = setlistSlots(project, setlistId);
  const counts = new Map<string, number>();
  for (const s of slots) counts.set(s.song.id, (counts.get(s.song.id) ?? 0) + 1);
  return slots.map((s) =>
    windowFor(
      s.song,
      s.index + 1,
      s.item.itemId,
      s.tcStartSec,
      s.item.tcStartSecOverride != null,
      (counts.get(s.song.id) ?? 0) > 1,
    ),
  );
}

/**
 * Windows the matcher may select from: the active setlist, plus (scope
 * `allSongs`) every pool song outside it, using its own Start TC.
 */
export function songTcWindows(
  project: Project,
  scope: TcMatchScope = project.settings.tcMatchScope,
): SongTcWindow[] {
  const windows = setlistTcWindows(project);
  if (scope !== "allSongs") return windows;
  const inSet = new Set(windows.map((w) => w.songId));
  for (const song of project.songs) {
    if (inSet.has(song.id)) continue;
    windows.push(
      windowFor(
        song,
        windows.length + 1,
        `song:${song.id}`,
        song.timecode.tcStartSec,
        false,
        false,
      ),
    );
  }
  return windows;
}

// ── Validation ───────────────────────────────────────────────────────

export interface SongTcIssue {
  itemId: string;
  /** `overlap`: ranges intersect. `preroll`: pre-roll reaches into another song. */
  kind: "overlap" | "preroll";
  withItemId: string;
  withName: string;
  withSlot: number;
}

/** Overlap / pre-roll conflicts among trigger-enabled windows. */
export function songTcIssues(windows: readonly SongTcWindow[]): SongTcIssue[] {
  const live = windows.filter((w) => w.triggerEnabled);
  const out: SongTcIssue[] = [];
  for (const a of live) {
    for (const b of live) {
      if (a === b) continue;
      if (a.startSec < b.endSec - EPS && b.startSec < a.endSec - EPS) {
        out.push({
          itemId: a.itemId,
          kind: "overlap",
          withItemId: b.itemId,
          withName: b.name,
          withSlot: b.slot,
        });
      } else if (
        a.preRollSec > 0 &&
        a.windowStartSec < b.endSec - EPS &&
        b.startSec < a.startSec &&
        a.windowStartSec > b.startSec - EPS
      ) {
        out.push({
          itemId: a.itemId,
          kind: "preroll",
          withItemId: b.itemId,
          withName: b.name,
          withSlot: b.slot,
        });
      }
    }
  }
  return out;
}

// ── Matcher ──────────────────────────────────────────────────────────

export interface TcMatch {
  window: SongTcWindow;
  /** `preroll`: before Start TC (song staged at tAbs 0). */
  phase: "preroll" | "in";
  /** File-relative position for `showSec` (0 during pre-roll). */
  entryTAbs: number;
  /** Seconds until Start TC while in pre-roll, else 0. */
  preRollRemainingSec: number;
}

function toMatch(window: SongTcWindow, showSec: number): TcMatch {
  const inPreRoll = showSec + EPS < window.startSec;
  return {
    window,
    phase: inPreRoll ? "preroll" : "in",
    entryTAbs: Math.max(0, showSec - window.startSec),
    preRollRemainingSec: inPreRoll ? window.startSec - showSec : 0,
  };
}

function contains(w: SongTcWindow, showSec: number): boolean {
  return showSec + EPS >= w.windowStartSec && showSec < w.endSec - EPS;
}

/**
 * Pick the song for `showSec`. The current song wins while its window still
 * contains the time (hysteresis). Otherwise: the candidate whose Start TC is
 * closest at-or-before `showSec`; failing that the nearest upcoming
 * (pre-roll). Exact ties go to the earliest slot. Null = dead air.
 */
export function matchSongForTc(
  windows: readonly SongTcWindow[],
  showSec: number,
  currentItemId?: string | null,
): TcMatch | null {
  if (!Number.isFinite(showSec) || showSec < 0) return null;
  const live = windows.filter((w) => w.triggerEnabled);
  if (currentItemId) {
    const cur = live.find((w) => w.itemId === currentItemId);
    if (cur && contains(cur, showSec)) return toMatch(cur, showSec);
  }
  const hits = live.filter((w) => contains(w, showSec));
  if (hits.length === 0) return null;
  const started = hits.filter((w) => w.startSec <= showSec + EPS);
  const pool = started.length > 0 ? started : hits;
  let best = pool[0]!;
  for (const w of pool) {
    const better =
      started.length > 0
        ? w.startSec > best.startSec + EPS
        : w.startSec < best.startSec - EPS;
    const tie = Math.abs(w.startSec - best.startSec) <= EPS && w.slot < best.slot;
    if (better || tie) best = w;
  }
  return toMatch(best, showSec);
}

export type TcSelectDecision =
  | { kind: "none" }
  | { kind: "stay"; match: TcMatch }
  | { kind: "pending"; match: TcMatch; frames: number }
  | { kind: "switch"; match: TcMatch };

/**
 * Stability gate around {@link matchSongForTc}: a different song is only
 * selected after `stableFrames` consecutive frames resolve to it, so a single
 * corrupt LTC frame or scrub cannot thrash the UI. Feed it once per valid
 * (locked) timecode frame.
 */
export class SongTcSelector {
  private pendingId: string | null = null;
  private pendingFrames = 0;
  readonly stableFrames: number;

  constructor(stableFrames: number = TC_SELECT_STABLE_FRAMES) {
    this.stableFrames = Math.max(1, Math.floor(stableFrames));
  }

  reset(): void {
    this.pendingId = null;
    this.pendingFrames = 0;
  }

  update(
    windows: readonly SongTcWindow[],
    showSec: number,
    currentItemId?: string | null,
  ): TcSelectDecision {
    const match = matchSongForTc(windows, showSec, currentItemId);
    if (!match) {
      this.reset();
      return { kind: "none" };
    }
    if (match.window.itemId === currentItemId) {
      this.reset();
      return { kind: "stay", match };
    }
    if (this.pendingId === match.window.itemId) {
      this.pendingFrames += 1;
    } else {
      this.pendingId = match.window.itemId;
      this.pendingFrames = 1;
    }
    if (this.pendingFrames >= this.stableFrames) {
      this.reset();
      return { kind: "switch", match };
    }
    return { kind: "pending", match, frames: this.pendingFrames };
  }
}

// ── Edits (all return a new Project) ─────────────────────────────────

function mapSong(
  project: Project,
  songId: string,
  fn: (song: Song) => Song,
): Project {
  let changed = false;
  const songs = project.songs.map((s) => {
    if (s.id !== songId) return s;
    const next = fn(s);
    if (next !== s) changed = true;
    return next;
  });
  return changed ? touchProject({ ...project, songs }) : project;
}

function mapActiveSetlist(
  project: Project,
  fn: (list: Setlist) => Setlist,
): Project {
  const active = getActiveSetlist(project);
  const next = fn(active);
  if (next === active) return project;
  return touchProject({
    ...project,
    setlists: project.setlists.map((l) => (l.id === active.id ? next : l)),
  });
}

const clampSec = (n: number): number =>
  Number.isFinite(n) ? Math.max(0, n) : 0;

/**
 * Set the Start TC of one slot in the active setlist. A song used once edits
 * the song's own Start TC (and drops a stale override); a reprise slot gets a
 * per-slot override so each pass can sit at its own TC.
 */
export function setSlotStartTc(
  project: Project,
  itemId: string,
  startSec: number,
): Project {
  const active = getActiveSetlist(project);
  const item = active.items.find((i) => i.itemId === itemId);
  if (!item) return project;
  const sec = clampSec(startSec);
  const uses = active.items.filter((i) => i.songId === item.songId).length;
  if (uses > 1) {
    if (item.tcStartSecOverride === sec) return project;
    return mapActiveSetlist(project, (list) => ({
      ...list,
      items: list.items.map((i) =>
        i.itemId === itemId ? { ...i, tcStartSecOverride: sec } : i,
      ),
    }));
  }
  let next = mapSong(project, item.songId, (s) =>
    s.timecode.tcStartSec === sec
      ? s
      : { ...s, timecode: { ...s.timecode, tcStartSec: sec } },
  );
  if (item.tcStartSecOverride != null) next = clearSlotStartOverride(next, itemId);
  return next;
}

/** Set a song's own Start TC (pool songs outside the setlist, or single-use slots). */
export function setSongTcStart(
  project: Project,
  songId: string,
  startSec: number,
): Project {
  const sec = clampSec(startSec);
  return mapSong(project, songId, (s) =>
    s.timecode.tcStartSec === sec
      ? s
      : { ...s, timecode: { ...s.timecode, tcStartSec: sec } },
  );
}

/** Drop a slot's Start TC override (the song's own Start TC applies again). */
export function clearSlotStartOverride(
  project: Project,
  itemId: string,
): Project {
  return mapActiveSetlist(project, (list) => {
    if (!list.items.some((i) => i.itemId === itemId && i.tcStartSecOverride != null)) {
      return list;
    }
    return {
      ...list,
      items: list.items.map((i) => {
        if (i.itemId !== itemId) return i;
        const { tcStartSecOverride: _drop, ...rest } = i;
        return rest;
      }),
    };
  });
}

/** Pre-roll seconds before Start TC that already select the song (0 = none). */
export function setSongTcPreRoll(
  project: Project,
  songId: string,
  preRollSec: number,
): Project {
  const sec = clampSec(preRollSec);
  return mapSong(project, songId, (s) => {
    if ((s.timecode.tcPreRollSec ?? 0) === sec) return s;
    const { tcPreRollSec: _drop, ...rest } = s.timecode;
    return { ...s, timecode: sec > 0 ? { ...rest, tcPreRollSec: sec } : rest };
  });
}

/** Explicit End TC (show seconds); `null` goes back to the derived end. */
export function setSongTcEnd(
  project: Project,
  songId: string,
  endSec: number | null,
): Project {
  return mapSong(project, songId, (s) => {
    const { tcEndSec: _drop, ...rest } = s.timecode;
    if (endSec == null || !(endSec > 0)) {
      return s.timecode.tcEndSec == null ? s : { ...s, timecode: rest };
    }
    if (s.timecode.tcEndSec === endSec) return s;
    return { ...s, timecode: { ...rest, tcEndSec: endSec } };
  });
}

/** Include / exclude a song from incoming-TC matching. */
export function setSongTcTrigger(
  project: Project,
  songId: string,
  enabled: boolean,
): Project {
  return mapSong(project, songId, (s) => {
    if ((s.timecode.tcTriggerEnabled !== false) === enabled) return s;
    const { tcTriggerEnabled: _drop, ...rest } = s.timecode;
    return {
      ...s,
      timecode: enabled ? rest : { ...rest, tcTriggerEnabled: false },
    };
  });
}

/**
 * One-click standard live layout: slot 1 at `firstSec`, then every
 * `stepSec` (default 1 h): 01:00:00:00, 02:00:00:00, … Explicit End TCs are
 * kept; reprise slots receive per-slot overrides.
 */
export function autoSpaceSongStarts(
  project: Project,
  stepSec: number = 3600,
  firstSec: number = stepSec,
): Project {
  const active = getActiveSetlist(project);
  const slots = setlistSlots(project);
  const seen = new Set<string>();
  const startBySong = new Map<string, number>();
  const overrideByItem = new Map<string, number>();
  slots.forEach((slot, i) => {
    const start = firstSec + i * stepSec;
    if (seen.has(slot.song.id)) overrideByItem.set(slot.item.itemId, start);
    else {
      seen.add(slot.song.id);
      startBySong.set(slot.song.id, start);
    }
  });
  const songs = project.songs.map((s) => {
    const start = startBySong.get(s.id);
    return start == null || s.timecode.tcStartSec === start
      ? s
      : { ...s, timecode: { ...s.timecode, tcStartSec: start } };
  });
  const items = active.items.map((it) => {
    const { tcStartSecOverride: _drop, ...rest } = it;
    const ov = overrideByItem.get(it.itemId);
    return ov == null ? rest : { ...rest, tcStartSecOverride: ov };
  });
  return touchProject({
    ...project,
    songs,
    setlists: project.setlists.map((l) =>
      l.id === active.id ? { ...l, items } : l,
    ),
  });
}

export type TcPrefsPatch = Partial<
  Pick<
    ProjectSettings,
    "tcAutoSelect" | "tcMatchScope" | "audioWhileChase" | "songEndBehavior"
  >
>;

/** Project-level TC auto-select preferences. */
export function setTcPrefs(project: Project, patch: TcPrefsPatch): Project {
  const keys = Object.keys(patch) as (keyof TcPrefsPatch)[];
  if (keys.every((k) => project.settings[k] === patch[k])) return project;
  return touchProject({
    ...project,
    settings: { ...project.settings, ...patch },
  });
}
