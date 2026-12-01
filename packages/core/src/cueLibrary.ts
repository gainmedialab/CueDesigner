/**
 * Personal cue template library — project-agnostic templates capturing
 * console actions + sensible cue fields for save/recall across shows.
 */
import { cloneCueConsole } from "./deskPack.js";
import { createCue } from "./cues.js";
import type { Cue, CueConsole } from "./types.js";

/** One saved cue template in the user library (not tied to a project). */
export type CueLibraryEntry = {
  id: string;
  /** User-facing library name (search primary). */
  name: string;
  createdAt: string;
  updatedAt: string;
  /** Template fields applied when inserting / replacing. */
  label: string;
  note?: string;
  fadeSec?: number;
  fields?: Record<string, string | number | boolean>;
  /** Ordered console actions (Wing pack, etc.); omitted when empty. */
  console?: CueConsole;
};

export type CueLibraryStore = {
  version: 1;
  entries: CueLibraryEntry[];
};

export const EMPTY_CUE_LIBRARY: CueLibraryStore = {
  version: 1,
  entries: [],
};

/** Normalize a library name — trim + collapse whitespace; empty → "". */
export function normalizeLibraryName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Capture a cue as a library template.
 * Copies label/note/fade/fields/console; drops show-specific time/dept/ids.
 */
export function captureCueToLibrary(
  cue: Cue,
  name: string,
  idFactory: () => string,
  now: () => string = () => new Date().toISOString(),
): CueLibraryEntry {
  const stamp = now();
  const entryName = normalizeLibraryName(name) || cue.label.trim() || "Cue";
  const entry: CueLibraryEntry = {
    id: idFactory(),
    name: entryName,
    createdAt: stamp,
    updatedAt: stamp,
    label: cue.label.trim() || "Cue",
  };
  if (cue.note != null && cue.note !== "") entry.note = cue.note;
  if (cue.fadeSec != null && Number.isFinite(cue.fadeSec)) {
    entry.fadeSec = cue.fadeSec;
  }
  if (cue.fields && Object.keys(cue.fields).length > 0) {
    entry.fields = { ...cue.fields };
  }
  if (cue.console && cue.console.actions.length > 0) {
    entry.console = cloneCueConsole(cue.console);
  }
  return entry;
}

/** Insert or replace an entry by id; newest-first for insert. */
export function upsertLibraryEntry(
  store: CueLibraryStore,
  entry: CueLibraryEntry,
): CueLibraryStore {
  const idx = store.entries.findIndex((e) => e.id === entry.id);
  if (idx < 0) {
    return { version: 1, entries: [entry, ...store.entries] };
  }
  const next = [...store.entries];
  next[idx] = entry;
  return { version: 1, entries: next };
}

export function removeLibraryEntry(
  store: CueLibraryStore,
  id: string,
): CueLibraryStore {
  return {
    version: 1,
    entries: store.entries.filter((e) => e.id !== id),
  };
}

export function renameLibraryEntry(
  store: CueLibraryStore,
  id: string,
  name: string,
  now: () => string = () => new Date().toISOString(),
): CueLibraryStore {
  const normalized = normalizeLibraryName(name);
  if (!normalized) return store;
  const idx = store.entries.findIndex((e) => e.id === id);
  if (idx < 0) return store;
  const next = [...store.entries];
  next[idx] = { ...next[idx]!, name: normalized, updatedAt: now() };
  return { version: 1, entries: next };
}

