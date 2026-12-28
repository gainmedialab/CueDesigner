/**
 * Companion Remote (D5): a fixed set of transport commands that Bitfocus
 * Companion's generic OSC connection can send. Separate from the Companion
 * chip's listener in osc.ts, which can also place cues.
 */
import { decodeOscPacket, encodeOscMessage, OSC_PATHS } from "./osc.js";

/** Clear of the app's OSC ports (9000 / 9001) and Companion's own ports. */
export const COMPANION_REMOTE_DEFAULT_PORT = 9010;

export const COMPANION_REMOTE_WEB =
  "Companion Remote needs the desktop app. A browser cannot receive OSC";

export const COMPANION_REMOTE_COMMANDS = [
  { id: "play", label: "Play", address: OSC_PATHS.play },
  { id: "pause", label: "Pause", address: OSC_PATHS.pause },
  { id: "toggle", label: "Play / Pause", address: OSC_PATHS.toggle },
  { id: "stop", label: "Stop and return to start", address: OSC_PATHS.stop },
  {
    id: "home",
    label: "Return to start",
    address: "/cuedesigner/transport/home",
  },
  {
    id: "previousSong",
    label: "Previous song",
    address: "/cuedesigner/song/previous",
  },
  { id: "nextSong", label: "Next song", address: "/cuedesigner/song/next" },
] as const;

export type CompanionRemoteCommand = (typeof COMPANION_REMOTE_COMMANDS)[number];

export type CompanionRemoteMessage =
  | { command: CompanionRemoteCommand }
  | { ignored: string };

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

/**
 * Accepts only the exact bytes of a listed command sent without arguments.
 * A press / release pair that sends 1 then 0 would otherwise run twice.
 */
export function parseCompanionRemotePacket(
  bytes: Uint8Array,
): CompanionRemoteMessage {
  const command = COMPANION_REMOTE_COMMANDS.find((c) =>
    sameBytes(bytes, encodeOscMessage(c.address)),
  );
  if (command) return { command };

  const address = decodeOscPacket(bytes)?.address;
  if (!address || !/^\/[\x21-\x7e]+$/.test(address)) {
    return { ignored: "not a valid OSC message" };
  }
  return COMPANION_REMOTE_COMMANDS.some((c) => c.address === address)
    ? { ignored: `${address} was not sent as “Send message without arguments”` }
    : { ignored: `unknown command ${address.slice(0, 60)}` };
}

export type CompanionRemoteState = {
  /** A modal dialog covers the transport. */
  dialogOpen: boolean;
  /** Sync is chasing timecode, so the app's own transport is disabled. */
  chasing: boolean;
  hasAudio: boolean;
  canStepBack: boolean;
  canStepForward: boolean;
};

/**
 * Why a command must not run now, or null. Mirrors when the matching on-screen
 * control is disabled, except that Pause and Stop still work under a dialog.
 */
export function companionRemoteBlock(
  id: CompanionRemoteCommand["id"],
  state: CompanionRemoteState,
): string | null {
  if (state.dialogOpen && id !== "pause" && id !== "stop") {
    return "a dialog is open";
  }
  if (id === "previousSong") {
    return state.canStepBack ? null : "this is the first song";
  }
  if (id === "nextSong") {
    return state.canStepForward ? null : "this is the last song";
  }
  if (state.chasing) return "Sync is following timecode";
  return state.hasAudio ? null : "this song’s audio is not loaded";
}
