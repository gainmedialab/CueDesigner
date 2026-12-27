/**
 * Library MIDI / MSC recipes (Phase D1).
 *
 * Same personal library + cue-link pattern as OSC: `action.kind` is `osc` | `midi` | `dmx` | `raw`.
 * Channel messages and MSC Go/Load encode to MIDI bytes. Project `MidiTarget`
 * binds a MIDI output port + dry-run (saved in the .socd).
 *
 * MTC chase / generate stay on the existing Timecode path — this module does
 * not rebuild MTC.
 */

export const MIDI_LIBRARY_SEND_WEB =
  "MIDI send needs the desktop app";

export type LibraryActionKind = "osc" | "midi" | "dmx" | "raw";

export type MidiMessageKind =
  | "noteOn"
  | "noteOff"
  | "controlChange"
  | "programChange"
  | "channel"
  | "mscGo"
  | "mscLoad";

export const MIDI_MESSAGE_KINDS: readonly MidiMessageKind[] = [
  "noteOn",
  "noteOff",
  "controlChange",
  "programChange",
  "channel",
  "mscGo",
  "mscLoad",
] as const;

export const MIDI_MESSAGE_KIND_LABELS: Record<MidiMessageKind, string> = {
  noteOn: "Note on",
  noteOff: "Note off",
  controlChange: "Control change",
  programChange: "Program change",
  channel: "Channel message",
  mscGo: "MSC Go",
  mscLoad: "MSC Load",
};

/** MIDI Show Control command bytes (MSC 1.0). */
export const MSC_CMD_GO = 0x01;
export const MSC_CMD_LOAD = 0x05;
/** All-call device id. */
export const MSC_DEVICE_ALL_CALL = 0x7f;
/** Lighting — General command format (common desk default). */
export const MSC_FORMAT_LIGHTING = 0x01;
/** All-types command format. */
export const MSC_FORMAT_ALL = 0x7f;

/** Reusable outbound MIDI / MSC recipe stored on a library action. */
export type MidiActionPayload = {
  message: MidiMessageKind;
  /** MIDI channel 1–16 (channel voice messages). */
  channel: number;
  note?: number;
  velocity?: number;
  controller?: number;
  value?: number;
  program?: number;
  /** Generic channel status high nibble: 8–E. */
  status?: number;
  data1?: number;
  data2?: number;
  /** MSC device id 0–127 (127 = all-call). */
  deviceId?: number;
  /** MSC command format (01 lighting, 7F all-types, …). */
  commandFormat?: number;
  cueNumber?: string;
  cueList?: string;
  cuePath?: string;
};

/** Project-bound MIDI output for library MIDI actions. */
export type MidiTarget = {
  id: string;
  name: string;
  /** Web MIDI / Chromium output port id (may change across sessions). */
  portId: string;
  /** Port name used to rematch when the id is gone. */
  portName: string;
  /** Encode + log without sending. */
  dryRun: boolean;
};

export function clampMidiByte(raw: unknown, fallback = 0): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(127, Math.trunc(n)));
}

export function clampMidiChannel(raw: unknown, fallback = 1): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(16, Math.trunc(n)));
}

export function isMidiMessageKind(raw: unknown): raw is MidiMessageKind {
  return (
    typeof raw === "string" &&
    (MIDI_MESSAGE_KINDS as readonly string[]).includes(raw)
  );
}

function clampChannelStatus(raw: unknown, fallback = 0xb0): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  const high = Math.trunc(n) & 0xf0;
  if (high >= 0x80 && high <= 0xe0) return high;
  return fallback;
}

function asciiMscToken(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const cleaned = raw
    .split("")
    .filter((ch) => {
      const c = ch.charCodeAt(0);
      return c >= 0x20 && c <= 0x7e;
    })
    .join("")
    .trim();
  return cleaned ? cleaned : undefined;
}

export function defaultMidiActionPayload(
  message: MidiMessageKind = "noteOn",
): MidiActionPayload {
  const base: MidiActionPayload = { message, channel: 1 };
  if (message === "noteOn" || message === "noteOff") {
    base.note = 60;
    base.velocity = message === "noteOn" ? 127 : 0;
  } else if (message === "controlChange") {
    base.controller = 1;
    base.value = 127;
  } else if (message === "programChange") {
    base.program = 0;
  } else if (message === "channel") {
    base.status = 0xb0;
    base.data1 = 1;
    base.data2 = 127;
  } else {
    base.deviceId = MSC_DEVICE_ALL_CALL;
    base.commandFormat = MSC_FORMAT_LIGHTING;
  }
  return base;
}

