/**
 * Art-Net TimeCode + ETC sACN timecode + thin single-universe DMX (D2 / D3).
 *
 * Art-Net TimeCode is the published OpTimeCode (0x9700) packet on UDP 6454.
 * Standard ANSI E1.31 has no timecode; sACN timecode here is ETC's 0xD5
 * start-code packet on UDP 5568 (Eos default universe 63999).
 *
 * DMX send is one universe and one trigger channel (Pulse / Hold / Clear)
 * over Art-Net OpDmx, ANSI E1.31 sACN (start code 0x00), or an Enttec-class
 * USB dongle. Not a lighting programmer or fixture patch. No multi-universe desk.
 *
 * LTC / MTC chase and generate stay on the existing Timecode path.
 */

import type { FrameRateLabel } from "./types.js";
import type { SyncTimecodeFrame } from "./timecodeIo.js";

/** Web copy — UDP bind/send lives in the Electron shell. */
export const NETWORK_TIMECODE_WEB =
  "Network timecode needs the desktop app";

/** Web copy — USB serial and live DMX send live in the Electron shell. */
export const DMX_SEND_WEB = "DMX send needs the desktop app";

/** Honest operator copy — packet formats are implemented; desks are not certified here. */
export const NETWORK_TIMECODE_UNCERTIFIED =
  "Not a certified live network link. Confirm Art-Net / sACN timecode on the desk before a show.";

export const ARTNET_UDP_PORT = 6454;
export const SACN_UDP_PORT = 5568;
export const ARTNET_OPCODE_DMX = 0x5000;
export const ARTNET_OPCODE_TIMECODE = 0x9700;
export const ARTNET_PROTOCOL_VERSION = 14;
export const SACN_ETC_TIMECODE_START = 0xd5;
/** ANSI E1.31 DMX512-A start code. Distinct from ETC timecode 0xD5. */
export const SACN_DMX_START = 0x00;
/** Eos default sACN timecode universe. */
export const SACN_TIMECODE_UNIVERSE_DEFAULT = 63999;
/** Default sACN DMX universe (E1.31 universes are 1–63999). */
export const SACN_DMX_UNIVERSE_DEFAULT = 1;
export const SACN_SOURCE_NAME = "ShowCueDesigner";

export const ENTTEC_PRO_START = 0x7e;
export const ENTTEC_PRO_END = 0xe7;
export const ENTTEC_PRO_LABEL_SEND_DMX = 6;
export const USB_DMX_OPEN_BAUD = 250000;
export const USB_DMX_PRO_BAUD = 115200;

export type NetworkTcProtocol = "artnet" | "sacn";
export type ArtNetTimecodeType = 0 | 1 | 2 | 3;
export type DmxOutputKind = "artnet" | "sacn" | "usb";
export type UsbDmxAdapter = "open" | "pro";

export interface NetworkIoBinding {
  /** Art-Net TimeCode destination (broadcast by default). */
  artnetHost: string;
  /** Art-Net UDP port. */
  artnetPort: number;
  /** sACN timecode universe (1–63999). */
  sacnUniverse: number;
  /**
   * Optional sACN unicast host. Empty = multicast for `sacnUniverse`.
   */
  sacnHost: string;
  /** Thin DMX output path. Default Art-Net keeps the D2 send path. */
  dmxOutput: DmxOutputKind;
  /** Art-Net DMX destination. */
  dmxHost: string;
  /** Art-Net Port-Address universe nibble / 15-bit address (0–32767). */
  dmxUniverse: number;
  /** sACN DMX universe (1–63999). Separate from ETC timecode universe. */
  sacnDmxUniverse: number;
  /**
   * Optional sACN DMX unicast host. Empty = multicast for `sacnDmxUniverse`.
   */
  sacnDmxHost: string;
  /** Enttec-class adapter: Open DMX (raw serial) or DMX USB Pro (framed). */
  usbDmxAdapter: UsbDmxAdapter;
  /** Desktop serial path for the USB dongle. Empty until the operator picks one. */
  usbDmxPath: string;
  /** When true, plan and log DMX without sending UDP or serial. */
  dmxDryRun: boolean;
  /** 1-based DMX channel for the thin trigger. */
  dmxChannel: number;
  /** Trigger level 0–255. */
  dmxValue: number;
}

