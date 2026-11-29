/**
 * Per-user pyro/SFX export acknowledgement (roadmap §8a).
 * First pyro/SFX export requires an explicit checkbox; later exports keep the
 * persistent safety copy but skip re-ack when this flag is stored.
 */

export const PYRO_ACK_STORAGE_KEY = "cuedesigner.pyroExportAck.v1";

function readStorage(storage: Storage | null | undefined): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(PYRO_ACK_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** True when this browser/profile has already acknowledged pyro/SFX export. */
export function loadPyroExportAck(
  storage: Storage | null | undefined = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): boolean {
  return readStorage(storage) === "true";
}

/** Persist (or clear) the first-export acknowledgement. */
export function savePyroExportAck(
  acknowledged: boolean,
  storage: Storage | null | undefined = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): void {
  if (!storage) return;
  try {
    if (acknowledged) {
      storage.setItem(PYRO_ACK_STORAGE_KEY, "true");
    } else {
      storage.removeItem(PYRO_ACK_STORAGE_KEY);
    }
  } catch {
    /* quota / private mode — ignore */
  }
}
