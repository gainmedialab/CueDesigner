/**
 * Shared LTC / MTC frame model and pure decode helpers.
 *
 * Web path: Web Audio (LTC) + Web MIDI (MTC). Electron Chromium exposes both;
 * no native addon required for chase v1. Hardware device pickers stay in the UI.
 */

import type { FrameRateLabel } from "./types.js";
import {
  formatTimecodeParts,
  frameRateInfo,
  secondsToTimecode,
  timecodeToSeconds,
  type TimecodeParts,
} from "./time.js";

/** Session clock source — not persisted (hardware availability is ephemeral). */
export type SyncClockSource = "internal" | "ltc" | "mtc" | "artnet" | "sacn";

export const SYNC_CLOCK_SOURCES: readonly SyncClockSource[] = [
  "internal",
  "ltc",
  "mtc",
  "artnet",
  "sacn",
] as const;

/** LTC / MTC / Art-Net / sACN chase — Play/Space disabled. */
export function isChaseClockSource(source: SyncClockSource): boolean {
  return source !== "internal";
}

export type SyncLockState = "unlocked" | "locking" | "locked" | "freewheel";

/**
 * Frame periods of silence before chase enters freewheel (short dropout).
 * ~8 frames ≈ 320 ms @ 25 fps — covers a few missed LTC/MTC assemblies.
 */
export const SYNC_FREEWHEEL_FRAMES = 8;

/**
 * Frame periods of silence before chase lets go of a parked source.
 * ~40 frames ≈ 1.6 s @ 25 fps. A running source uses the freewheel length instead.
 */
export const SYNC_UNLOCK_FRAMES = 40;

/** Wall-clock freewheel threshold for the project FPS. */
export function syncFreewheelMs(projectFps: FrameRateLabel): number {
  const fps = frameRateInfo(projectFps).fps;
  return (SYNC_FREEWHEEL_FRAMES / Math.max(1e-6, fps)) * 1000;
}

/** Wall-clock unlock threshold for the project FPS. */
export function syncUnlockMs(projectFps: FrameRateLabel): number {
  const fps = frameRateInfo(projectFps).fps;
  return (SYNC_UNLOCK_FRAMES / Math.max(1e-6, fps)) * 1000;
}

export interface SyncTimecodeFrame {
  hours: number;
  minutes: number;
  seconds: number;
  frames: number;
  /** Incoming stream rate when known (MTC rate bits / LTC user bits). */
  fpsLabel: FrameRateLabel | null;
  dropFrame: boolean;
}

export interface SyncStatusSnapshot {
  source: SyncClockSource;
  lock: SyncLockState;
  /** Last decoded show-timeline TC, or null. */
  tc: SyncTimecodeFrame | null;
  /** Formatted HH:MM:SS:FF / ;FF for UI. */
  tcDisplay: string | null;
  /** True when incoming FPS matches project FPS (or rate unknown). */
  fpsMatch: boolean;
  /** Human-readable detail (device name, error, waiting…). */
  detail: string;
  /** Wall-clock ms of last good frame (performance.now-compatible). */
  lastFrameAtMs: number | null;
}

/**
 * Compact Sync chip / status label (Internal / Locked / Freewheel / …).
 * @param liveLock false in a browser, which must not claim a live lock
 */
export function syncLockChipLabel(
  source: SyncClockSource,
  lock: SyncLockState,
  liveLock = true,
): string {
  if (source === "internal") return "Internal";
  switch (lock) {
    case "locked":
      return liveLock ? "Locked" : "Preview";
    case "freewheel":
      return "Freewheel";
    case "locking":
      return "Locking";
    case "unlocked":
      return "Unlocked";
    default: {
      const _exhaustive: never = lock;
      return _exhaustive;
    }
  }
}

/** Compact Gen chip / status label (Disarmed / Armed / Generating). */
export function generatePhaseLabel(armed: boolean, emitting: boolean): string {
  if (emitting) return "Generating";
  if (armed) return "Armed";
  return "Disarmed";
}

/**
 * Armed generate emits while Internal is playing, and while a chase source
 * is locked or freewheeling. Unlock, including the end of freewheel, stops it.
 * Arming itself is separate: output stays off until the operator arms.
 */
export function generateOutputRunning(
  source: SyncClockSource,
  internalPlaying: boolean,
  lock: SyncLockState,
): boolean {
  if (!isChaseClockSource(source)) return internalPlaying;
  return lock === "locked" || lock === "freewheel";
}

export function emptySyncStatus(
  source: SyncClockSource = "internal",
): SyncStatusSnapshot {
  return {
    source,
    lock: "unlocked",
    tc: null,
    tcDisplay: null,
    fpsMatch: true,
    detail: source === "internal" ? "Internal file clock" : "Waiting…",
    lastFrameAtMs: null,
  };
}

