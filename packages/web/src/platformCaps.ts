/**
 * Desktop ↔ web capability helpers.
 *
 * Shared programmer UI runs in both shells; these flags document / gate the
 * few I/O paths that stay Electron-only (UDP OSC) or need Chromium permissions.
 */

/** True inside the Electron preload bridge. */
export function isDesktopShell(): boolean {
  return Boolean(window.cueDesktop?.isDesktop ?? window.cueDesktop);
}

/** Native UDP OSC listen/send (Node dgram in Electron main). */
export function hasOscUdp(): boolean {
  return Boolean(
    window.cueDesktop?.setOscListen && window.cueDesktop?.sendOsc,
  );
}

/** Desktop UDP probe for project OSC target health. */
export function hasOscTargetProbe(): boolean {
  return Boolean(window.cueDesktop?.probeOscTarget);
}

/** Desktop UDP Art-Net / sACN listen and send. */
export function hasNetworkTimecodeUdp(): boolean {
  return Boolean(
    window.cueDesktop?.setArtNetListen &&
      window.cueDesktop?.sendNetworkPacket &&
      window.cueDesktop?.onNetworkPacket,
  );
}

/** Desktop serial USB DMX (Enttec-class Open DMX / DMX USB Pro). */
export function hasUsbDmxSerial(): boolean {
  return Boolean(
    window.cueDesktop?.listUsbDmxPorts && window.cueDesktop?.sendUsbDmx,
  );
}

/** Mic / MIDI / setSinkId need a secure context (HTTPS or localhost). */
export function isSecureMediaContext(): boolean {
  try {
    return Boolean(window.isSecureContext);
  } catch {
    return false;
  }
}

export type MediaEnumKind = "audio-in" | "audio-out" | "midi-in" | "midi-out";

/**
 * Human-readable reason a device picker is empty / blocked.
 * Returns null when the environment looks capable (empty list may still mean
 * “no hardware plugged in”).
 */
export function mediaEnumBlockedReason(kind: MediaEnumKind): string | null {
  if (!isSecureMediaContext()) {
    return "Needs HTTPS or localhost (secure context) for mic / MIDI";
  }
  if (kind === "audio-in" || kind === "audio-out") {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return "Audio devices unavailable in this browser";
    }
    return null;
  }
  if (!navigator.requestMIDIAccess) {
    return "Web MIDI unavailable in this browser — use Chromium or the desktop app";
  }
  return null;
}

/** Map getUserMedia / MIDI Access failures to operator-facing copy. */
export function formatMediaAccessError(err: unknown, kind: MediaEnumKind): string {
  const name =
    err && typeof err === "object" && "name" in err
      ? String((err as { name?: unknown }).name)
      : "";
  const msg = err instanceof Error ? err.message : String(err);
  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    /permission|denied|not allowed/i.test(msg)
  ) {
    if (kind === "midi-in" || kind === "midi-out") {
      return "MIDI access denied — allow MIDI in the browser prompt (or System Settings)";
    }
    return "Microphone / audio access denied — allow in the browser prompt (or System Settings)";
  }
  if (name === "NotFoundError" || /not found|no device/i.test(msg)) {
    return kind.startsWith("midi")
      ? "No MIDI ports found"
      : "No audio devices found";
  }
  if (name === "SecurityError" || /secure|https/i.test(msg)) {
    return "Needs HTTPS or localhost (secure context) for mic / MIDI";
  }
  return msg || "Device access failed";
}

/** Chromium AudioContext output routing (LTC out). Absent → cannot pick a sink. */
export function supportsAudioOutputSinkId(): boolean {
  try {
    const proto = (
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    )?.prototype as { setSinkId?: unknown } | undefined;
    return typeof proto?.setSinkId === "function";
  } catch {
    return false;
  }
}

/**
 * Empty / blocked device picker option label.
 * Prefer the operator-facing issue (truncated) over opaque "Blocked".
 */
export function devicePickerEmptyLabel(
  loading: boolean,
  issue: string | null | undefined,
  emptyFallback: string,
  maxLen = 42,
): string {
  if (loading) return "Scanning…";
  const trimmed = issue?.trim();
  if (trimmed) {
    if (trimmed.length <= maxLen) return trimmed;
    return `${trimmed.slice(0, Math.max(0, maxLen - 1))}…`;
  }
  return emptyFallback;
}
