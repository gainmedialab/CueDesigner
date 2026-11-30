const SECTIONS_TRACK_VISIBLE_STORAGE_KEY = "cuedesigner.sectionsTrackVisible";

function readStorage(storage: Storage | null | undefined): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function loadSectionsTrackVisible(
  storage: Storage | null | undefined = window.localStorage,
): boolean {
  const raw = readStorage(storage);
  return raw === "true";
}

export function saveSectionsTrackVisible(
  visible: boolean,
  storage: Storage | null | undefined = window.localStorage,
): void {
  if (!storage) return;
  try {
    if (visible) {
      storage.setItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY, "true");
    } else {
      storage.removeItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY);
    }
  } catch {
    // localStorage is optional in some embedded/privacy contexts
  }
}

export { SECTIONS_TRACK_VISIBLE_STORAGE_KEY };
