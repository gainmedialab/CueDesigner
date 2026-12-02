import { createId, touchProject } from "./project.js";
import {
  activeSlotIndex,
  getActiveSetlist,
  getSetlist,
  getSong,
  setActiveSetlist,
  setActiveSong,
  setlistSlots,
} from "./song.js";
import type { Project, Setlist, SetlistItem } from "./types.js";

/**
 * Named setlists + membership edits (Phase B). Every setlist references songs
 * by id, so removing a song from a setlist never deletes the song or its cues.
 *
 * Sections: stats · membership (add / remove / reorder) · named setlists
 *           (new / duplicate / rename / delete / save-as)
 */

// ── Stats ────────────────────────────────────────────────────────────

export interface SetlistStats {
  songCount: number;
  /** Sum of the songs' audio durations (slots counted once each). */
  durationSec: number;
  cueCount: number;
}

export function setlistStats(
  project: Project,
  setlistId: string = project.activeSetlistId,
): SetlistStats {
  const slots = setlistSlots(project, setlistId);
  let durationSec = 0;
  let cueCount = 0;
  for (const slot of slots) {
    durationSec += slot.song.media?.durationSec ?? 0;
    cueCount += slot.song.cues.length;
  }
  return { songCount: slots.length, durationSec, cueCount };
}

/** Setlists that reference `songId` (for the All Songs pool tags). */
export function setlistsReferencingSong(
  project: Project,
  songId: string,
): Setlist[] {
  return project.setlists.filter((list) =>
    list.items.some((it) => it.songId === songId),
  );
}

// ── Membership ───────────────────────────────────────────────────────

function mapSetlist(
  project: Project,
  setlistId: string,
  fn: (list: Setlist) => Setlist,
): Project {
  if (!getSetlist(project, setlistId)) return project;
  const now = new Date().toISOString();
  return touchProject({
    ...project,
    setlists: project.setlists.map((list) =>
      list.id === setlistId ? { ...fn(list), updatedAt: now } : list,
    ),
  });
}

export interface AddToSetlistOptions {
  /** Target setlist (default: the active one). */
  setlistId?: string;
  /** 0-based insert position; omitted = append. */
  index?: number;
}

/** Add a pool song to a setlist as a new slot (reprises are allowed). */
export function addSongToSetlist(
  project: Project,
  songId: string,
  opts: AddToSetlistOptions = {},
): { project: Project; item: SetlistItem | null } {
  const setlistId = opts.setlistId ?? project.activeSetlistId;
  if (!getSong(project, songId) || !getSetlist(project, setlistId)) {
    return { project, item: null };
  }
  const item: SetlistItem = { itemId: createId(), songId };
  const next = mapSetlist(project, setlistId, (list) => {
    const items = [...list.items];
    const at =
      opts.index == null
        ? items.length
        : Math.max(0, Math.min(items.length, Math.floor(opts.index)));
    items.splice(at, 0, item);
    return { ...list, items };
  });
  return { project: next, item };
}

/**
 * Remove one slot from a setlist. The song stays in the project. When the
 * active slot of the active setlist is removed, the neighbouring slot (next,
 * else previous) becomes active; an emptied setlist keeps the active song.
 */
export function removeSetlistItem(
  project: Project,
  itemId: string,
  setlistId: string = project.activeSetlistId,
): Project {
  const list = getSetlist(project, setlistId);
  if (!list || !list.items.some((it) => it.itemId === itemId)) return project;

  const wasActive =
    setlistId === project.activeSetlistId &&
    setlistSlots(project).some(
      (slot) =>
        slot.item.itemId === itemId &&
        slot.song.id === project.activeSongId &&
        (!project.activeItemId || project.activeItemId === itemId),
    );
  const neighbourSlots = setlistSlots(project, setlistId);
  const at = neighbourSlots.findIndex((s) => s.item.itemId === itemId);

  let next = mapSetlist(project, setlistId, (l) => ({
    ...l,
    items: l.items.filter((it) => it.itemId !== itemId),
  }));
  if (wasActive) {
    const neighbour = neighbourSlots[at + 1] ?? neighbourSlots[at - 1];
    if (neighbour) {
      next = setActiveSong(next, neighbour.song.id, neighbour.item.itemId);
    }
  } else if (next.activeItemId === itemId) {
    const { activeItemId: _drop, ...rest } = next;
    next = rest;
  }
  return next;
}

