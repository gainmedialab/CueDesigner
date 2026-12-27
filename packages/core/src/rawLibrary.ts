/**
 * Raw UDP / TCP recipes (Phase D4) — the library's advanced escape hatch.
 *
 * Same personal library + cue-link pattern as OSC / MIDI / DMX: `action.kind`
 * is `raw`. The action holds the bytes; a project `RawTarget` holds where they
 * go. Bytes are sent exactly as programmed, so anything that cannot be encoded
 * or addressed exactly is refused rather than corrected.
 */
import type { OscSendStatus } from "./oscSend.js";

export const RAW_SEND_WEB = "Raw UDP / TCP send needs the desktop app";

export const RAW_SEND_UNCERTIFIED =
  "Not a certified live device link. Test each action with the real device before the show. Do not use it to arm or fire pyro or SFX.";

/** One unfragmented datagram on ordinary Ethernet. */
export const RAW_MAX_BYTES = 1400;

export const RAW_DEFAULT_PORT = 5000;

export type RawTransport = "udp" | "tcp";
export type RawFormat = "text" | "hex";
export type RawLineEnding = "none" | "cr" | "lf" | "crlf";

export const RAW_FORMAT_LABELS: Record<RawFormat, string> = {
  text: "Text",
  hex: "Hex bytes",
};

export const RAW_LINE_ENDING_LABELS: Record<RawLineEnding, string> = {
  none: "None",
  cr: "CR (0D)",
  lf: "LF (0A)",
  crlf: "CR LF (0D 0A)",
};

const LINE_ENDING_BYTES: Record<RawLineEnding, readonly number[]> = {
  none: [],
  cr: [0x0d],
  lf: [0x0a],
  crlf: [0x0d, 0x0a],
};

/** Reusable raw payload stored on a library action. */
export type RawActionPayload = {
  format: RawFormat;
  /** Text sent as UTF-8, or hex byte pairs. Kept exactly as typed. */
  data: string;
  /** Added after the text. Not used for hex. */
  lineEnding: RawLineEnding;
};

/** Project-bound destination for raw actions. */
export type RawTarget = {
  id: string;
  name: string;
  transport: RawTransport;
  host: string;
  port: number;
  /** Encode + log without sending. */
  dryRun: boolean;
};

export type RawEncodeResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; error: string };

export function defaultRawActionPayload(): RawActionPayload {
  return { format: "text", data: "", lineEnding: "none" };
}

export function normalizeRawActionPayload(raw: unknown): RawActionPayload {
  const d = defaultRawActionPayload();
  if (!raw || typeof raw !== "object") return d;
  const o = raw as Record<string, unknown>;
  return {
    format: o.format === "hex" ? "hex" : "text",
    data: typeof o.data === "string" ? o.data : d.data,
    lineEnding:
      o.lineEnding === "cr" || o.lineEnding === "lf" || o.lineEnding === "crlf"
        ? o.lineEnding
        : "none",
  };
}

function parseHexBytes(data: string): number[] | null {
  const out: number[] = [];
  for (const token of data.split(/[\s,]+/).filter(Boolean)) {
    const hex = token.replace(/^0x/i, "");
    if (!/^([0-9a-f]{2})+$/i.test(hex)) return null;
    for (let i = 0; i < hex.length; i += 2) {
      out.push(Number.parseInt(hex.slice(i, i + 2), 16));
    }
  }
  return out;
}

export function encodeRawPayload(payload: RawActionPayload): RawEncodeResult {
  let bytes: Uint8Array;
  if (payload.format === "hex") {
    const parsed = parseHexBytes(payload.data);
    if (!parsed) {
      return {
        ok: false,
        error: "Hex needs two digits per byte, for example 02 4F 0D.",
      };
    }
    bytes = Uint8Array.from(parsed);
  } else {
    bytes = Uint8Array.from([
      ...new TextEncoder().encode(payload.data),
      ...LINE_ENDING_BYTES[payload.lineEnding],
    ]);
  }
  if (bytes.length === 0) return { ok: false, error: "The payload is empty." };
  if (bytes.length > RAW_MAX_BYTES) {
    return {
      ok: false,
      error: `The payload is ${bytes.length} bytes. The limit is ${RAW_MAX_BYTES}.`,
    };
  }
  return { ok: true, bytes };
}

const PREVIEW_BYTES = 16;

