/**
 * Live OSC — Companion-ready desk GO / record-from-console paths.
 *
 * Inbound (desk or Bitfocus Companion → ShowCueDesigner): record a cue at the
 * current playhead. Optional transport addresses for Companion buttons.
 * Outbound (ShowCueDesigner → Companion / desk): optional desk GO drive.
 *
 * No pyro arm/fire addresses. UDP I/O lives in the Electron main process;
 * this module owns path constants, OSC 1.0 encode/decode, and address routing.
 */

/** Default UDP port ShowCueDesigner listens on (Companion "UDP" target). */
export const OSC_DEFAULT_LISTEN_PORT = 9000;

/** Default UDP port for optional outbound desk GO. */
export const OSC_DEFAULT_SEND_PORT = 9001;

/** Documented Companion-ready OSC address paths. */
export const OSC_PATHS = {
  /** Place cue(s) at playhead — primary record-from-console path. */
  record: "/cuedesigner/record",
  /** Alias for record. */
  recordCue: "/cuedesigner/cue/record",
  /**
   * Desk GO → record when `recordFromGo` is enabled (default).
   * Map a lighting-desk GO / Companion button here.
   */
  go: "/cuedesigner/go",
  /** Free-place (no snap) record. */
  recordFree: "/cuedesigner/record/free",
  /** Transport — Companion-ready. */
  play: "/cuedesigner/transport/play",
  pause: "/cuedesigner/transport/pause",
  stop: "/cuedesigner/transport/stop",
  toggle: "/cuedesigner/transport/toggle",
  /**
   * Outbound: ShowCueDesigner → Companion / desk.
   * App "Send desk GO" emits this; Companion maps it to the console GO.
   */
  deskGo: "/cuedesigner/desk/go",
  /** Optional grandMA3 Lua watcher → SCD (current cue). */
  ma3WatchCurrent: "/cuedesigner/ma3/watch/current",
  /** Optional grandMA3 Lua watcher → SCD (Timecode event edit). */
  ma3WatchEvent: "/cuedesigner/ma3/watch/event",
} as const;

export type OscPathKey = keyof typeof OSC_PATHS;

export type OscArg =
  | { type: "i"; value: number }
  | { type: "f"; value: number }
  | { type: "s"; value: string }
  | { type: "T" }
  | { type: "F" }
  | { type: "N" };

export type OscMessage = {
  address: string;
  args: OscArg[];
};

export type OscTransportCommand = "play" | "pause" | "stop" | "toggle";

/**
 * Companion / desk → app command resolved from an inbound address.
 * Distinct from library `OscAction` (reusable outbound OSC recipes).
 */
export type OscInboundAction =
  | { type: "recordCue"; bypassSnap: boolean }
  | { type: "transport"; command: OscTransportCommand }
  | { type: "deskGo" }
  | { type: "ma3WatchCurrent" }
  | { type: "ma3WatchEvent" }
  | { type: "unknown"; address: string };

/** @deprecated Use OscInboundAction — kept as alias during library rollout. */
export type OscActionResolved = OscInboundAction;

export type OscResolveOptions = {
  /**
   * When true (default), `/cuedesigner/go` records a cue at playhead
   * (desk GO → record-from-console). When false, `/go` is ignored as inbound.
   */
  recordFromGo?: boolean;
};

// ── Address routing (Companion / desk → app actions) ─────────────────
/** Normalize OSC address: trim, collapse trailing slash (except root). */
export function normalizeOscAddress(raw: string): string {
  let a = raw.trim();
  if (!a.startsWith("/")) a = `/${a}`;
  if (a.length > 1 && a.endsWith("/")) a = a.replace(/\/+$/, "");
  return a;
}

/**
 * Map an OSC address to a ShowCueDesigner action.
 * Arguments are ignored for v1 (Companion buttons typically send empty msgs).
 */
export function resolveOscAddress(
  address: string,
  opts: OscResolveOptions = {},
): OscInboundAction {
  const path = normalizeOscAddress(address);
  const recordFromGo = opts.recordFromGo !== false;

  if (path === OSC_PATHS.record || path === OSC_PATHS.recordCue) {
    return { type: "recordCue", bypassSnap: false };
  }
  if (path === OSC_PATHS.recordFree) {
    return { type: "recordCue", bypassSnap: true };
  }
  if (path === OSC_PATHS.go) {
    if (recordFromGo) return { type: "recordCue", bypassSnap: false };
    return { type: "unknown", address: path };
  }
  if (path === OSC_PATHS.play) return { type: "transport", command: "play" };
  if (path === OSC_PATHS.pause) return { type: "transport", command: "pause" };
  if (path === OSC_PATHS.stop) return { type: "transport", command: "stop" };
  if (path === OSC_PATHS.toggle) {
    return { type: "transport", command: "toggle" };
  }
  if (path === OSC_PATHS.deskGo) return { type: "deskGo" };
  if (path === OSC_PATHS.ma3WatchCurrent) return { type: "ma3WatchCurrent" };
  if (path === OSC_PATHS.ma3WatchEvent) return { type: "ma3WatchEvent" };

  return { type: "unknown", address: path };
}

// ── OSC 1.0 encode / decode (single messages; no bundles in v1) ──────
/** Pad a string/bytes to a 4-byte boundary with nulls (OSC 1.0). */
function pad4(bytes: Uint8Array): Uint8Array {
  const rem = bytes.length % 4;
  if (rem === 0) return bytes;
  const out = new Uint8Array(bytes.length + (4 - rem));
  out.set(bytes);
  return out;
}