export function normalizeMidiActionPayload(
  raw: unknown,
): MidiActionPayload | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const message = isMidiMessageKind(o.message) ? o.message : "noteOn";
  const payload = defaultMidiActionPayload(message);
  payload.channel = clampMidiChannel(o.channel, 1);
  if (message === "noteOn" || message === "noteOff") {
    payload.note = clampMidiByte(o.note, 60);
    payload.velocity = clampMidiByte(
      o.velocity,
      message === "noteOn" ? 127 : 0,
    );
  } else if (message === "controlChange") {
    payload.controller = clampMidiByte(o.controller, 1);
    payload.value = clampMidiByte(o.value, 0);
  } else if (message === "programChange") {
    payload.program = clampMidiByte(o.program, 0);
  } else if (message === "channel") {
    payload.status = clampChannelStatus(o.status, 0xb0);
    payload.data1 = clampMidiByte(o.data1, 0);
    const status = payload.status;
    if (status !== 0xc0 && status !== 0xd0) {
      payload.data2 = clampMidiByte(o.data2, 0);
    }
  } else {
    payload.deviceId = clampMidiByte(o.deviceId, MSC_DEVICE_ALL_CALL);
    payload.commandFormat = clampMidiByte(
      o.commandFormat,
      MSC_FORMAT_LIGHTING,
    );
    const cueNumber = asciiMscToken(o.cueNumber);
    const cueList = asciiMscToken(o.cueList);
    const cuePath = asciiMscToken(o.cuePath);
    if (cueNumber) payload.cueNumber = cueNumber;
    if (cueList) payload.cueList = cueList;
    if (cuePath) payload.cuePath = cuePath;
  }
  return payload;
}

export function cloneMidiActionPayload(
  payload: MidiActionPayload,
): MidiActionPayload {
  return { ...payload };
}

function channelStatusByte(high: number, channel: number): number {
  return (high & 0xf0) | ((clampMidiChannel(channel, 1) - 1) & 0x0f);
}

function encodeMscAscii(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const c = ch.charCodeAt(0);
    if (c >= 0x20 && c <= 0x7e) out.push(c);
  }
  return out;
}

/**
 * MSC data: cue, optional 00 list, optional 00 path.
 * Empty cue with list/path still emits delimiters per MSC 1.0.
 */
export function encodeMscCueData(payload: MidiActionPayload): number[] {
  const cue = payload.cueNumber ?? "";
  const list = payload.cueList ?? "";
  const path = payload.cuePath ?? "";
  const data = encodeMscAscii(cue);
  if (list || path) {
    data.push(0x00);
    data.push(...encodeMscAscii(list));
  }
  if (path) {
    data.push(0x00);
    data.push(...encodeMscAscii(path));
  }
  return data;
}

/** Encode one library MIDI / MSC recipe to raw MIDI bytes. */
export function encodeMidiActionBytes(payload: MidiActionPayload): number[] {
  const normalized = normalizeMidiActionPayload(payload) ?? defaultMidiActionPayload();
  const ch = normalized.channel;
  switch (normalized.message) {
    case "noteOff":
      return [
        channelStatusByte(0x80, ch),
        normalized.note ?? 60,
        normalized.velocity ?? 0,
      ];
    case "noteOn":
      return [
        channelStatusByte(0x90, ch),
        normalized.note ?? 60,
        normalized.velocity ?? 127,
      ];
    case "controlChange":
      return [
        channelStatusByte(0xb0, ch),
        normalized.controller ?? 1,
        normalized.value ?? 0,
      ];
    case "programChange":
      return [channelStatusByte(0xc0, ch), normalized.program ?? 0];
    case "channel": {
      const high = clampChannelStatus(normalized.status, 0xb0);
      const bytes = [
        channelStatusByte(high, ch),
        normalized.data1 ?? 0,
      ];
      if (high !== 0xc0 && high !== 0xd0) {
        bytes.push(normalized.data2 ?? 0);
      }
      return bytes;
    }
    case "mscGo":
    case "mscLoad": {
      const cmd = normalized.message === "mscGo" ? MSC_CMD_GO : MSC_CMD_LOAD;
      return [
        0xf0,
        0x7f,
        normalized.deviceId ?? MSC_DEVICE_ALL_CALL,
        0x02,
        normalized.commandFormat ?? MSC_FORMAT_LIGHTING,
        cmd,
        ...encodeMscCueData(normalized),
        0xf7,
      ];
    }
    default:
      return [];
  }
}

