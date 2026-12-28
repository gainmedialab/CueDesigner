/**
 * Freewheel and correction settings for this computer. Never saved in a
 * project, so opening someone else's show cannot switch correction on.
 */
import { normalizeTcChasePrefs, type TcChasePrefs } from "@cuedesigner/core";

const STORAGE_KEY = "cuedesigner.tcChase.v1";

export function loadTcChasePrefs(): TcChasePrefs {
  try {
    return normalizeTcChasePrefs(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"),
    );
  } catch {
    /* damaged or unavailable: use the defaults */
    return normalizeTcChasePrefs({});
  }
}

export function saveTcChasePrefs(prefs: TcChasePrefs): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(normalizeTcChasePrefs(prefs)),
    );
  } catch {
    /* quota / private mode */
  }
}
