/**
 * Multi-device LTC / playback audio routing (roadmap Phase E1–E6).
 *
 * Four slots: LTC in, LTC out, Play out, optional Play in.
 * Empty deviceId keeps the existing single-device / system-default path.
 * Device IDs are per-machine; a .socd may carry project overrides that fall
 * back to the machine when the saved device is not present.
 * Latency is millisecond compensation on chase / playback timing — not
 * sample-accurate multi-device sync.
 * E4: sample-rate lock warnings; refuse unsafe mid-show device switches.
 */

export const AUDIO_IO_SLOTS = ["ltcIn", "ltcOut", "playOut", "playIn"] as const;
export type AudioIoSlotId = (typeof AUDIO_IO_SLOTS)[number];

/** Practical millisecond range for operator latency trim. */
export const AUDIO_IO_LATENCY_MIN_MS = -500;
export const AUDIO_IO_LATENCY_MAX_MS = 500;

export const AUDIO_IO_SLOT_LABELS: Record<AudioIoSlotId, string> = {
  ltcIn: "LTC in",
  ltcOut: "LTC out",
  playOut: "Play out",
  playIn: "Play in",
};

export interface AudioIoSlotPref {
  /** Chromium deviceId; empty = unset (existing default path). */
  deviceId: string;
  /** Last known label, used when the device is missing. */
  label?: string;
  /** Per-path latency compensation in milliseconds. */
  latencyMs: number;
}

export interface AudioIoMachinePrefs {
  version: 1;
  slots: Record<AudioIoSlotId, AudioIoSlotPref>;
}

/** Optional per-show overrides that travel with the `.socd`. */
export interface AudioIoProjectSlotOverride {
  deviceId?: string;
  label?: string;
  latencyMs?: number;
}

export interface AudioIoProjectOverrides {
  slots?: Partial<Record<AudioIoSlotId, AudioIoProjectSlotOverride>>;
}

export type AudioIoResolveSource =
  | "unset"
  | "machine"
  | "project"
  | "machine-fallback"
  | "default-fallback";

export interface ResolvedAudioIoSlot {
  slot: AudioIoSlotId;
  /** Resolved Chromium deviceId; empty = default / existing single-device path. */
  deviceId: string;
  latencyMs: number;
  source: AudioIoResolveSource;
  missing: boolean;
  missingDeviceId: string | null;
  missingLabel: string | null;
}

export function clampAudioIoLatencyMs(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(
    AUDIO_IO_LATENCY_MIN_MS,
    Math.min(AUDIO_IO_LATENCY_MAX_MS, Math.round(value)),
  );
}

export function emptyAudioIoSlotPref(): AudioIoSlotPref {
  return { deviceId: "", latencyMs: 0 };
}