export function defaultNetworkIoBinding(): NetworkIoBinding {
  return {
    artnetHost: "255.255.255.255",
    artnetPort: ARTNET_UDP_PORT,
    sacnUniverse: SACN_TIMECODE_UNIVERSE_DEFAULT,
    sacnHost: "",
    dmxOutput: "artnet",
    dmxHost: "255.255.255.255",
    dmxUniverse: 0,
    sacnDmxUniverse: SACN_DMX_UNIVERSE_DEFAULT,
    sacnDmxHost: "",
    usbDmxAdapter: "pro",
    usbDmxPath: "",
    dmxDryRun: true,
    dmxChannel: 1,
    dmxValue: 255,
  };
}

function dmxOutputOf(v: unknown, fallback: DmxOutputKind): DmxOutputKind {
  if (v === "artnet" || v === "sacn" || v === "usb") return v;
  return fallback;
}

function usbAdapterOf(v: unknown, fallback: UsbDmxAdapter): UsbDmxAdapter {
  if (v === "open" || v === "pro") return v;
  return fallback;
}

function finitePort(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  const p = Math.trunc(n);
  if (p < 1 || p > 65535) return fallback;
  return p;
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

function trimHost(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return v.trim();
}

/** Sanitize a stored binding; missing / legacy files get defaults. */
export function normalizeNetworkIoBinding(raw: unknown): NetworkIoBinding {
  const d = defaultNetworkIoBinding();
  if (!raw || typeof raw !== "object") return d;
  const s = raw as Record<string, unknown>;
  return {
    artnetHost: trimHost(s.artnetHost, d.artnetHost) || d.artnetHost,
    artnetPort: finitePort(s.artnetPort, d.artnetPort),
    sacnUniverse: clampInt(s.sacnUniverse, 1, 63999, d.sacnUniverse),
    sacnHost: trimHost(s.sacnHost, d.sacnHost),
    dmxOutput: dmxOutputOf(s.dmxOutput, d.dmxOutput),
    dmxHost: trimHost(s.dmxHost, d.dmxHost) || d.dmxHost,
    dmxUniverse: clampInt(s.dmxUniverse, 0, 32767, d.dmxUniverse),
    sacnDmxUniverse: clampInt(
      s.sacnDmxUniverse,
      1,
      63999,
      d.sacnDmxUniverse,
    ),
    sacnDmxHost: trimHost(s.sacnDmxHost, d.sacnDmxHost),
    usbDmxAdapter: usbAdapterOf(s.usbDmxAdapter, d.usbDmxAdapter),
    usbDmxPath: trimHost(s.usbDmxPath, d.usbDmxPath),
    dmxDryRun: typeof s.dmxDryRun === "boolean" ? s.dmxDryRun : d.dmxDryRun,
    dmxChannel: clampInt(s.dmxChannel, 1, 512, d.dmxChannel),
    dmxValue: clampInt(s.dmxValue, 0, 255, d.dmxValue),
  };
}

export function dmxOutputLabel(kind: DmxOutputKind): string {
  if (kind === "sacn") return "sACN DMX";
  if (kind === "usb") return "USB DMX";
  return "Art-Net DMX";
}

export function frameRateToArtNetType(label: FrameRateLabel): ArtNetTimecodeType {
  switch (label) {
    case "23.976":
    case "24":
      return 0;
    case "25":
      return 1;
    case "29.97 DF":
      return 2;
    case "29.97 NDF":
    case "30":
      return 3;
    default: {
      const _exhaustive: never = label;
      return _exhaustive;
    }
  }
}

export function artNetTypeToFrameRate(
  type: number,
): FrameRateLabel | null {
  switch (type & 0x03) {
    case 0:
      return "24";
    case 1:
      return "25";
    case 2:
      return "29.97 DF";
    case 3:
      return "30";
    default:
      return null;
  }
}

function clampTc(tc: Pick<SyncTimecodeFrame, "hours" | "minutes" | "seconds" | "frames">): {
  hours: number;
  minutes: number;
  seconds: number;
  frames: number;
} {
  return {
    hours: Math.max(0, Math.min(23, Math.trunc(tc.hours))),
    minutes: Math.max(0, Math.min(59, Math.trunc(tc.minutes))),
    seconds: Math.max(0, Math.min(59, Math.trunc(tc.seconds))),
    frames: Math.max(0, Math.min(29, Math.trunc(tc.frames))),
  };
}

function frameFromParts(
  hours: number,
  minutes: number,
  seconds: number,
  frames: number,
  type: number,
): SyncTimecodeFrame | null {
  if (hours > 23 || minutes > 59 || seconds > 59 || frames > 29) return null;
  const fpsLabel = artNetTypeToFrameRate(type);
  return {
    hours,
    minutes,
    seconds,
    frames,
    fpsLabel,
    dropFrame: fpsLabel === "29.97 DF",
  };
}

const ARTNET_ID = [0x41, 0x72, 0x74, 0x2d, 0x4e, 0x65, 0x74, 0x00]; // Art-Net\0

function writeArtNetHeader(out: Uint8Array, opcode: number): void {
  out.set(ARTNET_ID, 0);
  out[8] = opcode & 0xff;
  out[9] = (opcode >> 8) & 0xff;
}

function isArtNetId(bytes: Uint8Array): boolean {
  if (bytes.length < 10) return false;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== ARTNET_ID[i]) return false;
  }
  return true;
}