function encodeOscString(s: string): Uint8Array {
  const enc = new TextEncoder();
  // OSC strings are null-terminated then padded to 4.
  const raw = enc.encode(s);
  const withNull = new Uint8Array(raw.length + 1);
  withNull.set(raw);
  return pad4(withNull);
}

function readOscString(
  view: DataView,
  offset: number,
): { value: string; next: number } | null {
  const start = offset;
  const len = view.byteLength;
  while (offset < len && view.getUint8(offset) !== 0) offset += 1;
  if (offset >= len) return null;
  const bytes = new Uint8Array(view.buffer, view.byteOffset + start, offset - start);
  const value = new TextDecoder().decode(bytes);
  offset += 1; // null
  while (offset % 4 !== 0) offset += 1;
  return { value, next: offset };
}

/** Encode a single OSC message (no bundle). */
export function encodeOscMessage(
  address: string,
  args: OscArg[] = [],
): Uint8Array {
  const addr = encodeOscString(normalizeOscAddress(address));
  let typeTag = ",";
  const argChunks: Uint8Array[] = [];
  for (const arg of args) {
    if (arg.type === "i") {
      typeTag += "i";
      const buf = new ArrayBuffer(4);
      new DataView(buf).setInt32(0, Math.trunc(arg.value));
      argChunks.push(new Uint8Array(buf));
    } else if (arg.type === "f") {
      typeTag += "f";
      const buf = new ArrayBuffer(4);
      new DataView(buf).setFloat32(0, arg.value);
      argChunks.push(new Uint8Array(buf));
    } else if (arg.type === "s") {
      typeTag += "s";
      argChunks.push(encodeOscString(arg.value));
    } else if (arg.type === "T") {
      typeTag += "T";
    } else if (arg.type === "F") {
      typeTag += "F";
    } else if (arg.type === "N") {
      typeTag += "N";
    }
  }
  const types = encodeOscString(typeTag);
  const total =
    addr.length +
    types.length +
    argChunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  out.set(addr, o);
  o += addr.length;
  out.set(types, o);
  o += types.length;
  for (const c of argChunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/**
 * Decode a single OSC message packet.
 * Bundles (`#bundle`) return null — v1 listens for discrete messages only.
 */
export function decodeOscPacket(buf: Uint8Array): OscMessage | null {
  if (buf.byteLength < 4) return null;
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const addrRead = readOscString(view, 0);
  if (!addrRead) return null;
  if (addrRead.value.startsWith("#")) return null; // bundle / unknown

  const typesRead = readOscString(view, addrRead.next);
  if (!typesRead) {
    return { address: normalizeOscAddress(addrRead.value), args: [] };
  }
  const typeTag = typesRead.value;
  if (!typeTag.startsWith(",")) {
    return { address: normalizeOscAddress(addrRead.value), args: [] };
  }

  const args: OscArg[] = [];
  let offset = typesRead.next;
  for (let i = 1; i < typeTag.length; i += 1) {
    const t = typeTag[i];
    if (t === "i") {
      if (offset + 4 > view.byteLength) return null;
      args.push({ type: "i", value: view.getInt32(offset) });
      offset += 4;
    } else if (t === "f") {
      if (offset + 4 > view.byteLength) return null;
      args.push({ type: "f", value: view.getFloat32(offset) });
      offset += 4;
    } else if (t === "s") {
      const s = readOscString(view, offset);
      if (!s) return null;
      args.push({ type: "s", value: s.value });
      offset = s.next;
    } else if (t === "T") {
      args.push({ type: "T" });
    } else if (t === "F") {
      args.push({ type: "F" });
    } else if (t === "N") {
      args.push({ type: "N" });
    } else {
      // Unsupported type — stop parsing args but keep address.
      break;
    }
  }

  return {
    address: normalizeOscAddress(addrRead.value),
    args,
  };
}

/** Decode packet then resolve to an action. */
export function resolveOscPacket(
  buf: Uint8Array,
  opts: OscResolveOptions = {},
): OscInboundAction | null {
  const msg = decodeOscPacket(buf);
  if (!msg) return null;
  return resolveOscAddress(msg.address, opts);
}

/** Human-readable Companion setup blurb for README / UI. */
export function oscCompanionHelpText(): string {
  return [
    `Listen (UDP ${OSC_DEFAULT_LISTEN_PORT}):`,
    `  ${OSC_PATHS.record}  — place cue at playhead`,
    `  ${OSC_PATHS.go}      — desk GO → record (when Record-from-GO is on)`,
    `  ${OSC_PATHS.recordFree} — place without snap`,
    `  ${OSC_PATHS.play} / pause / stop / toggle — transport`,
    `Send desk GO (optional):`,
    `  ${OSC_PATHS.deskGo}  — Companion maps this to the console GO`,
  ].join("\n");
}

/** Clamp a UDP port to the usable non-privileged range (default fallback). */
export function clampOscPort(
  port: number,
  fallback: number = OSC_DEFAULT_LISTEN_PORT,
): number {
  if (!Number.isFinite(port)) return fallback;
  const n = Math.trunc(port);
  if (n < 1 || n > 65535) return fallback;
  return n;
}