export function defaultAudioIoMachinePrefs(): AudioIoMachinePrefs {
  return {
    version: 1,
    slots: {
      ltcIn: emptyAudioIoSlotPref(),
      ltcOut: emptyAudioIoSlotPref(),
      playOut: emptyAudioIoSlotPref(),
      playIn: emptyAudioIoSlotPref(),
    },
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

export function normalizeAudioIoSlotPref(raw: unknown): AudioIoSlotPref {
  const s = asRecord(raw);
  if (!s) return emptyAudioIoSlotPref();
  const deviceId = typeof s.deviceId === "string" ? s.deviceId.trim() : "";
  const label =
    typeof s.label === "string" && s.label.trim() ? s.label.trim() : undefined;
  return {
    deviceId,
    ...(label ? { label } : {}),
    latencyMs: clampAudioIoLatencyMs(s.latencyMs),
  };
}

export function normalizeAudioIoMachinePrefs(raw: unknown): AudioIoMachinePrefs {
  const defaults = defaultAudioIoMachinePrefs();
  const root = asRecord(raw);
  if (!root) return defaults;
  const slotsRaw = asRecord(root.slots) ?? root;
  const slots = { ...defaults.slots };
  for (const id of AUDIO_IO_SLOTS) {
    slots[id] = normalizeAudioIoSlotPref(slotsRaw[id]);
  }
  return { version: 1, slots };
}

function normalizeProjectSlotOverride(
  raw: unknown,
): AudioIoProjectSlotOverride | undefined {
  const s = asRecord(raw);
  if (!s) return undefined;
  const out: AudioIoProjectSlotOverride = {};
  if (typeof s.deviceId === "string" && s.deviceId.trim()) {
    out.deviceId = s.deviceId.trim();
  }
  if (typeof s.label === "string" && s.label.trim()) {
    out.label = s.label.trim();
  }
  if (typeof s.latencyMs === "number" && Number.isFinite(s.latencyMs)) {
    out.latencyMs = clampAudioIoLatencyMs(s.latencyMs);
  }
  return out.deviceId || out.latencyMs != null ? out : undefined;
}

/** Drop empty / invalid project overrides; return undefined when nothing remains. */
export function normalizeAudioIoProjectOverrides(
  raw: unknown,
): AudioIoProjectOverrides | undefined {
  const root = asRecord(raw);
  if (!root) return undefined;
  const slotsRaw = asRecord(root.slots) ?? root;
  const slots: Partial<Record<AudioIoSlotId, AudioIoProjectSlotOverride>> = {};
  for (const id of AUDIO_IO_SLOTS) {
    const slot = normalizeProjectSlotOverride(slotsRaw[id]);
    if (slot) slots[id] = slot;
  }
  return Object.keys(slots).length > 0 ? { slots } : undefined;
}

export function audioIoSlotsAreUnset(prefs: AudioIoMachinePrefs): boolean {
  return AUDIO_IO_SLOTS.every((id) => !prefs.slots[id].deviceId);
}

function devicePresent(
  deviceId: string,
  availableIds: ReadonlySet<string> | readonly string[],
): boolean {
  if (!deviceId) return false;
  if (availableIds instanceof Set) return availableIds.has(deviceId);
  return (availableIds as readonly string[]).includes(deviceId);
}

/**
 * Resolve one slot: project override → machine default → unset.
 * A missing saved device falls back to the machine (then default) and
 * reports `missing` so the UI can show a clear missing-device state.
 */
export function resolveAudioIoSlot(
  slot: AudioIoSlotId,
  machine: AudioIoMachinePrefs,
  project: AudioIoProjectOverrides | undefined,
  availableIds: ReadonlySet<string> | readonly string[],
): ResolvedAudioIoSlot {
  const machineSlot = machine.slots[slot] ?? emptyAudioIoSlotPref();
  const override = project?.slots?.[slot];
  const latencyMs =
    override?.latencyMs != null
      ? clampAudioIoLatencyMs(override.latencyMs)
      : machineSlot.latencyMs;

  const requestedProject = override?.deviceId?.trim() ?? "";
  if (requestedProject) {
    if (devicePresent(requestedProject, availableIds)) {
      return {
        slot,
        deviceId: requestedProject,
        latencyMs,
        source: "project",
        missing: false,
        missingDeviceId: null,
        missingLabel: null,
      };
    }
    const machineId = machineSlot.deviceId;
    if (machineId && devicePresent(machineId, availableIds)) {
      return {
        slot,
        deviceId: machineId,
        latencyMs,
        source: "machine-fallback",
        missing: true,
        missingDeviceId: requestedProject,
        missingLabel: override?.label ?? requestedProject,
      };
    }
    return {
      slot,
      deviceId: "",
      latencyMs,
      source: "default-fallback",
      missing: true,
      missingDeviceId: requestedProject,
      missingLabel: override?.label ?? requestedProject,
    };
  }

  const requestedMachine = machineSlot.deviceId;
  if (!requestedMachine) {
    return {
      slot,
      deviceId: "",
      latencyMs,
      source: "unset",
      missing: false,
      missingDeviceId: null,
      missingLabel: null,
    };
  }
  if (devicePresent(requestedMachine, availableIds)) {
    return {
      slot,
      deviceId: requestedMachine,
      latencyMs,
      source: "machine",
      missing: false,
      missingDeviceId: null,
      missingLabel: null,
    };
  }
  return {
    slot,
    deviceId: "",
    latencyMs,
    source: "default-fallback",
    missing: true,
    missingDeviceId: requestedMachine,
    missingLabel: machineSlot.label ?? requestedMachine,
  };
}

export function resolveAudioIo(
  machine: AudioIoMachinePrefs,
  project: AudioIoProjectOverrides | undefined,
  available: {
    inputs?: ReadonlySet<string> | readonly string[];
    outputs?: ReadonlySet<string> | readonly string[];
  },
): Record<AudioIoSlotId, ResolvedAudioIoSlot> {
  const inputs = available.inputs ?? [];
  const outputs = available.outputs ?? [];
  return {
    ltcIn: resolveAudioIoSlot("ltcIn", machine, project, inputs),
    ltcOut: resolveAudioIoSlot("ltcOut", machine, project, outputs),
    playOut: resolveAudioIoSlot("playOut", machine, project, outputs),
    playIn: resolveAudioIoSlot("playIn", machine, project, inputs),
  };
}

/** Add input-path latency: a late LTC decode is advanced to "now". */
export function applyInputLatencySec(timeSec: number, latencyMs: number): number {
  if (!Number.isFinite(timeSec)) return 0;
  return timeSec + clampAudioIoLatencyMs(latencyMs) / 1000;
}

/**
 * Heard playback time: output latency means audio is heard after the media
 * clock, so cue / playhead timing subtracts that delay.
 */
export function applyOutputLatencySec(
  timeSec: number,
  latencyMs: number,
): number {
  if (!Number.isFinite(timeSec)) return 0;
  return Math.max(0, timeSec - clampAudioIoLatencyMs(latencyMs) / 1000);
}

/**
 * LTC generate clock: emit frames early by the output-path delay so the
 * desk receives timecode aligned with playback.
 */
export function applyGenerateLatencySec(
  mediaTimeSec: number,
  latencyMs: number,
): number {
  if (!Number.isFinite(mediaTimeSec)) return 0;
  return Math.max(0, mediaTimeSec + clampAudioIoLatencyMs(latencyMs) / 1000);
}

export function missingAudioIoMessage(resolved: ResolvedAudioIoSlot): string | null {
  if (!resolved.missing) return null;
  const name = resolved.missingLabel || resolved.missingDeviceId || "saved device";
  const label = AUDIO_IO_SLOT_LABELS[resolved.slot];
  if (resolved.source === "machine-fallback") {
    return `${label} device missing (${name}). Using this machine’s ${label}.`;
  }
  return `${label} device missing (${name}). Using the default ${label} path.`;
}

/** Best-effort sample rate read for one path. Null = unread / unavailable. */
export interface AudioIoSampleRateReading {
  slot: AudioIoSlotId;
  /** Resolved device id; empty = default / existing single-device path. */
  deviceId: string;
  sampleRateHz: number | null;
}

export function normalizeAudioIoSampleRateHz(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value);
}

/** Operator-facing rate label. 48000 → "48 kHz"; unread → "Rate unread". */
export function formatAudioIoSampleRateHz(
  hz: number | null | undefined,
): string {
  const rate = normalizeAudioIoSampleRateHz(hz);
  if (rate == null) return "Rate unread";
  if (rate % 1000 === 0) return `${rate / 1000} kHz`;
  const kilo = rate / 1000;
  const text = Number.isInteger(kilo * 10)
    ? kilo.toFixed(1)
    : String(Number(kilo.toFixed(3)));
  return `${text} kHz`;
}

/**
 * Warn when two or more paths report different known sample rates.
 * Unread rates do not invent a mismatch. This is a lock warning, not
 * sample-accurate multi-device sync.
 */
export function audioIoSampleRateWarnings(
  readings: readonly AudioIoSampleRateReading[],
): string[] {
  const known = readings
    .map((reading) => ({
      ...reading,
      sampleRateHz: normalizeAudioIoSampleRateHz(reading.sampleRateHz),
    }))
    .filter(
      (reading): reading is AudioIoSampleRateReading & { sampleRateHz: number } =>
        reading.sampleRateHz != null,
    );
  if (known.length < 2) return [];
  const rates = new Set(known.map((reading) => reading.sampleRateHz));
  if (rates.size <= 1) return [];
  const parts = known.map(
    (reading) =>
      `${AUDIO_IO_SLOT_LABELS[reading.slot]} ${formatAudioIoSampleRateHz(reading.sampleRateHz)}`,
  );
  return [
    `Sample-rate lock warning: assigned paths are not on one rate (${parts.join(", ")}). Lock every interface to the same sample rate. ShowCueDesigner does not resample across devices for show-critical timing.`,
  ];
}

export interface AudioIoDeviceSwitchLockState {
  showMode: boolean;
  playing: boolean;
  generateArmed: boolean;
  chaseActive: boolean;
}

export interface AudioIoDeviceSwitchLock {
  locked: boolean;
  message: string | null;
}

/**
 * Refuse unsafe mid-show device switches: Show Mode, playing transport,
 * armed generate, or chase clock. Latency trim stays an operate control.
 */
export function audioIoDeviceSwitchLock(
  state: AudioIoDeviceSwitchLockState,
): AudioIoDeviceSwitchLock {
  if (state.showMode) {
    return {
      locked: true,
      message:
        "Show Mode — audio device switches are locked. Exit Show Mode to change devices.",
    };
  }
  if (state.playing) {
    return {
      locked: true,
      message: "Show is playing — pause before switching audio devices.",
    };
  }
  if (state.generateArmed) {
    return {
      locked: true,
      message: "Generate is armed — disarm before switching audio devices.",
    };
  }
  if (state.chaseActive) {
    return {
      locked: true,
      message:
        "Timecode chase is active — return Sync to Internal before switching audio devices.",
    };
  }
  return { locked: false, message: null };
}

/** Sync-critical routing copy. Does not claim sample-accurate multi-device sync. */
export const AUDIO_IO_SYNC_CRITICAL_COPY =
  "Sync-critical shows should prefer one interface or a macOS Aggregate Device. ShowCueDesigner does not provide sample-accurate multi-device sync.";

/** Web limits, including setSinkId. No desktop-parity claim. */
export const AUDIO_IO_WEB_LIMITS_COPY =
  "Independent LTC in, LTC out, Play out, and Play in devices need the desktop app. This browser keeps the existing single-device Timecode path. Chromium may expose HTMLMediaElement.setSinkId for playback and AudioContext.setSinkId for LTC out; those APIs are not a four-slot split, they are not available in every browser, and they are not desktop parity.";