function opcodeOf(bytes: Uint8Array): number {
  return bytes[8]! | (bytes[9]! << 8);
}

/** Encode ArtTimeCode (19 bytes). StreamId / fillers are 0. */
export function encodeArtNetTimecode(
  tc: SyncTimecodeFrame,
  projectFps?: FrameRateLabel,
): Uint8Array {
  const parts = clampTc(tc);
  const type = frameRateToArtNetType(
    projectFps ?? tc.fpsLabel ?? "25",
  );
  const out = new Uint8Array(19);
  writeArtNetHeader(out, ARTNET_OPCODE_TIMECODE);
  out[10] = 0; // ProtVerHi
  out[11] = ARTNET_PROTOCOL_VERSION;
  out[12] = 0; // Filler1
  out[13] = 0; // StreamId (Art-Net 4) / Filler2
  out[14] = parts.frames;
  out[15] = parts.seconds;
  out[16] = parts.minutes;
  out[17] = parts.hours;
  out[18] = type;
  return out;
}

export function decodeArtNetTimecode(bytes: Uint8Array): SyncTimecodeFrame | null {
  if (!isArtNetId(bytes) || bytes.length < 19) return null;
  if (opcodeOf(bytes) !== ARTNET_OPCODE_TIMECODE) return null;
  return frameFromParts(
    bytes[17]!,
    bytes[16]!,
    bytes[15]!,
    bytes[14]!,
    bytes[18]!,
  );
}

/** sACN multicast IPv4 for a universe: 239.255.<hi>.<lo>. */
export function sacnMulticastAddress(universe: number): string {
  const u = clampInt(universe, 1, 63999, 1);
  return `239.255.${(u >> 8) & 0xff}.${u & 0xff}`;
}

const ACN_PACKET_ID = [
  0x41, 0x53, 0x43, 0x2d, 0x45, 0x31, 0x2e, 0x31, 0x37, 0x00, 0x00, 0x00,
];

function writeU16(out: Uint8Array, offset: number, value: number): void {
  out[offset] = (value >> 8) & 0xff;
  out[offset + 1] = value & 0xff;
}

function readU16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset]! << 8) | bytes[offset + 1]!;
}

function flagsAndLength(length: number): number {
  return 0x7000 | (length & 0x0fff);
}

/** Shared E1.31 data packet. `properties[0]` is the start code. */
function encodeSacnDataPacket(opts: {
  universe: number;
  cid: Uint8Array;
  sequence: number;
  sourceName?: string;
  properties: ArrayLike<number>;
}): Uint8Array {
  const universe = clampInt(opts.universe, 1, 63999, 1);
  const propertyCount = opts.properties.length;
  const dmpLen = 10 + propertyCount;
  const framingLen = 77 + dmpLen;
  const rootLen = 22 + framingLen;
  const out = new Uint8Array(16 + rootLen);

  writeU16(out, 0, 0x0010);
  writeU16(out, 2, 0x0000);
  out.set(ACN_PACKET_ID, 4);
  writeU16(out, 16, flagsAndLength(rootLen));
  out[18] = 0x00;
  out[19] = 0x00;
  out[20] = 0x00;
  out[21] = 0x04; // VECTOR_ROOT_E131_DATA
  const cid = opts.cid;
  for (let i = 0; i < 16; i++) out[22 + i] = cid[i] ?? 0;

  writeU16(out, 38, flagsAndLength(framingLen));
  out[40] = 0x00;
  out[41] = 0x00;
  out[42] = 0x00;
  out[43] = 0x02; // VECTOR_E131_DATA_PACKET
  const name = (opts.sourceName ?? SACN_SOURCE_NAME).slice(0, 63);
  for (let i = 0; i < name.length; i++) out[44 + i] = name.charCodeAt(i) & 0x7f;
  out[108] = 100; // priority
  writeU16(out, 109, 0); // sync address
  out[111] = opts.sequence & 0xff;
  out[112] = 0; // options
  writeU16(out, 113, universe);

  writeU16(out, 115, flagsAndLength(dmpLen));
  out[117] = 0x02; // VECTOR_DMP_SET_PROPERTY
  out[118] = 0xa1;
  writeU16(out, 119, 0x0000);
  writeU16(out, 121, 0x0001);
  writeU16(out, 123, propertyCount);
  for (let i = 0; i < propertyCount; i++) {
    const v = opts.properties[i];
    out[125 + i] = typeof v === "number" ? v & 0xff : 0;
  }
  return out;
}