/** Move a slot to `toIndex` (0-based, in the list *after* removing the slot). */
export function moveSetlistItem(
  project: Project,
  itemId: string,
  toIndex: number,
  setlistId: string = project.activeSetlistId,
): Project {
  const list = getSetlist(project, setlistId);
  if (!list) return project;
  const from = list.items.findIndex((it) => it.itemId === itemId);
  if (from < 0) return project;
  const to = Math.max(0, Math.min(list.items.length - 1, Math.floor(toIndex)));
  if (to === from) return project;
  return mapSetlist(project, setlistId, (l) => {
    const items = [...l.items];
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved!);
    return { ...l, items };
  });
}

// ── Named setlists ───────────────────────────────────────────────────

function uniqueSetlistName(project: Project, wanted: string): string {
  const base = wanted.trim() || "Setlist";
  const taken = new Set(project.setlists.map((l) => l.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let n = 2;
  while (taken.has(`${base} ${n}`.toLowerCase())) n += 1;
  return `${base} ${n}`;
}

export interface NewSetlistOptions {
  /** Songs to seed the list with (default: just the active song). */
  songIds?: readonly string[];
  /** Make it the active setlist (default true). */
  activate?: boolean;
}

/** `+ New Setlist…` — a new named list; by default seeded with the active song. */
export function createNamedSetlist(
  project: Project,
  name: string,
  opts: NewSetlistOptions = {},
): { project: Project; setlist: Setlist } {
  const songIds = (opts.songIds ?? [project.activeSongId]).filter((id) =>
    getSong(project, id),
  );
  const setlist: Setlist = {
    id: createId(),
    name: uniqueSetlistName(project, name),
    items: songIds.map((songId) => ({ itemId: createId(), songId })),
    updatedAt: new Date().toISOString(),
  };
  let next = touchProject({
    ...project,
    setlists: [...project.setlists, setlist],
  });
  if (opts.activate !== false) next = setActiveSetlist(next, setlist.id);
  return { project: next, setlist };
}

/** Copy a setlist (fresh slot ids; songs are shared, nothing is cloned). */
export function duplicateSetlist(
  project: Project,
  setlistId: string,
  opts: { name?: string; activate?: boolean } = {},
): { project: Project; setlist: Setlist } | null {
  const source = getSetlist(project, setlistId);
  if (!source) return null;
  const setlist: Setlist = {
    id: createId(),
    name: uniqueSetlistName(project, opts.name ?? `${source.name} copy`),
    items: source.items.map((it) => ({ ...it, itemId: createId() })),
    updatedAt: new Date().toISOString(),
  };
  const at = project.setlists.findIndex((l) => l.id === setlistId);
  const setlists = [...project.setlists];
  setlists.splice(at + 1, 0, setlist);
  let next = touchProject({ ...project, setlists });
  if (opts.activate) next = setActiveSetlist(next, setlist.id);
  return { project: next, setlist };
}

/**
 * `Save Current Order As…` — fork the active setlist's current order into a
 * new named setlist and switch to it (the active slot is kept).
 */
export function saveSetlistAs(
  project: Project,
  name: string,
): { project: Project; setlist: Setlist } {
  const source = getActiveSetlist(project);
  const activeItem = setlistSlots(project)[activeSlotIndex(project)]?.item;
  const copy = duplicateSetlist(project, source.id, { name })!;
  let next = setActiveSetlist(copy.project, copy.setlist.id);
  const at = activeItem
    ? source.items.findIndex((it) => it.itemId === activeItem.itemId)
    : -1;
  const mapped = at >= 0 ? copy.setlist.items[at] : undefined;
  if (mapped) next = setActiveSong(next, mapped.songId, mapped.itemId);
  return { project: next, setlist: copy.setlist };
}

export function renameSetlist(
  project: Project,
  setlistId: string,
  name: string,
): Project {
  const trimmed = name.trim();
  if (!trimmed) return project;
  return mapSetlist(project, setlistId, (list) => ({ ...list, name: trimmed }));
}

/**
 * Delete a setlist (songs untouched). The last setlist is never deleted; when
 * the active one goes, the neighbouring list is recalled.
 */
export function deleteSetlist(project: Project, setlistId: string): Project {
  if (!getSetlist(project, setlistId) || project.setlists.length <= 1) {
    return project;
  }
  const at = project.setlists.findIndex((l) => l.id === setlistId);
  const setlists = project.setlists.filter((l) => l.id !== setlistId);
  let next = touchProject({ ...project, setlists });
  if (project.activeSetlistId === setlistId) {
    const fallback = setlists[Math.min(at, setlists.length - 1)]!;
    next = setActiveSetlist(next, fallback.id);
  }
  return next;
}