/** Text (when it is text) plus the bytes that go on the wire. */
export function formatRawActionPreview(payload: RawActionPayload): string {
  const encoded = encodeRawPayload(payload);
  if (!encoded.ok) return encoded.error;
  const { bytes } = encoded;
  const hex = Array.from(bytes.slice(0, PREVIEW_BYTES), (b) =>
    b.toString(16).padStart(2, "0").toUpperCase(),
  ).join(" ");
  const more = bytes.length > PREVIEW_BYTES ? " …" : "";
  const size = `${bytes.length} byte${bytes.length === 1 ? "" : "s"}`;
  if (payload.format === "hex") return `${hex}${more} (${size})`;
  const text = JSON.stringify(
    payload.data.length > 32 ? `${payload.data.slice(0, 32)}…` : payload.data,
  );
  return `${text} · ${hex}${more} (${size})`;
}

export function rawActionSearchHaystack(
  payload: RawActionPayload | undefined,
): string {
  if (!payload) return "";
  return ["raw udp tcp", payload.format, payload.data].join(" ");
}

/** IPv4 address or hostname. No URLs, paths, ports or IPv6. */
export function isRawHost(host: string): boolean {
  if (!host || host.length > 253) return false;
  if (/^[\d.]+$/.test(host)) {
    const parts = host.split(".");
    return (
      parts.length === 4 &&
      parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)
    );
  }
  const label = "[a-z0-9](?:[a-z0-9-]*[a-z0-9])?";
  return new RegExp(`^${label}(?:\\.${label})*$`, "i").test(host);
}

export function isRawPort(port: unknown): port is number {
  return (
    typeof port === "number" &&
    Number.isInteger(port) &&
    port >= 1 &&
    port <= 65535
  );
}

/**
 * Sanitize a saved target. If the address is unusable the target returns to
 * dry-run, so a damaged file cannot send live to a default address.
 */
export function normalizeRawTarget(raw: unknown): RawTarget | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const host = typeof o.host === "string" ? o.host.trim() : "";
  const transportOk = o.transport === "udp" || o.transport === "tcp";
  const usable = transportOk && isRawHost(host) && isRawPort(o.port);
  return {
    id: o.id,
    name: typeof o.name === "string" && o.name.trim() ? o.name.trim() : "Raw",
    transport: o.transport === "tcp" ? "tcp" : "udp",
    host: isRawHost(host) ? host : "127.0.0.1",
    port: isRawPort(o.port) ? o.port : RAW_DEFAULT_PORT,
    dryRun: !(usable && o.dryRun === false),
  };
}

export function normalizeRawTargets(raw: unknown): RawTarget[] {
  if (!Array.isArray(raw)) return [];
  const out: RawTarget[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const t = normalizeRawTarget(item);
    if (!t || seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out;
}

/**
 * Target for a cue. Unlike OSC / MIDI there is no fallback when the chosen
 * target was removed: the same bytes can mean something else on another device.
 */
export function findRawTarget(
  targets: readonly RawTarget[],
  targetId: string | undefined,
  defaultTargetId?: string,
): RawTarget | undefined {
  const id = targetId || defaultTargetId;
  return id ? targets.find((t) => t.id === id) : undefined;
}

export function rawTargetAddress(target: RawTarget): string {
  return `${target.transport.toUpperCase()} ${target.host}:${target.port}`;
}

export type RawLibraryFirePlan = {
  cueId: string;
  cueLabel: string;
  actionName: string;
  preview: string;
} & (
  | { ok: true; target: RawTarget; bytes: Uint8Array }
  | { ok: false; error: string }
);

/** What came back from the sender. `null` error means it was sent. */
export type RawSendOutcome =
  | { kind: "web" }
  | { kind: "dry-run" }
  | { kind: "done"; error: string | null };

export function describeRawSend(
  plan: RawLibraryFirePlan,
  outcome: RawSendOutcome,
): OscSendStatus {
  const what = `${plan.cueLabel} · ${plan.actionName}`;
  if (!plan.ok) {
    return {
      kind: "failed",
      text: `Raw send failed: ${what}. ${plan.error} Nothing was sent.`,
    };
  }
  const where = rawTargetAddress(plan.target);
  if (outcome.kind === "dry-run") {
    return {
      kind: "planned",
      text: `Dry-run: ${what}: ${plan.preview} → ${where}. Nothing was sent.`,
    };
  }
  if (outcome.kind === "web") {
    return {
      kind: "planned",
      text: `${RAW_SEND_WEB}. ${what} was not sent.`,
    };
  }
  if (outcome.error) {
    return {
      kind: "failed",
      text: `Raw send failed: ${what} → ${where}. ${outcome.error}`,
    };
  }
  return {
    kind: "sent",
    text: `Sent ${what}: ${plan.preview} → ${where}${
      plan.target.transport === "udp" ? ". UDP cannot confirm delivery." : ""
    }`,
  };
}
