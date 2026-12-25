/**
 * Best-effort sample-rate probes for Audio I/O slots.
 * Chromium MediaDeviceInfo does not expose sampleRate; inputs use
 * getUserMedia track settings and outputs use AudioContext.sampleRate.
 * Probes are skipped while a show is armed so they do not steal a live path.
 */
import {
  AUDIO_IO_SLOTS,
  normalizeAudioIoSampleRateHz,
  type AudioIoSampleRateReading,
  type AudioIoSlotId,
  type ResolvedAudioIoSlot,
} from "@cuedesigner/core";

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext ||
    null
  );
}

function isInputSlot(slot: AudioIoSlotId): boolean {
  return slot === "ltcIn" || slot === "playIn";
}

export async function probeAudioIoInputSampleRate(
  deviceId: string,
): Promise<number | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { deviceId: { exact: deviceId } } : true,
      video: false,
    });
    const track = stream.getAudioTracks()[0];
    return normalizeAudioIoSampleRateHz(track?.getSettings?.().sampleRate);
  } catch {
    return null;
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
  }
}

export async function probeAudioIoOutputSampleRate(
  deviceId: string,
): Promise<number | null> {
  const Ctor = audioContextCtor();
  if (!Ctor) return null;
  let ctx: (AudioContext & { setSinkId?: (id: string) => Promise<void> }) | null =
    null;
  try {
    ctx = deviceId
      ? new Ctor({ sinkId: deviceId } as AudioContextOptions)
      : new Ctor();
    return normalizeAudioIoSampleRateHz(ctx.sampleRate);
  } catch {
    if (!deviceId) return null;
    try {
      ctx = new Ctor();
      if (typeof ctx.setSinkId !== "function") return null;
      await ctx.setSinkId(deviceId);
      return normalizeAudioIoSampleRateHz(ctx.sampleRate);
    } catch {
      return null;
    }
  } finally {
    if (ctx) {
      try {
        await ctx.close();
      } catch {
        /* already closed */
      }
    }
  }
}

export function sampleRateFromOpenStream(
  stream: MediaStream | null | undefined,
): number | null {
  const track = stream?.getAudioTracks()[0];
  return normalizeAudioIoSampleRateHz(track?.getSettings?.().sampleRate);
}

/**
 * Probe assigned slots. Optional Play in is skipped when unset.
 * Unset LTC / Play out paths probe the default device so a split show
 * can still warn if the default clock differs from an assigned interface.
 */
export async function probeResolvedAudioIoSampleRates(
  resolved: Record<AudioIoSlotId, ResolvedAudioIoSlot>,
  openPlayIn?: MediaStream | null,
): Promise<AudioIoSampleRateReading[]> {
  const readings: AudioIoSampleRateReading[] = [];
  for (const slot of AUDIO_IO_SLOTS) {
    const deviceId = resolved[slot]?.deviceId ?? "";
    if (slot === "playIn" && !deviceId) {
      readings.push({ slot, deviceId, sampleRateHz: null });
      continue;
    }
    let sampleRateHz: number | null = null;
    if (slot === "playIn") {
      sampleRateHz = sampleRateFromOpenStream(openPlayIn);
    }
    if (sampleRateHz == null) {
      sampleRateHz = isInputSlot(slot)
        ? await probeAudioIoInputSampleRate(deviceId)
        : await probeAudioIoOutputSampleRate(deviceId);
    }
    readings.push({ slot, deviceId, sampleRateHz });
  }
  return readings;
}