export function formatMidiBytesPreview(bytes: readonly number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
}

export function formatMidiActionPreview(payload: MidiActionPayload): string {
  const p = normalizeMidiActionPayload(payload) ?? defaultMidiActionPayload();
  const hex = formatMidiBytesPreview(encodeMidiActionBytes(p));
  switch (p.message) {
    case "noteOn":
      return `Note on ch${p.channel} n${p.note} v${p.velocity} · ${hex}`;
    case "noteOff":
      return `Note off ch${p.channel} n${p.note} v${p.velocity} · ${hex}`;
    case "controlChange":
      return `CC ch${p.channel} ${p.controller}=${p.value} · ${hex}`;
    case "programChange":
      return `PC ch${p.channel} ${p.program} · ${hex}`;
    case "channel":
      return `Ch ${p.channel} ${(p.status ?? 0xb0).toString(16).toUpperCase()} ${p.data1 ?? 0}${
        p.status === 0xc0 || p.status === 0xd0 ? "" : ` ${p.data2 ?? 0}`
      } · ${hex}`;
    case "mscGo":
      return `MSC Go${p.cueNumber ? ` ${p.cueNumber}` : ""} · ${hex}`;
    case "mscLoad":
      return `MSC Load${p.cueNumber ? ` ${p.cueNumber}` : ""} · ${hex}`;
    default:
      return hex;
  }
}

export function midiActionSearchHaystack(payload: MidiActionPayload | undefined): string {
  if (!payload) return "";
  return [
    "midi",
    payload.message,
    MIDI_MESSAGE_KIND_LABELS[payload.message] ?? "",
    formatMidiActionPreview(payload),
    payload.cueNumber ?? "",
    payload.cueList ?? "",
    payload.cuePath ?? "",
  ].join(" ");
}

export function normalizeMidiTarget(raw: unknown): MidiTarget | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const name =
    typeof o.name === "string" && o.name.trim() ? o.name.trim() : "MIDI out";
  const portId = typeof o.portId === "string" ? o.portId : "";
  const portName =
    typeof o.portName === "string" && o.portName.trim()
      ? o.portName.trim()
      : portId;
  const dryRun = typeof o.dryRun === "boolean" ? o.dryRun : true;
  return { id: o.id, name, portId, portName, dryRun };
}

export function normalizeMidiTargets(raw: unknown): MidiTarget[] {
  if (!Array.isArray(raw)) return [];
  const out: MidiTarget[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const t = normalizeMidiTarget(item);
    if (!t || seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out;
}

export function createMidiTarget(input: {
  id: string;
  name: string;
  portId?: string;
  portName?: string;
  dryRun?: boolean;
}): MidiTarget {
  return {
    id: input.id,
    name: input.name.trim() || "MIDI out",
    portId: input.portId ?? "",
    portName: input.portName?.trim() || input.portId || "",
    dryRun: input.dryRun ?? true,
  };
}

export function findMidiTarget(
  targets: readonly MidiTarget[],
  targetId: string | undefined,
  defaultTargetId?: string,
): MidiTarget | undefined {
  if (targetId) {
    const hit = targets.find((t) => t.id === targetId);
    if (hit) return hit;
  }
  if (defaultTargetId) {
    const hit = targets.find((t) => t.id === defaultTargetId);
    if (hit) return hit;
  }
  return targets[0];
}

export type MidiPortInfo = { id: string; name: string };

/** Rematch a saved MIDI target to a live port (id, then name). */
export function resolveMidiOutputPort(
  target: Pick<MidiTarget, "portId" | "portName">,
  ports: readonly MidiPortInfo[],
): MidiPortInfo | undefined {
  if (target.portId) {
    const byId = ports.find((p) => p.id === target.portId);
    if (byId) return byId;
  }
  if (target.portName) {
    const byName = ports.find((p) => p.name === target.portName);
    if (byName) return byName;
  }
  return undefined;
}
