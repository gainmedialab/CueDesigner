/**
 * Personal OSC action library persistence.
 * Desktop: Electron userData via cueDesktop.getOscLibrary / setOscLibrary.
 * Web fallback: localStorage (same hybrid pattern as cue library prefs).
 */
import {
  EMPTY_OSC_LIBRARY,
  normalizeOscLibrary,
  type OscLibrary,
} from "@cuedesigner/core";

export const OSC_LIBRARY_STORAGE_KEY = "cuedesigner.oscLibrary.v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): StorageLike | null {
  return typeof localStorage !== "undefined" ? localStorage : null;
}

function emptyLibrary(): OscLibrary {
  return EMPTY_OSC_LIBRARY(
    () =>
      `osclib_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
  );
}

/** Sync load from localStorage (web / first paint before desktop hydrate). */
export function loadOscLibrarySync(
  storage: StorageLike | null | undefined = defaultStorage(),
): OscLibrary {
  if (!storage) return emptyLibrary();
  try {
    const raw = storage.getItem(OSC_LIBRARY_STORAGE_KEY);
    if (!raw) return emptyLibrary();
    return normalizeOscLibrary(JSON.parse(raw), () => emptyLibrary().id);
  } catch {
    return emptyLibrary();
  }
}

/** Persist to localStorage (web fallback + desktop mirror for fast reopen). */
export function saveOscLibraryLocal(
  library: OscLibrary,
  storage: StorageLike | null | undefined = defaultStorage(),
): void {
  if (!storage) return;
  try {
    const normalized = normalizeOscLibrary(library, () => library.id);
    storage.setItem(OSC_LIBRARY_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    /* quota / private mode */
  }
}

export function clearOscLibraryLocal(
  storage: StorageLike | null | undefined = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(OSC_LIBRARY_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Prefer Electron userData when the bridge is present; otherwise localStorage.
 * Returns the library plus whether it came from desktop userData.
 */
export async function loadOscLibrary(): Promise<{
  library: OscLibrary;
  source: "userdata" | "localStorage";
}> {
  const desktop = typeof window !== "undefined" ? window.cueDesktop : undefined;
  if (desktop?.getOscLibrary) {
    try {
      const result = await desktop.getOscLibrary();
      if (result.ok) {
        if (result.json) {
          const library = normalizeOscLibrary(
            JSON.parse(result.json),
            () => emptyLibrary().id,
          );
          // Mirror to localStorage so web-style sync reads stay warm.
          saveOscLibraryLocal(library);
          return { library, source: "userdata" };
        }
        const library = loadOscLibrarySync();
        // Seed userData from any prior localStorage library.
        if (library.actions.length > 0 && desktop.setOscLibrary) {
          await desktop.setOscLibrary({ json: JSON.stringify(library) });
        }
        return {
          library,
          source: library.actions.length ? "localStorage" : "userdata",
        };
      }
    } catch {
      /* fall through to localStorage */
    }
  }
  return { library: loadOscLibrarySync(), source: "localStorage" };
}

/** Write library to userData (desktop) and always mirror localStorage. */
export async function saveOscLibrary(library: OscLibrary): Promise<void> {
  const normalized = normalizeOscLibrary(library, () => library.id);
  saveOscLibraryLocal(normalized);
  const desktop = typeof window !== "undefined" ? window.cueDesktop : undefined;
  if (desktop?.setOscLibrary) {
    try {
      await desktop.setOscLibrary({ json: JSON.stringify(normalized) });
    } catch {
      /* local mirror already saved */
    }
  }
}