/** Case-insensitive search over name, label, note, pack id, action ids. */
export function searchCueLibrary(
  entries: readonly CueLibraryEntry[],
  query: string,
): CueLibraryEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...entries];
  return entries.filter((e) => {
    const hay = [
      e.name,
      e.label,
      e.note ?? "",
      e.console?.packId ?? "",
      ...(e.console?.actions.map((a) => a.actionId) ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

/** One-line summary for list rows: `Wing · 3 actions` or `No console`. */
export function summarizeLibraryEntry(entry: CueLibraryEntry): string {
  const n = entry.console?.actions.length ?? 0;
  if (n === 0) return "No console";
  const pack =
    entry.console?.packId === "wing"
      ? "Wing"
      : entry.console?.packId ?? "Console";
  return n === 1 ? `${pack} · 1 action` : `${pack} · ${n} actions`;
}

export type ApplyLibraryMode = "actions" | "template";

/**
 * Apply a library entry onto an existing cue.
 * - `actions`: replace console only (clear if entry has none)
 * - `template`: also copy label/note/fade/fields
 * Fresh console row ids so the inspector can edit independently.
 */
export function applyLibraryEntryToCue(
  cue: Cue,
  entry: CueLibraryEntry,
  mode: ApplyLibraryMode = "template",
  idFactory: () => string,
): Cue {
  let next: Cue = { ...cue };
  if (mode === "template") {
    next = {
      ...next,
      label: entry.label.trim() || next.label,
      note: entry.note,
      fadeSec: entry.fadeSec,
      fields: entry.fields ? { ...entry.fields } : undefined,
    };
  }
  if (entry.console && entry.console.actions.length > 0) {
    next = {
      ...next,
      console: {
        packId: entry.console.packId,
        actions: entry.console.actions.map((a) => ({
          id: idFactory(),
          actionId: a.actionId,
          params: { ...a.params },
        })),
      },
    };
  } else if (next.console) {
    next = { ...next, console: undefined };
  }
  return next;
}

/**
 * Build a createCue draft from a library entry at a given time/department.
 * New console action row ids via idFactory.
 */
export function draftCueFromLibraryEntry(input: {
  entry: CueLibraryEntry;
  id: string;
  tAbs: number;
  departmentId: string;
  cueNoDept: string;
  idFactory: () => string;
}): Omit<Cue, "ordinalGlobal"> {
  const { entry } = input;
  let console: CueConsole | undefined;
  if (entry.console && entry.console.actions.length > 0) {
    console = {
      packId: entry.console.packId,
      actions: entry.console.actions.map((a) => ({
        id: input.idFactory(),
        actionId: a.actionId,
        params: { ...a.params },
      })),
    };
  }
  return createCue({
    id: input.id,
    tAbs: input.tAbs,
    departmentId: input.departmentId,
    cueNoDept: input.cueNoDept,
    label: entry.label,
    note: entry.note,
    fadeSec: entry.fadeSec,
    fields: entry.fields ? { ...entry.fields } : undefined,
    console,
  });
}

/** Coerce unknown JSON into a CueLibraryStore (tolerant of partial / legacy). */
export function normalizeCueLibraryStore(raw: unknown): CueLibraryStore {
  if (!raw || typeof raw !== "object") return { ...EMPTY_CUE_LIBRARY, entries: [] };
  const o = raw as Record<string, unknown>;
  const list = Array.isArray(o.entries) ? o.entries : [];
  const entries: CueLibraryEntry[] = [];
  for (const item of list) {
    const e = normalizeLibraryEntry(item);
    if (e) entries.push(e);
  }
  return { version: 1, entries };
}

function normalizeLibraryEntry(raw: unknown): CueLibraryEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const name =
    typeof o.name === "string" && normalizeLibraryName(o.name)
      ? normalizeLibraryName(o.name)
      : typeof o.label === "string" && o.label.trim()
        ? o.label.trim()
        : null;
  if (!name) return null;
  const label =
    typeof o.label === "string" && o.label.trim() ? o.label.trim() : name;
  const createdAt =
    typeof o.createdAt === "string" && o.createdAt
      ? o.createdAt
      : new Date(0).toISOString();
  const updatedAt =
    typeof o.updatedAt === "string" && o.updatedAt ? o.updatedAt : createdAt;
  const entry: CueLibraryEntry = {
    id: o.id,
    name,
    createdAt,
    updatedAt,
    label,
  };
  if (typeof o.note === "string" && o.note !== "") entry.note = o.note;
  if (typeof o.fadeSec === "number" && Number.isFinite(o.fadeSec)) {
    entry.fadeSec = o.fadeSec;
  }
  if (o.fields && typeof o.fields === "object" && !Array.isArray(o.fields)) {
    const fields: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(o.fields as Record<string, unknown>)) {
      if (
        typeof v === "string" ||
        typeof v === "number" ||
        typeof v === "boolean"
      ) {
        fields[k] = v;
      }
    }
    if (Object.keys(fields).length) entry.fields = fields;
  }
  const console = normalizeConsole(o.console);
  if (console) entry.console = console;
  return entry;
}

function normalizeConsole(raw: unknown): CueConsole | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const o = raw as Record<string, unknown>;
  if (typeof o.packId !== "string" || !o.packId) return undefined;
  if (!Array.isArray(o.actions)) return undefined;
  const actions = [];
  for (const row of o.actions) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    if (typeof r.id !== "string" || typeof r.actionId !== "string") continue;
    const params: Record<string, string | number | boolean> = {};
    if (r.params && typeof r.params === "object" && !Array.isArray(r.params)) {
      for (const [k, v] of Object.entries(
        r.params as Record<string, unknown>,
      )) {
        if (
          typeof v === "string" ||
          typeof v === "number" ||
          typeof v === "boolean"
        ) {
          params[k] = v;
        }
      }
    }
    actions.push({ id: r.id, actionId: r.actionId, params });
  }
  if (actions.length === 0) return undefined;
  return { packId: o.packId, actions };
}
