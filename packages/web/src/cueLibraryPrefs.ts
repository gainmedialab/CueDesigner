/**
 * Project-agnostic personal cue library (localStorage / Electron userData profile).
 * Survives across shows; not written into .socd project files.
 */
import {
  EMPTY_CUE_LIBRARY,
  normalizeCueLibraryStore,
  type CueLibraryStore,
} from "@cuedesigner/core";

export const CUE_LIBRARY_STORAGE_KEY = "cuedesigner.cueLibrary.v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): StorageLike | null {
  return typeof localStorage !== "undefined" ? localStorage : null;
}

/** Load the durable cue library; empty store when missing / corrupt. */
export function loadCueLibrary(
  storage: StorageLike | null | undefined = defaultStorage(),
): CueLibraryStore {
  if (!storage) return { version: 1, entries: [] };
  try {
    const raw = storage.getItem(CUE_LIBRARY_STORAGE_KEY);
    if (!raw) return { version: 1, entries: [] };
    return normalizeCueLibraryStore(JSON.parse(raw));
  } catch {
    return { version: 1, entries: [] };
  }
}

/** Persist the cue library (best-effort; ignore quota / private mode). */
export function saveCueLibrary(
  store: CueLibraryStore,
  storage: StorageLike | null | undefined = defaultStorage(),
): void {
  if (!storage) return;
  try {
    const normalized = normalizeCueLibraryStore(store);
    storage.setItem(
      CUE_LIBRARY_STORAGE_KEY,
      JSON.stringify({
        version: 1 as const,
        entries: normalized.entries,
      }),
    );
  } catch {
    /* quota / private mode — ignore */
  }
}

/** Clear the library (tests / reset). */
export function clearCueLibrary(
  storage: StorageLike | null | undefined = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(CUE_LIBRARY_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export { EMPTY_CUE_LIBRARY };