export function syncTimecodeToParts(tc: SyncTimecodeFrame): TimecodeParts {
  return {
    hours: tc.hours,
    minutes: tc.minutes,
    seconds: tc.seconds,
    frames: tc.frames,
    dropFrame: tc.dropFrame,
  };
}

export function formatSyncTimecode(tc: SyncTimecodeFrame): string {
  return formatTimecodeParts(syncTimecodeToParts(tc));
}

/**
 * Show-timeline seconds for a decoded frame.
 * Prefer the project FPS so chase stays on the show timebase; fall back to
 * the stream's reported rate when project label is unavailable.
 */
export function syncFrameToShowSeconds(
  tc: SyncTimecodeFrame,
  projectFps: FrameRateLabel,
): number {
  const label = projectFps;
  return timecodeToSeconds(syncTimecodeToParts(tc), label);
}

/** File-relative absolute seconds from show TC + project offset. */
export function syncFrameToAbsolute(
  tc: SyncTimecodeFrame,
  projectFps: FrameRateLabel,
  showTcOffsetSec: number,
): number {
  const showSec = syncFrameToShowSeconds(tc, projectFps);
  return Math.max(0, showSec - (showTcOffsetSec || 0));
}

/**
 * Outgoing show TC frame for file-relative `tAbs` + project offset / FPS.
 * Used by LTC/MTC generate so the emitted clock matches the transport playhead.
 */
export function absoluteToSyncFrame(
  tAbs: number,
  projectFps: FrameRateLabel,
  showTcOffsetSec: number,
): SyncTimecodeFrame {
  const showSec = Math.max(0, tAbs) + (showTcOffsetSec || 0);
  const parts = secondsToTimecode(showSec, projectFps);
  const info = frameRateInfo(projectFps);
  return {
    hours: parts.hours,
    minutes: parts.minutes,
    seconds: parts.seconds,
    frames: parts.frames,
    fpsLabel: projectFps,
    dropFrame: info.dropFrame,
  };
}