/**
 * ETC sACN timecode packet (E1.31 data wrapper, start code 0xD5).
 * Property values after 0xD5: hours, minutes, seconds, frames, type.
 * Type uses the same 0–3 mapping as Art-Net TimeCode.
 */
export function encodeSacnTimecode(
  tc: SyncTimecodeFrame,
  opts: {
    universe: number;
    cid: Uint8Array;
    sequence: number;
    projectFps?: FrameRateLabel;
    sourceName?: string;
  },
): Uint8Array {
  const parts = clampTc(tc);
  const type = frameRateToArtNetType(opts.projectFps ?? tc.fpsLabel ?? "25");
  return encodeSacnDataPacket({
    universe: clampInt(opts.universe, 1, 63999, SACN_TIMECODE_UNIVERSE_DEFAULT),
    cid: opts.cid,
    sequence: opts.sequence,
    sourceName: opts.sourceName,
    properties: [
      SACN_ETC_TIMECODE_START,
      parts.hours,
      parts.minutes,
      parts.seconds,
      parts.frames,
      type,
    ],
  });
}

export interface SacnTimecodeDecode {
  tc: SyncTimecodeFrame;
  universe: number;
}

export function decodeSacnTimecode(bytes: Uint8Array): SacnTimecodeDecode | null {
  if (bytes.length < 126) return null;
  if (readU16(bytes, 0) !== 0x0010) return null;
  for (let i = 0; i < 12; i++) {
    if (bytes[4 + i] !== ACN_PACKET_ID[i]) return null;
  }
  if (
    bytes[18] !== 0x00 ||
    bytes[19] !== 0x00 ||
    bytes[20] !== 0x00 ||
    bytes[21] !== 0x04
  ) {
    return null;
  }
  if (
    bytes[40] !== 0x00 ||
    bytes[41] !== 0x00 ||
    bytes[42] !== 0x00 ||
    bytes[43] !== 0x02
  ) {
    return null;
  }
  const universe = readU16(bytes, 113);
  if (bytes[125] !== SACN_ETC_TIMECODE_START) return null;
  if (bytes.length < 131) return null;

  const hoursFirst = frameFromParts(
    bytes[126]!,
    bytes[127]!,
    bytes[128]!,
    bytes[129]!,
    bytes[130]!,
  );
  if (hoursFirst) return { tc: hoursFirst, universe };

  // Fallback: some senders pack Art-Net order (frames, seconds, minutes, hours).
  const artNetOrder = frameFromParts(
    bytes[129]!,
    bytes[128]!,
    bytes[127]!,
    bytes[126]!,
    bytes[130]!,
  );
  if (artNetOrder) return { tc: artNetOrder, universe };
  return null;
}

/** Art-Net OpDmx for one universe (start code 0x00, 512 slots). */
export function encodeArtNetDmx(opts: {
  universe: number;
  slots: ArrayLike<number>;
  sequence?: number;
}): Uint8Array {
  const universe = clampInt(opts.universe, 0, 32767, 0);
  const out = new Uint8Array(18 + 512);
  writeArtNetHeader(out, ARTNET_OPCODE_DMX);
  out[10] = 0;
  out[11] = ARTNET_PROTOCOL_VERSION;
  out[12] = (opts.sequence ?? 0) & 0xff;
  out[13] = 0; // physical
  out[14] = universe & 0xff; // SubUni
  out[15] = (universe >> 8) & 0x7f; // Net
  out[16] = 0x02; // length hi (512)
  out[17] = 0x00; // length lo
  for (let i = 0; i < 512; i++) {
    const v = opts.slots[i];
    out[18 + i] = typeof v === "number" ? Math.max(0, Math.min(255, Math.trunc(v))) : 0;
  }
  return out;
}

