/**
 * Session + durable prefs for Live OSC desk GO / record-from-console.
 * UDP I/O is Electron-only; prefs + Companion path docs apply on web too.
 */
import {
  OSC_DEFAULT_LISTEN_PORT,
  OSC_DEFAULT_SEND_PORT,
  clampOscPort,
} from "@cuedesigner/core";

const STORAGE_KEY = "cuedesigner.osc.v1";

export type OscPrefs = {
  /** When true, Electron main binds UDP listen. */
  listenEnabled: boolean;
  listenPort: number;
  /** Treat `/cuedesigner/go` as record-at-playhead (desk GO → record). */
  recordFromGo: boolean;
  /** Optional outbound desk GO target (Companion / console). */
  sendEnabled: boolean;
  sendHost: string;
  sendPort: number;
};

export const DEFAULT_OSC_PREFS: OscPrefs = {
  listenEnabled: false,
  listenPort: OSC_DEFAULT_LISTEN_PORT,
  recordFromGo: true,
  sendEnabled: false,
  sendHost: "127.0.0.1",
  sendPort: OSC_DEFAULT_SEND_PORT,
};

function asBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function asPort(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number.parseInt(String(v ?? ""), 10);
  return clampOscPort(n, fallback);
}

function asHost(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback;
  const t = v.trim();
  return t || fallback;
}

export function loadOscPrefs(): OscPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_OSC_PREFS };
    const parsed = JSON.parse(raw) as Partial<OscPrefs>;
    return {
      listenEnabled: asBool(parsed.listenEnabled, DEFAULT_OSC_PREFS.listenEnabled),
      listenPort: asPort(parsed.listenPort, DEFAULT_OSC_PREFS.listenPort),
      recordFromGo: asBool(parsed.recordFromGo, DEFAULT_OSC_PREFS.recordFromGo),
      sendEnabled: asBool(parsed.sendEnabled, DEFAULT_OSC_PREFS.sendEnabled),
      sendHost: asHost(parsed.sendHost, DEFAULT_OSC_PREFS.sendHost),
      sendPort: asPort(parsed.sendPort, DEFAULT_OSC_PREFS.sendPort),
    };
  } catch {
    return { ...DEFAULT_OSC_PREFS };
  }
}

export function saveOscPrefs(prefs: OscPrefs): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        listenEnabled: prefs.listenEnabled,
        listenPort: clampOscPort(prefs.listenPort, OSC_DEFAULT_LISTEN_PORT),
        recordFromGo: prefs.recordFromGo,
        sendEnabled: prefs.sendEnabled,
        sendHost: asHost(prefs.sendHost, DEFAULT_OSC_PREFS.sendHost),
        sendPort: clampOscPort(prefs.sendPort, OSC_DEFAULT_SEND_PORT),
      }),
    );
  } catch {
    /* quota / private mode — ignore */
  }
}

/** Decode a base64 OSC packet payload from the desktop bridge. */
export function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 1) {
    s += String.fromCharCode(bytes[i]!);
  }
  return btoa(s);
}