/** Map MTC rate bits (hours high nibble bits 5–6) → project FPS label. */
export function mtcRateToFrameRateLabel(
  rateBits: number,
): FrameRateLabel | null {
  switch (rateBits & 0b11) {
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

/** Map project FPS → MTC rate bits (for generate / tests). */
export function frameRateLabelToMtcRateBits(label: FrameRateLabel): number {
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

/**
 * Encode a frame into eight MTC quarter-frame *data* bytes (status 0xF1 omitted).
 * Each byte is `(type << 4) | nibble` for types 0…7. Used by MTC generate.
 */
export function encodeMtcQuarterFrameData(
  tc: Pick<
    SyncTimecodeFrame,
    "hours" | "minutes" | "seconds" | "frames" | "fpsLabel"
  >,
  rateBits?: number,
): number[] {
  const rate =
    rateBits ??
    frameRateLabelToMtcRateBits(
      (tc.fpsLabel as FrameRateLabel | null) ?? "25",
    );
  const hours = tc.hours & 0x1f;
  const minutes = tc.minutes & 0x3f;
  const seconds = tc.seconds & 0x3f;
  const frames = tc.frames & 0x1f;
  const nibbles = [
    frames & 0xf,
    (frames >> 4) & 0xf,
    seconds & 0xf,
    (seconds >> 4) & 0xf,
    minutes & 0xf,
    (minutes >> 4) & 0xf,
    hours & 0xf,
    ((hours >> 4) & 0x1) | ((rate & 0x3) << 1),
  ];
  return nibbles.map((n, type) => ((type & 0x7) << 4) | (n & 0xf));
}

/** Compare stream FPS to project FPS (DF vs NDF treated as mismatch). */
export function fpsLabelsMatch(
  incoming: FrameRateLabel | null,
  project: FrameRateLabel,
): boolean {
  if (incoming == null) return true;
  if (incoming === project) return true;
  // 29.97 NDF stream vs project "30" is a common desk mismatch — flag it.
  // 23.976 vs 24 likewise — MTC cannot express 23.976, so chase warns.
  const a = frameRateInfo(incoming);
  const b = frameRateInfo(project);
  return a.fps === b.fps && a.dropFrame === b.dropFrame;
}

/**
 * FPS match for a decoded frame.
 * When the stream omits a rate label (typical LTC without DF), still compare
 * the DF flag to the project so DF/NDF mismatches surface as FPS≠.
 */
export function fpsMatchForFrame(
  tc: Pick<SyncTimecodeFrame, "fpsLabel" | "dropFrame">,
  project: FrameRateLabel,
): boolean {
  if (tc.fpsLabel != null) return fpsLabelsMatch(tc.fpsLabel, project);
  return tc.dropFrame === frameRateInfo(project).dropFrame;
}

/** Short FPS≠ detail for status / tooltip, or null when matched. */
export function fpsMismatchDetail(
  tc: Pick<SyncTimecodeFrame, "fpsLabel" | "dropFrame">,
  project: FrameRateLabel,
): string | null {
  if (fpsMatchForFrame(tc, project)) return null;
  if (tc.fpsLabel != null) {
    return `FPS≠ stream ${tc.fpsLabel} vs project ${project}`;
  }
  if (tc.dropFrame && !frameRateInfo(project).dropFrame) {
    return `FPS≠ stream DF vs project ${project}`;
  }
  if (!tc.dropFrame && frameRateInfo(project).dropFrame) {
    return `FPS≠ stream NDF vs project ${project}`;
  }
  return `FPS≠ vs project ${project}`;
}

/**
 * MTC rate-bit caveats for project FPS values MIDI cannot express exactly.
 * Used by generate status so operators know receivers see 24 / 30.
 */
export function mtcRateCaveat(projectFps: FrameRateLabel): string | null {
  switch (projectFps) {
    case "23.976":
      return "MTC has no 23.976 — rate bits send as 24";
    case "29.97 NDF":
      return "MTC has no 29.97 NDF — rate bits send as 30";
    default:
      return null;
  }
}

// --- MTC quarter-frame assembly ------------------------------------------------

/**
 * Assembles MIDI Timecode quarter-frame messages (status 0xF1) into full frames.
 * Also accepts full-frame SysEx (F0 7F dd 01 01 hr mn sc fr F7).
 */
export class MtcAssembler {
  private nibbles: number[] = new Array(8).fill(0);
  private received = 0;
  private lastType = -1;

  reset(): void {
    this.nibbles.fill(0);
    this.received = 0;
    this.lastType = -1;
  }

  /**
   * @param dataByte Data byte of a 0xF1 quarter-frame message
   * @returns A complete frame when the 8-nibble sequence finishes (usually on type 7)
   */
  pushQuarterFrame(dataByte: number): SyncTimecodeFrame | null {
    const type = (dataByte >> 4) & 0x7;
    const nibble = dataByte & 0x0f;
    this.nibbles[type] = nibble;

    if (type === 0 || (this.lastType >= 0 && type !== (this.lastType + 1) % 8)) {
      // Soft resync: restart counting from this piece
      this.received = 1 << type;
    } else {
      this.received |= 1 << type;
    }
    this.lastType = type;

    if (type !== 7) return null;
    if ((this.received & 0xff) !== 0xff) return null;
    this.received = 0;
    return this.buildFromNibbles();
  }

  /** Parse MTC full-frame SysEx payload (after F0 7F). */
  pushFullFrameSysEx(data: Uint8Array): SyncTimecodeFrame | null {
    // Expect: 7F / dd / 01 / 01 / hr / mn / sc / fr / F7 (dd = device)
    // Caller may pass from after F0, or the whole SysEx including F0.
    let i = 0;
    if (data.length > 0 && data[0] === 0xf0) i = 1;
    if (data.length - i < 8) return null;
    if (data[i] !== 0x7f) return null;
    // device id at i+1 — ignore
    if (data[i + 2] !== 0x01 || data[i + 3] !== 0x01) return null;
    const hr = data[i + 4]!;
    const mn = data[i + 5]!;
    const sc = data[i + 6]!;
    const fr = data[i + 7]!;
    return this.frameFromBytes(hr, mn, sc, fr);
  }

  private buildFromNibbles(): SyncTimecodeFrame {
    const frames = this.nibbles[0]! | (this.nibbles[1]! << 4);
    const seconds = this.nibbles[2]! | (this.nibbles[3]! << 4);
    const minutes = this.nibbles[4]! | (this.nibbles[5]! << 4);
    const hoursLow = this.nibbles[6]!;
    const hoursHigh = this.nibbles[7]!;
    const hours = (hoursHigh & 0x1) << 4 | hoursLow;
    const rateBits = (hoursHigh >> 1) & 0x3;
    return this.frameFromPieces(hours, minutes, seconds, frames, rateBits);
  }

  private frameFromBytes(
    hr: number,
    mn: number,
    sc: number,
    fr: number,
  ): SyncTimecodeFrame {
    const rateBits = (hr >> 5) & 0x3;
    const hours = hr & 0x1f;
    return this.frameFromPieces(hours, mn & 0x3f, sc & 0x3f, fr & 0x1f, rateBits);
  }

  private frameFromPieces(
    hours: number,
    minutes: number,
    seconds: number,
    frames: number,
    rateBits: number,
  ): SyncTimecodeFrame {
    const fpsLabel = mtcRateToFrameRateLabel(rateBits);
    const dropFrame = fpsLabel === "29.97 DF";
    return {
      hours: hours & 0x1f,
      minutes: minutes & 0x3f,
      seconds: seconds & 0x3f,
      frames: frames & 0x1f,
      fpsLabel,
      dropFrame,
    };
  }
}

// --- LTC bit decode (pure; audio front-end lives in web) -----------------------

/** SMPTE LTC sync word (bits 64–79), LSB-first storage order used by this decoder. */
export const LTC_SYNC_WORD = 0b0011_1111_1111_1101;

/**
 * Decode one 80-bit LTC frame (bit 0 = first transmitted bit / bit 0 of frame).
 * Returns null if sync word is missing.
 */
export function decodeLtcFrameBits(
  bits: ArrayLike<number>,
): SyncTimecodeFrame | null {
  if (bits.length < 80) return null;
  let sync = 0;
  for (let i = 64; i < 80; i++) {
    sync |= (bits[i]! & 1) << (i - 64);
  }
  if (sync !== LTC_SYNC_WORD) return null;

  const framesUnits = bcdNibble(bits, 0);
  const framesTens = bits[8]! | (bits[9]! << 1);
  const secsUnits = bcdNibble(bits, 16);
  const secsTens = bits[24]! | (bits[25]! << 1) | (bits[26]! << 2);
  const minsUnits = bcdNibble(bits, 32);
  const minsTens = bits[40]! | (bits[41]! << 1) | (bits[42]! << 2);
  const hoursUnits = bcdNibble(bits, 48);
  const hoursTens = bits[56]! | (bits[57]! << 1);
  // Bit 10 = drop-frame flag; bit 11 = color frame (ignored)
  const dropFrame = bits[10] === 1;

  const frames = framesTens * 10 + framesUnits;
  const seconds = secsTens * 10 + secsUnits;
  const minutes = minsTens * 10 + minsUnits;
  const hours = hoursTens * 10 + hoursUnits;

  let fpsLabel: FrameRateLabel | null = null;
  if (dropFrame) fpsLabel = "29.97 DF";

  return {
    hours,
    minutes,
    seconds,
    frames,
    fpsLabel,
    dropFrame,
  };
}

function bcdNibble(bits: ArrayLike<number>, start: number): number {
  return (
    (bits[start]! & 1) |
    ((bits[start + 1]! & 1) << 1) |
    ((bits[start + 2]! & 1) << 2) |
    ((bits[start + 3]! & 1) << 3)
  );
}

/**
 * Encode a timecode into 80 LTC bits (for tests / tone generators).
 * Does not set user bits; sync word is written at 64–79.
 */
export function encodeLtcFrameBits(
  tc: Pick<
    SyncTimecodeFrame,
    "hours" | "minutes" | "seconds" | "frames" | "dropFrame"
  >,
): Uint8Array {
  const bits = new Uint8Array(80);
  const writeBcd = (start: number, units: number, tensBits: number, tens: number) => {
    const u = units % 10;
    bits[start] = u & 1;
    bits[start + 1] = (u >> 1) & 1;
    bits[start + 2] = (u >> 2) & 1;
    bits[start + 3] = (u >> 3) & 1;
    for (let i = 0; i < tensBits; i++) {
      bits[start + 8 + i] = (tens >> i) & 1;
    }
  };
  writeBcd(0, tc.frames % 10, 2, Math.floor(tc.frames / 10));
  bits[10] = tc.dropFrame ? 1 : 0;
  writeBcd(16, tc.seconds % 10, 3, Math.floor(tc.seconds / 10));
  writeBcd(32, tc.minutes % 10, 3, Math.floor(tc.minutes / 10));
  writeBcd(48, tc.hours % 10, 2, Math.floor(tc.hours / 10));
  for (let i = 0; i < 16; i++) {
    bits[64 + i] = (LTC_SYNC_WORD >> i) & 1;
  }
  return bits;
}

/**
 * Bi-phase mark modulate LTC bits into a bipolar PCM buffer (−1 / +1).
 * `samplesPerBit` should be ≈ sampleRate / (fps * 80).
 */
export function ltcBitsToBiphasePcm(
  bits: ArrayLike<number>,
  samplesPerBit: number,
): Float32Array {
  const spb = Math.max(2, Math.round(samplesPerBit));
  const out = new Float32Array(bits.length * spb);
  let level = 1;
  let o = 0;
  for (let i = 0; i < bits.length; i++) {
    // Transition at bit start
    level = -level;
    const half = Math.floor(spb / 2);
    for (let s = 0; s < half; s++) out[o++] = level;
    if (bits[i]! & 1) {
      // Mid-bit transition for '1'
      level = -level;
    }
    while (o < (i + 1) * spb) out[o++] = level;
  }
  return out;
}
