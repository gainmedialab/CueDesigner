const TEMPO_TRACK_VISIBLE_STORAGE_KEY = "cuedesigner.tempoTrackVisible";

function readStorage(storage: Storage | null | undefined): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function loadTempoTrackVisible(
  storage: Storage | null | undefined = window.localStorage,
): boolean {
  const raw = readStorage(storage);
  return raw === "true";
}

export function saveTempoTrackVisible(
  visible: boolean,
  storage: Storage | null | undefined = window.localStorage,
): void {
  if (!storage) return;
  try {
    if (visible) {
      storage.setItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY, "true");
    } else {
      storage.removeItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY);
    }
  } catch {
    // localStorage is optional in some embedded/privacy contexts
  }
}

export { TEMPO_TRACK_VISIBLE_STORAGE_KEY };
