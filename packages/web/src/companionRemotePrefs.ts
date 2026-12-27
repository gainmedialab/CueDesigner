/**
 * Companion Remote settings for this computer. Never saved in a project, and
 * whether the listener is on is not saved at all: each launch starts off.
 */
import { COMPANION_REMOTE_DEFAULT_PORT } from "@cuedesigner/core";

const STORAGE_KEY = "cuedesigner.companionRemote.v1";

export type CompanionRemotePrefs = {
  scope: "local" | "network";
  port: number;
  allowedIp: string;
};

export function loadCompanionRemotePrefs(): CompanionRemotePrefs {
  let saved: Partial<CompanionRemotePrefs> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") ?? {};
  } catch {
    /* damaged or unavailable: use the defaults */
  }
  const port = Number(saved.port);
  return {
    scope: saved.scope === "network" ? "network" : "local",
    port:
      Number.isInteger(port) && port >= 1 && port <= 65535
        ? port
        : COMPANION_REMOTE_DEFAULT_PORT,
    allowedIp: typeof saved.allowedIp === "string" ? saved.allowedIp : "",
  };
}

export function saveCompanionRemotePrefs(prefs: CompanionRemotePrefs): void {
  const { scope, port, allowedIp } = prefs;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ scope, port, allowedIp }),
    );
  } catch {
    /* quota / private mode */
  }
}
