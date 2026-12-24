/**
 * Per-machine audio I/O prefs (device IDs + latency).
 * Desktop: Electron userData via cueDesktop.getAudioIoPrefs / setAudioIoPrefs.
 * Web: localStorage mirror only; the four-slot split still needs the desktop app.
 */
import {
  defaultAudioIoMachinePrefs,
  normalizeAudioIoMachinePrefs,
  type AudioIoMachinePrefs,
} from "@cuedesigner/core";

export const AUDIO_IO_PREFS_STORAGE_KEY = "cuedesigner.audioIo.v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): StorageLike | null {
  return typeof localStorage !== "undefined" ? localStorage : null;
}

export function loadAudioIoPrefsSync(
  storage: StorageLike | null | undefined = defaultStorage(),
): AudioIoMachinePrefs {
  if (!storage) return defaultAudioIoMachinePrefs();
  try {
    const raw = storage.getItem(AUDIO_IO_PREFS_STORAGE_KEY);
    if (!raw) return defaultAudioIoMachinePrefs();
    return normalizeAudioIoMachinePrefs(JSON.parse(raw));
  } catch {
    return defaultAudioIoMachinePrefs();
  }
}

export function saveAudioIoPrefsLocal(
  prefs: AudioIoMachinePrefs,
  storage: StorageLike | null | undefined = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(
      AUDIO_IO_PREFS_STORAGE_KEY,
      JSON.stringify(normalizeAudioIoMachinePrefs(prefs)),
    );
  } catch {
    /* quota / private mode */
  }
}

export async function loadAudioIoPrefs(): Promise<{
  prefs: AudioIoMachinePrefs;
  source: "userdata" | "localStorage";
}> {
  const desktop = typeof window !== "undefined" ? window.cueDesktop : undefined;
  if (desktop?.getAudioIoPrefs) {
    try {
      const result = await desktop.getAudioIoPrefs();
      if (result.ok) {
        if (result.json) {
          const prefs = normalizeAudioIoMachinePrefs(JSON.parse(result.json));
          saveAudioIoPrefsLocal(prefs);
          return { prefs, source: "userdata" };
        }
        const prefs = loadAudioIoPrefsSync();
        if (desktop.setAudioIoPrefs) {
          await desktop.setAudioIoPrefs({ json: JSON.stringify(prefs) });
        }
        return { prefs, source: "userdata" };
      }
    } catch {
      /* fall through */
    }
  }
  return { prefs: loadAudioIoPrefsSync(), source: "localStorage" };
}

export async function saveAudioIoPrefs(prefs: AudioIoMachinePrefs): Promise<void> {
  const normalized = normalizeAudioIoMachinePrefs(prefs);
  saveAudioIoPrefsLocal(normalized);
  const desktop = typeof window !== "undefined" ? window.cueDesktop : undefined;
  if (desktop?.setAudioIoPrefs) {
    try {
      await desktop.setAudioIoPrefs({ json: JSON.stringify(normalized) });
    } catch {
      /* local mirror already saved */
    }
  }
}
