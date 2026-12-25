/**
 * Phase E1–E6: four-slot audio I/O prefs, project overrides, latency math,
 * sample-rate lock warnings, mid-show device-switch refusal.
 *   npm run test:audio-io
 */
import {
  applyGenerateLatencySec,
  applyInputLatencySec,
  applyOutputLatencySec,
  AUDIO_IO_SYNC_CRITICAL_COPY,
  AUDIO_IO_WEB_LIMITS_COPY,
  audioIoDeviceSwitchLock,
  audioIoSampleRateWarnings,
  audioIoSlotsAreUnset,
  clampAudioIoLatencyMs,
  createProject,
  defaultAudioIoMachinePrefs,
  deserializeProject,
  formatAudioIoSampleRateHz,
  missingAudioIoMessage,
  normalizeAudioIoMachinePrefs,
  normalizeAudioIoProjectOverrides,
  resolveAudioIo,
  resolveAudioIoSlot,
  serializeProject,
} from "../dist/index.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function approx(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

const defaults = defaultAudioIoMachinePrefs();
assert(defaults.version === 1, "prefs version");
assert(audioIoSlotsAreUnset(defaults), "default slots unset");
assert(defaults.slots.ltcIn.deviceId === "", "ltcIn empty");
assert(defaults.slots.playIn.latencyMs === 0, "playIn latency 0");

assert(clampAudioIoLatencyMs(12.4) === 12, "round latency");
assert(clampAudioIoLatencyMs(900) === 500, "clamp high");
assert(clampAudioIoLatencyMs(-900) === -500, "clamp low");
assert(clampAudioIoLatencyMs("x") === 0, "non-number → 0");

const normalized = normalizeAudioIoMachinePrefs({
  slots: {
    ltcIn: { deviceId: "  in-1  ", label: " Dante ", latencyMs: 8.2 },
    playOut: { deviceId: "out-1", latencyMs: -4 },
  },
});
assert(normalized.slots.ltcIn.deviceId === "in-1", "trim deviceId");
assert(normalized.slots.ltcIn.label === "Dante", "trim label");
assert(normalized.slots.ltcIn.latencyMs === 8, "slot latency round");
assert(normalized.slots.playOut.latencyMs === -4, "negative latency kept");
assert(normalized.slots.ltcOut.deviceId === "", "missing slot defaults");

const overrides = normalizeAudioIoProjectOverrides({
  slots: {
    ltcIn: { deviceId: "proj-in", label: "FOH LTC" },
    playOut: { latencyMs: 15 },
    playIn: { deviceId: "" },
  },
});
assert(overrides.slots.ltcIn.deviceId === "proj-in", "project device");
assert(overrides.slots.playOut.latencyMs === 15, "project latency");
assert(!overrides.slots.playIn, "empty override dropped");
assert(
  normalizeAudioIoProjectOverrides({}) === undefined,
  "empty overrides omitted",
);

const machine = normalizeAudioIoMachinePrefs({
  slots: {
    ltcIn: { deviceId: "machine-in", label: "Machine LTC", latencyMs: 6 },
    ltcOut: { deviceId: "machine-out", latencyMs: 3 },
    playOut: { deviceId: "machine-play", latencyMs: 10 },
  },
});
const availableIn = new Set(["machine-in", "proj-in", "other-in"]);
const availableOut = new Set(["machine-out", "machine-play", "proj-play"]);

const unset = resolveAudioIoSlot(
  "ltcIn",
  defaults,
  undefined,
  availableIn,
);
assert(unset.source === "unset" && unset.deviceId === "", "unset keeps default path");
assert(!unset.missing, "unset is not missing");

const machineHit = resolveAudioIoSlot("ltcIn", machine, undefined, availableIn);
assert(machineHit.deviceId === "machine-in" && machineHit.source === "machine", "machine hit");
assert(machineHit.latencyMs === 6, "machine latency");

const projectHit = resolveAudioIoSlot(
  "ltcIn",
  machine,
  { slots: { ltcIn: { deviceId: "proj-in", latencyMs: 11 } } },
  availableIn,
);
assert(projectHit.deviceId === "proj-in" && projectHit.source === "project", "project wins");
assert(projectHit.latencyMs === 11, "project latency wins");

const fallback = resolveAudioIoSlot(
  "ltcIn",
  machine,
  { slots: { ltcIn: { deviceId: "gone", label: "Tour interface" } } },
  availableIn,
);
assert(fallback.missing, "missing project device");
assert(fallback.source === "machine-fallback", "falls back to machine");
assert(fallback.deviceId === "machine-in", "machine id used");
assert(
  missingAudioIoMessage(fallback).includes("Tour interface"),
  "missing copy names the saved device",
);
assert(
  missingAudioIoMessage(fallback).includes("this machine"),
  "missing copy names machine fallback",
);

const bothMissing = resolveAudioIoSlot(
  "playOut",
  machine,
  { slots: { playOut: { deviceId: "gone-play", label: "PA feed" } } },
  new Set(["something-else"]),
);
assert(bothMissing.missing && bothMissing.deviceId === "", "both missing → default");
assert(bothMissing.source === "default-fallback", "default fallback source");
assert(
  missingAudioIoMessage(bothMissing).includes("default"),
  "default fallback copy",
);