/** One-channel trigger buffer: all slots 0 except `channel` (1-based). */
export function dmxTriggerSlots(channel: number, value: number): Uint8Array {
  const slots = new Uint8Array(512);
  const ch = clampInt(channel, 1, 512, 1);
  slots[ch - 1] = clampInt(value, 0, 255, 0);
  return slots;
}

function clampSlot(v: unknown): number {
  return typeof v === "number" ? Math.max(0, Math.min(255, Math.trunc(v))) : 0;
}

/**
 * ANSI E1.31 sACN DMX packet (start code 0x00 + 512 slots).
 * Do not use ETC timecode start code 0xD5 here.
 */
export function encodeSacnDmx(opts: {
  universe: number;
  slots: ArrayLike<number>;
  cid: Uint8Array;
  sequence?: number;
  sourceName?: string;
}): Uint8Array {
  const properties = new Uint8Array(513);
  properties[0] = SACN_DMX_START;
  for (let i = 0; i < 512; i++) properties[1 + i] = clampSlot(opts.slots[i]);
  return encodeSacnDataPacket({
    universe: clampInt(opts.universe, 1, 63999, SACN_DMX_UNIVERSE_DEFAULT),
    cid: opts.cid,
    sequence: opts.sequence ?? 0,
    sourceName: opts.sourceName,
    properties,
  });
}

export interface SacnDmxDecode {
  universe: number;
  startCode: number;
  slots: Uint8Array;
}

export function decodeSacnDmx(bytes: Uint8Array): SacnDmxDecode | null {
  if (bytes.length < 126 + 512) return null;
  if (readU16(bytes, 0) !== 0x0010) return null;
  for (let i = 0; i < 12; i++) {
    if (bytes[4 + i] !== ACN_PACKET_ID[i]) return null;
  }
  if (
    bytes[18] !== 0x00 ||
    bytes[19] !== 0x00 ||
    bytes[20] !== 0x00 ||
    bytes[21] !== 0x04
  ) {
    return null;
  }
  if (
    bytes[40] !== 0x00 ||
    bytes[41] !== 0x00 ||
    bytes[42] !== 0x00 ||
    bytes[43] !== 0x02
  ) {
    return null;
  }
  if (bytes[125] !== SACN_DMX_START) return null;
  const universe = readU16(bytes, 113);
  const slots = new Uint8Array(512);
  slots.set(bytes.subarray(126, 126 + 512));
  return { universe, startCode: SACN_DMX_START, slots };
}

/** Open DMX USB frame: start code 0x00 then 512 slots. */
export function encodeOpenDmxFrame(slots: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(513);
  out[0] = SACN_DMX_START;
  for (let i = 0; i < 512; i++) out[1 + i] = clampSlot(slots[i]);
  return out;
}

/**
 * Enttec DMX USB Pro "Send DMX Packet" (label 6).
 * Payload is start code 0x00 + 512 slots.
 */
export function encodeEnttecProDmx(slots: ArrayLike<number>): Uint8Array {
  const payload = encodeOpenDmxFrame(slots);
  const out = new Uint8Array(4 + payload.length + 1);
  out[0] = ENTTEC_PRO_START;
  out[1] = ENTTEC_PRO_LABEL_SEND_DMX;
  out[2] = payload.length & 0xff;
  out[3] = (payload.length >> 8) & 0xff;
  out.set(payload, 4);
  out[out.length - 1] = ENTTEC_PRO_END;
  return out;
}

export function decodeEnttecProDmx(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 6) return null;
  if (bytes[0] !== ENTTEC_PRO_START) return null;
  if (bytes[1] !== ENTTEC_PRO_LABEL_SEND_DMX) return null;
  const len = bytes[2]! | (bytes[3]! << 8);
  if (bytes.length < 4 + len + 1) return null;
  if (bytes[4 + len] !== ENTTEC_PRO_END) return null;
  if (len < 1 || bytes[4] !== SACN_DMX_START) return null;
  const slots = new Uint8Array(512);
  const copy = Math.min(512, len - 1);
  slots.set(bytes.subarray(5, 5 + copy));
  return slots;
}