const machineMissing = resolveAudioIoSlot(
  "ltcOut",
  machine,
  undefined,
  new Set(["other-out"]),
);
assert(machineMissing.missing && machineMissing.deviceId === "", "machine missing");

const resolved = resolveAudioIo(machine, undefined, {
  inputs: availableIn,
  outputs: availableOut,
});
assert(resolved.ltcIn.deviceId === "machine-in", "resolve all ltcIn");
assert(resolved.playOut.deviceId === "machine-play", "resolve all playOut");
assert(resolved.playIn.source === "unset", "optional playIn unset");

assert(approx(applyInputLatencySec(10, 20), 10.02), "input latency advances");
assert(approx(applyOutputLatencySec(10, 20), 9.98), "output latency heard-time");
assert(approx(applyOutputLatencySec(0.01, 20), 0), "output latency clamps 0");
assert(approx(applyGenerateLatencySec(10, 20), 10.02), "generate latency advances");

const project = createProject("Audio I/O Show");
assert(!project.audioIo, "new project has no audioIo");
project.audioIo = {
  slots: {
    ltcIn: { deviceId: "proj-in", label: "FOH LTC" },
    playOut: { deviceId: "proj-play", latencyMs: 12 },
  },
};
const round = deserializeProject(serializeProject(project)).project;
assert(round.audioIo.slots.ltcIn.deviceId === "proj-in", "socd keeps ltcIn override");
assert(round.audioIo.slots.playOut.latencyMs === 12, "socd keeps playOut latency");
assert(!round.audioIo.slots.ltcOut, "unset slot omitted");

const legacy = deserializeProject(
  serializeProject(createProject("Legacy")),
).project;
assert(!legacy.audioIo, "legacy/new files omit audioIo");

assert(formatAudioIoSampleRateHz(48000) === "48 kHz", "format 48k");
assert(formatAudioIoSampleRateHz(44100) === "44.1 kHz", "format 44.1k");
assert(formatAudioIoSampleRateHz(null) === "Rate unread", "unread rate");

assert(
  audioIoSampleRateWarnings([
    { slot: "ltcIn", deviceId: "a", sampleRateHz: 48000 },
    { slot: "playOut", deviceId: "b", sampleRateHz: 48000 },
  ]).length === 0,
  "matched rates stay quiet",
);
assert(
  audioIoSampleRateWarnings([
    { slot: "ltcIn", deviceId: "a", sampleRateHz: 48000 },
    { slot: "playOut", deviceId: "", sampleRateHz: null },
  ]).length === 0,
  "unread rate does not invent a mismatch",
);
const rateWarn = audioIoSampleRateWarnings([
  { slot: "ltcIn", deviceId: "a", sampleRateHz: 44100 },
  { slot: "playOut", deviceId: "b", sampleRateHz: 48000 },
]);
assert(rateWarn.length === 1, "mismatch warns");
assert(rateWarn[0].includes("44.1 kHz"), "warning names first rate");
assert(rateWarn[0].includes("48 kHz"), "warning names second rate");
assert(rateWarn[0].includes("Sample-rate lock"), "warning is a lock warning");
assert(
  !rateWarn[0].toLowerCase().includes("sample-accurate multi-device sync is"),
  "warning does not claim sync",
);

const unlocked = audioIoDeviceSwitchLock({
  showMode: false,
  playing: false,
  generateArmed: false,
  chaseActive: false,
});
assert(!unlocked.locked && unlocked.message == null, "idle edit may switch");

const showLock = audioIoDeviceSwitchLock({
  showMode: true,
  playing: false,
  generateArmed: false,
  chaseActive: false,
});
assert(showLock.locked, "Show Mode refuses device switches");
assert(showLock.message.includes("Show Mode"), "Show Mode copy");

const playLock = audioIoDeviceSwitchLock({
  showMode: false,
  playing: true,
  generateArmed: false,
  chaseActive: false,
});
assert(playLock.locked && playLock.message.includes("playing"), "playing lock");

const armLock = audioIoDeviceSwitchLock({
  showMode: false,
  playing: false,
  generateArmed: true,
  chaseActive: false,
});
assert(armLock.locked && armLock.message.includes("armed"), "armed lock");

const chaseLock = audioIoDeviceSwitchLock({
  showMode: false,
  playing: false,
  generateArmed: false,
  chaseActive: true,
});
assert(chaseLock.locked && chaseLock.message.includes("chase"), "chase lock");

assert(
  AUDIO_IO_SYNC_CRITICAL_COPY.includes("one interface") &&
    AUDIO_IO_SYNC_CRITICAL_COPY.includes("Aggregate Device"),
  "sync-critical docs name one interface or Aggregate Device",
);
assert(
  AUDIO_IO_SYNC_CRITICAL_COPY.includes("does not provide sample-accurate"),
  "docs do not claim sample-accurate multi-device sync",
);
assert(
  AUDIO_IO_WEB_LIMITS_COPY.includes("setSinkId") &&
    AUDIO_IO_WEB_LIMITS_COPY.includes("not desktop parity"),
  "web copy documents setSinkId limits",
);

console.log("test-audio-io: ok");
