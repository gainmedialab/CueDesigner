/**
 * Live show sync: chase incoming LTC (Web Audio), MTC (Web MIDI),
 * Art-Net TimeCode, or ETC sACN 0xD5 (desktop UDP).
 *
 * Internal mode is a no-op here — App keeps using HTMLMediaElement.currentTime.
 * When an external source is locked, App drives the playhead from `tAbs` and only
 * seeks media when drift exceeds a threshold (smooth Internal transport preserved).
 */

import {
  ARTNET_UDP_PORT,
  AudioBlockClock,
  DEFAULT_TC_CHASE_PREFS,
  MtcAssembler,
  NETWORK_TIMECODE_WEB,
  SACN_UDP_PORT,
  TimecodeChaseClock,
  absoluteToSyncFrame,
  decodeArtNetTimecode,
  decodeLtcFrameBits,
  decodeSacnTimecode,
  emptySyncStatus,
  formatFreewheelTime,
  formatSyncTimecode,
  fpsMatchForFrame,
  fpsMismatchDetail,
  syncFrameToShowSeconds,
  syncFreewheelMs,
  syncUnlockMs,
  type FrameRateLabel,
  type NetworkIoBinding,
  type SyncClockSource,
  type SyncLockState,
  type SyncStatusSnapshot,
  type SyncTimecodeFrame,
  type TcChasePrefs,
  type TcChaseView,
} from "@cuedesigner/core";
import { base64ToUint8, hasNetworkTimecodeUdp } from "./networkIo";

const LOCK_FRAMES_NEEDED = 3;
/** Throttle freewheel status UI updates (playhead still advances every RAF). */
const FREEWHEEL_STATUS_INTERVAL_MS = 100;
/** Seek HTMLMediaElement only when drift exceeds this (seconds). */
export const TC_SEEK_DRIFT_SEC = 0.05;

export type TimecodeSyncListener = (
  status: SyncStatusSnapshot,
  view: TcChaseView,
) => void;

/** Audio input for LTC — includes high channel-count interfaces (Wing, Dante, SoundGrid…). */
export interface LtcAudioDeviceInfo {
  deviceId: string;
  label: string;
  /** Max input channels probed via getUserMedia / getCapabilities (1…N). */
  channelCount: number;
}

/** Ideal channelCount request so Chromium opens multichannel devices fully. */
export const LTC_CHANNEL_COUNT_IDEAL = 64;

/** Web MIDI input port for MTC chase. */
export interface MidiInputInfo {
  id: string;
  name: string;
  manufacturer: string;
}

export interface TimecodeSyncOptions {
  getProjectFps: () => FrameRateLabel;
  getShowTcOffsetSec: () => number;
  /** Preferred Web MIDI input id for MTC (empty = first available). */
  getMidiInputId?: () => string | null;
  /** Preferred audioinput deviceId for LTC (empty = default). */
  getLtcDeviceId?: () => string | null;
  /** 0-based input channel index for LTC decode. */
  getLtcChannelIndex?: () => number;
  /** Art-Net / sACN destinations and listen ports. */
  getNetworkBinding?: () => NetworkIoBinding;
  /** Freewheel length and correction. Correction must be off outside the desktop app. */
  getChasePrefs?: () => TcChasePrefs;
  /** False in a browser: status copy must not claim a live lock. */
  liveLock?: boolean;
}

export interface TimecodeFrameEvent {
  showSec: number;
  lock: SyncLockState;
  source: SyncClockSource;
}
export type TimecodeFrameListener = (ev: TimecodeFrameEvent) => void;

export interface TimecodeChaseSample {
  tAbs: number;
  /** Absolute show-TC seconds (independent of the active song's Start TC). */
  showSec: number;
  status: SyncStatusSnapshot;
}

/**
 * Owns device I/O for LTC + MTC chase. Safe in browser and Electron.
 * Public surface: setSource / sampleChase / device enumerators.
 * Internals: shared lock+freewheel, then MTC / LTC backends (banners below).
 */
export class TimecodeSync {
  private source: SyncClockSource = "internal";
  private listener: TimecodeSyncListener | null = null;
  private frameListener: TimecodeFrameListener | null = null;
  private status: SyncStatusSnapshot = emptySyncStatus("internal");
  private opts: TimecodeSyncOptions;

  // Shared chase state
  private lockCount = 0;
  private lastFrame: SyncTimecodeFrame | null = null;
  private lastFrameAtMs: number | null = null;
  private clock = new TimecodeChaseClock();
  private appliedPrefs: TcChasePrefs | null = null;
  private raf: number | null = null;
  private lastFreewheelStatusAtMs: number | null = null;
  private recoveringFromFreewheel = false;
  /** Set when the input device itself went away, to explain the freewheel. */
  private deviceGone: string | null = null;

  // MTC
  private midiAccess: MIDIAccess | null = null;
  private midiInput: MIDIInput | null = null;
  private mtc = new MtcAssembler();
  private onMidiMessage = (ev: MIDIMessageEvent) => this.handleMidi(ev);

  // LTC
  private audioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private ltcDecoder: LtcAudioDecoder | null = null;
  private ltcChannelIndex = 0;
  private ltcStreamChannelCount = 1;

  // Art-Net / sACN
  private networkUnsub: (() => void) | null = null;
  private networkKind: "artnet" | "sacn" | null = null;

  constructor(opts: TimecodeSyncOptions) {
    this.opts = opts;
  }

  getStatus(): SyncStatusSnapshot {
    return this.status;
  }

  getSource(): SyncClockSource {
    return this.source;
  }

  onStatus(fn: TimecodeSyncListener | null): void {
    this.listener = fn;
  }

  /**
   * Called once per accepted timecode frame, after status is updated, and at
   * the status rate while freewheeling so songs still follow the clock.
   */
  onFrame(fn: TimecodeFrameListener | null): void {
    this.frameListener = fn;
  }

  /**
   * Latest chased file-relative time when external source is locked/freewheel.
   * Returns null for Internal or fully unlocked (caller uses file clock).
   */
  sampleChase(nowMs: number = performance.now()): TimecodeChaseSample | null {
    if (this.source === "internal") return null;
    const lock = this.status.lock;
    if (lock !== "locked" && lock !== "freewheel") return null;

    const chase = this.clock.sample(nowMs);
    if (!chase) return null;
    const { showSec } = chase;
    const tAbs = Math.max(0, showSec - (this.opts.getShowTcOffsetSec() || 0));
    return { tAbs, showSec, status: this.status };
  }

  async setSource(source: SyncClockSource): Promise<void> {
    if (source === this.source) return;
    await this.stopIo();
    this.source = source;
    this.resetLock();
    if (source === "internal") {
      this.emit({
        ...emptySyncStatus("internal"),
        detail: "Internal file clock",
      });
      return;
    }
    this.emit({
      ...emptySyncStatus(source),
      detail:
        source === "ltc"
          ? "Requesting audio input…"
          : source === "mtc"
            ? "Opening MIDI…"
            : source === "artnet"
              ? "Opening Art-Net TimeCode…"
              : "Opening sACN timecode…",
    });
    try {
      if (source === "mtc") await this.startMtc();
      else if (source === "ltc") await this.startLtc();
      else await this.startNetwork(source);
      this.startWatchdog();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        source,
        lock: "unlocked",
        tc: null,
        tcDisplay: null,
        fpsMatch: true,
        detail: msg,
        lastFrameAtMs: null,
      });
    }
  }

  /** End a freewheel early. A returning signal locks again as usual. */
  stopFreewheel(): void {
    if (this.status.lock !== "freewheel") return;
    this.unlock("Freewheel stopped by the operator");
  }

  /** Zero the lock-error counters without touching the lock. */
  resetLockCounters(): void {
    this.clock.resetCounters();
    this.emit(this.status);
  }

  /** Apply edited freewheel / correction settings now instead of on the next frame. */
  refreshChasePrefs(): void {
    this.syncClockSettings();
    this.emit(this.status);
  }

  /** Refresh FPS match when project FPS changes. */
  refreshProjectClock(): void {
    const fps = this.opts.getProjectFps();
    this.clock.setProjectFps(fps);
    if (!this.lastFrame) return;
    const fpsMatch = fpsMatchForFrame(this.lastFrame, fps);
    const mismatch = fpsMismatchDetail(this.lastFrame, fps);
    const baseDetail =
      this.status.lock === "locked"
        ? fpsMatch
          ? this.lockedDetail()
          : `${this.lockedDetail()} — ${mismatch}`
        : this.status.detail;
    this.emit({
      ...this.status,
      fpsMatch,
      detail: baseDetail,
    });
  }

  dispose(): void {
    void this.setSource("internal");
    this.listener = null;
  }

  /**
   * Restart LTC capture after the user picks a different device or input channel.
   * No-op unless Sync source is already LTC.
   */
  async applyLtcRoute(): Promise<void> {
    if (this.source !== "ltc") return;
    await this.stopIo();
    this.resetLock();
    this.emit({
      ...emptySyncStatus("ltc"),
      detail: "Opening LTC input…",
    });
    try {
      await this.startLtc();
      this.startWatchdog();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        source: "ltc",
        lock: "unlocked",
        tc: null,
        tcDisplay: null,
        fpsMatch: true,
        detail: msg,
        lastFrameAtMs: null,
      });
    }
  }

  /** Active LTC stream channel count (after open), or 1. */
  getLtcStreamChannelCount(): number {
    return this.ltcStreamChannelCount;
  }

  /** Rebind Art-Net / sACN listen after port or universe change. */
  async applyNetworkRoute(): Promise<void> {
    if (this.source !== "artnet" && this.source !== "sacn") return;
    const kind = this.source;
    await this.stopIo();
    this.resetLock();
    this.emit({
      ...emptySyncStatus(kind),
      detail:
        kind === "artnet"
          ? "Opening Art-Net TimeCode…"
          : "Opening sACN timecode…",
    });
    try {
      await this.startNetwork(kind);
      this.startWatchdog();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        source: kind,
        lock: "unlocked",
        tc: null,
        tcDisplay: null,
        fpsMatch: true,
        detail: msg,
        lastFrameAtMs: null,
      });
    }
  }

  /**
   * Rebind MTC to the MIDI input selected in the UI.
   * No-op unless Sync source is already MTC.
   */
  async applyMtcRoute(): Promise<void> {
    if (this.source !== "mtc") return;
    await this.stopIo();
    this.resetLock();
    this.emit({
      ...emptySyncStatus("mtc"),
      detail: "Opening MIDI input…",
    });
    try {
      await this.startMtc();
      this.startWatchdog();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        source: "mtc",
        lock: "unlocked",
        tc: null,
        tcDisplay: null,
        fpsMatch: true,
        detail: msg,
        lastFrameAtMs: null,
      });
    }
  }

  // --- Internal helpers ------------------------------------------------------

  // ── Shared lock / freewheel / watchdog ──────────────────────────────
  private resetLock(): void {
    this.lockCount = 0;
    this.lastFrame = null;
    this.lastFrameAtMs = null;
    this.lastFreewheelStatusAtMs = null;
    this.recoveringFromFreewheel = false;
    this.deviceGone = null;
    this.clock.reset();
    this.mtc.reset();
    this.ltcDecoder?.reset();
  }

  private emit(next: SyncStatusSnapshot): void {
    this.status = next;
    this.listener?.(next, this.view());
  }

  private view(): TcChaseView {
    const freewheeling =
      this.status.lock === "freewheel" &&
      this.lastFrameAtMs != null &&
      this.clock.isRunning();
    return {
      report: this.clock.report(),
      freewheel: freewheeling
        ? {
            elapsedSec: (performance.now() - this.lastFrameAtMs!) / 1000,
            totalSec: this.clock.unlockAfterMs() / 1000,
          }
        : null,
    };
  }

  private syncClockSettings(): void {
    this.clock.setProjectFps(this.opts.getProjectFps());
    const prefs = this.opts.getChasePrefs?.() ?? DEFAULT_TC_CHASE_PREFS;
    if (prefs === this.appliedPrefs) return;
    this.appliedPrefs = prefs;
    this.clock.setPrefs(prefs);
  }

  private lockedDetail(): string {
    const name = this.source.toUpperCase();
    return this.opts.liveLock === false
      ? `${name} followed as a browser preview`
      : `${name} locked`;
  }

  private unlock(detail: string): void {
    this.lockCount = 0;
    this.recoveringFromFreewheel = false;
    this.lastFreewheelStatusAtMs = null;
    this.clock.noteLost();
    this.setLock("unlocked", detail);
  }

  private setLock(lock: SyncLockState, detail: string): void {
    this.emit({
      ...this.status,
      source: this.source,
      lock,
      detail,
      lastFrameAtMs: this.lastFrameAtMs,
    });
  }

  /**
   * @param atMs when the frame arrived, which can be earlier than now
   * @param locate one "go here" message rather than running timecode
   */
  private acceptFrame(
    tc: SyncTimecodeFrame,
    atMs: number,
    locate = false,
  ): void {
    this.syncClockSettings();
    const fps = this.opts.getProjectFps();
    const showSec = syncFrameToShowSeconds(tc, fps);
    const wasFreewheel = this.status.lock === "freewheel";
    const followed = this.clock.push(showSec, atMs, {
      fpsMatch: fpsMatchForFrame(tc, fps),
      locate,
    });
    if (followed === "ignored") {
      this.emit(this.status);
      return;
    }

    this.lastFrame = tc;
    this.lastFrameAtMs = atMs;
    this.lastFreewheelStatusAtMs = null;
    this.deviceGone = null;
    this.lockCount += 1;

    const fpsMatch = fpsMatchForFrame(tc, fps);
    const mismatch = fpsMismatchDetail(tc, fps);
    let lock: SyncLockState = "locking";
    let detail = `Locking… (${this.lockCount}/${LOCK_FRAMES_NEEDED})`;
    if (this.lockCount >= LOCK_FRAMES_NEEDED) {
      lock = "locked";
      if (wasFreewheel || this.recoveringFromFreewheel) {
        detail = fpsMatch
          ? `${this.lockedDetail()} again after freewheel`
          : `${this.lockedDetail()} again — ${mismatch}`;
        this.recoveringFromFreewheel = false;
      } else {
        detail = fpsMatch
          ? this.lockedDetail()
          : `${this.lockedDetail()} — ${mismatch}`;
      }
    }

    this.emit({
      source: this.source,
      lock,
      tc,
      tcDisplay: formatSyncTimecode(tc),
      fpsMatch,
      detail,
      lastFrameAtMs: atMs,
    });
    this.frameListener?.({ showSec, lock, source: this.source });
  }

  private startWatchdog(): void {
    this.stopWatchdog();
    const tick = () => {
      this.raf = requestAnimationFrame(tick);
      if (this.source === "internal") return;
      if (this.lastFrameAtMs == null) return;
      const now = performance.now();
      const age = now - this.lastFrameAtMs;
      const fps = this.opts.getProjectFps();
      this.syncClockSettings();
      const unlockMs =
        this.status.lock === "locking"
          ? syncUnlockMs(fps)
          : this.clock.unlockAfterMs();
      const running = this.clock.isRunning();
      const why = this.deviceGone ?? "Signal lost";
      if (age > unlockMs) {
        if (this.status.lock !== "unlocked") {
          const ran = this.status.lock === "freewheel" && running;
          this.unlock(
            `${why} — ${
              ran
                ? `freewheel ended after ${formatFreewheelTime(unlockMs / 1000)}`
                : "chase unlocked"
            } (switch Sync → Internal to drive transport)`,
          );
        }
      } else if (age > syncFreewheelMs(fps)) {
        if (this.status.lock === "locked" || this.status.lock === "freewheel") {
          this.recoveringFromFreewheel = true;
          const shouldEmit =
            this.status.lock !== "freewheel" ||
            this.lastFreewheelStatusAtMs == null ||
            now - this.lastFreewheelStatusAtMs >= FREEWHEEL_STATUS_INTERVAL_MS;
          if (!shouldEmit) return;
          this.lastFreewheelStatusAtMs = now;
          this.clock.noteFreewheel();
          const chase = this.clock.sample(now);
          if (!chase) return;
          const tc = absoluteToSyncFrame(chase.showSec, fps, 0);
          this.emit({
            ...this.status,
            source: this.source,
            lock: "freewheel",
            tc,
            tcDisplay: formatSyncTimecode(tc),
            fpsMatch: this.lastFrame
              ? fpsMatchForFrame(this.lastFrame, fps)
              : this.status.fpsMatch,
            detail: running
              ? `${why} — freewheel ${formatFreewheelTime(age / 1000)} of ${formatFreewheelTime(unlockMs / 1000)}`
              : "Source stopped — holding its last timecode",
            lastFrameAtMs: this.lastFrameAtMs,
          });
          if (running) {
            this.frameListener?.({
              showSec: chase.showSec,
              lock: "freewheel",
              source: this.source,
            });
          }
        }
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  private stopWatchdog(): void {
    if (this.raf != null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  private async stopIo(): Promise<void> {
    this.stopWatchdog();

    if (this.midiInput) {
      this.midiInput.removeEventListener("midimessage", this.onMidiMessage);
      this.midiInput = null;
    }
    if (this.midiAccess) {
      this.midiAccess.onstatechange = null;
      this.midiAccess = null;
    }
    this.mtc.reset();

    if (this.processor) {
      this.processor.onaudioprocess = null;
      try {
        this.processor.disconnect();
      } catch {
        /* already disconnected */
      }
      this.processor = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        /* already disconnected */
      }
      this.sourceNode = null;
    }
    if (this.mediaStream) {
      for (const t of this.mediaStream.getTracks()) t.stop();
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
    this.ltcDecoder = null;

    if (this.networkUnsub) {
      this.networkUnsub();
      this.networkUnsub = null;
    }
    if (this.networkKind === "artnet") {
      await window.cueDesktop?.setArtNetListen?.({ enabled: false, port: ARTNET_UDP_PORT });
    } else if (this.networkKind === "sacn") {
      const universe = this.opts.getNetworkBinding?.()?.sacnUniverse ?? 63999;
      await window.cueDesktop?.setSacnListen?.({
        enabled: false,
        port: SACN_UDP_PORT,
        universe,
      });
    }
    this.networkKind = null;
  }

  private async startNetwork(kind: "artnet" | "sacn"): Promise<void> {
    if (!hasNetworkTimecodeUdp()) {
      throw new Error(NETWORK_TIMECODE_WEB);
    }
    const desktop = window.cueDesktop;
    const binding = this.opts.getNetworkBinding?.();
    if (kind === "artnet") {
      const port = binding?.artnetPort ?? ARTNET_UDP_PORT;
      const result = await desktop!.setArtNetListen!({ enabled: true, port });
      if (!result.ok) throw new Error(result.error);
    } else {
      const universe = binding?.sacnUniverse ?? 63999;
      const result = await desktop!.setSacnListen!({
        enabled: true,
        port: SACN_UDP_PORT,
        universe,
      });
      if (!result.ok) throw new Error(result.error);
    }
    this.networkKind = kind;
    this.networkUnsub = desktop!.onNetworkPacket!((packet) => {
      if (this.source !== kind || packet.kind !== kind) return;
      const bytes = base64ToUint8(packet.packetBase64);
      // Main stamped the packet on arrival; take off the time it spent queued here.
      const queuedMs =
        packet.receivedAtMs == null ? 0 : Date.now() - packet.receivedAtMs;
      const now = performance.now() - Math.min(250, Math.max(0, queuedMs));
      if (kind === "artnet") {
        const frame = decodeArtNetTimecode(bytes);
        if (frame) this.acceptFrame(frame, now);
        return;
      }
      const decoded = decodeSacnTimecode(bytes);
      if (!decoded) return;
      const want = this.opts.getNetworkBinding?.()?.sacnUniverse ?? 63999;
      if (decoded.universe !== want) return;
      this.acceptFrame(decoded.tc, now);
    });
    this.emit({
      source: kind,
      lock: "unlocked",
      tc: null,
      tcDisplay: null,
      fpsMatch: true,
      detail:
        kind === "artnet"
          ? `Listening Art-Net UDP ${binding?.artnetPort ?? ARTNET_UDP_PORT}`
          : `Listening sACN universe ${binding?.sacnUniverse ?? 63999}`,
      lastFrameAtMs: null,
    });
  }

  // --- MTC -------------------------------------------------------------------

  private async startMtc(): Promise<void> {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      throw new Error(
        "Needs HTTPS or localhost (secure context) for Web MIDI",
      );
    }
    if (!navigator.requestMIDIAccess) {
      throw new Error(
        "Web MIDI unavailable in this browser — use Chromium or the desktop app",
      );
    }
    let access: MIDIAccess;
    try {
      access = await navigator.requestMIDIAccess({ sysex: true });
    } catch (err) {
      const name =
        err && typeof err === "object" && "name" in err
          ? String((err as { name?: unknown }).name)
          : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        throw new Error(
          "MIDI access denied — allow MIDI in the browser prompt (or System Settings)",
        );
      }
      throw err instanceof Error ? err : new Error(String(err));
    }
    this.midiAccess = access;
    const inputs = [...access.inputs.values()];
    if (inputs.length === 0) {
      throw new Error("No MIDI inputs found");
    }
    const preferredId = this.opts.getMidiInputId?.() || null;
    const preferred = preferredId
      ? inputs.find((i) => i.id === preferredId)
      : null;
    const input = preferred ?? inputs[0]!;
    this.midiInput = input;
    input.addEventListener("midimessage", this.onMidiMessage);
    this.emit({
      source: "mtc",
      lock: "unlocked",
      tc: null,
      tcDisplay: null,
      fpsMatch: true,
      detail: `Listening: ${input.name || input.id}`,
      lastFrameAtMs: null,
    });

    access.onstatechange = () => {
      if (this.source !== "mtc") return;
      if (this.midiInput && this.midiInput.state === "disconnected") {
        this.deviceGone = "MIDI input disconnected";
        // A running clock freewheels through it, like any other lost signal.
        if (this.status.lock === "locked" || this.status.lock === "freewheel") {
          return;
        }
        this.lockCount = 0;
        this.setLock("unlocked", this.deviceGone);
      }
    };
  }

  private handleMidi(ev: MIDIMessageEvent): void {
    const data = ev.data;
    if (!data || data.length < 1) return;
    const now = performance.now();
    // Web MIDI stamps on receipt; this handler can run later.
    const at =
      ev.timeStamp > 0 && now - ev.timeStamp >= 0 && now - ev.timeStamp < 250
        ? ev.timeStamp
        : now;

    if (data[0] === 0xf1 && data.length >= 2) {
      const frame = this.mtc.pushQuarterFrame(data[1]!);
      if (frame) this.acceptFrame(frame, at);
      return;
    }

    if (data[0] === 0xf0) {
      const frame = this.mtc.pushFullFrameSysEx(data);
      if (frame) this.acceptFrame(frame, at, true);
    }
  }

  /** Enumerate Web MIDI input ports for the MTC device picker. */
  static async listMidiInputs(): Promise<MidiInputInfo[]> {
    const result = await TimecodeSync.listMidiInputsDetailed();
    return result.devices;
  }

  /**
   * MIDI input enum with a reason when the list is empty / blocked
   * (permission, insecure context, missing Web MIDI).
   */
  static async listMidiInputsDetailed(): Promise<{
    devices: MidiInputInfo[];
    issue: string | null;
  }> {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      return {
        devices: [],
        issue: "Needs HTTPS or localhost (secure context) for Web MIDI",
      };
    }
    if (!navigator.requestMIDIAccess) {
      return {
        devices: [],
        issue:
          "Web MIDI unavailable in this browser — use Chromium or the desktop app",
      };
    }
    try {
      const access = await navigator.requestMIDIAccess({ sysex: true });
      const devices = [...access.inputs.values()].map((i) => ({
        id: i.id,
        name: i.name || i.id,
        manufacturer: i.manufacturer || "",
      }));
      return {
        devices,
        issue: devices.length === 0 ? "No MIDI inputs found" : null,
      };
    } catch (err) {
      const name =
        err && typeof err === "object" && "name" in err
          ? String((err as { name?: unknown }).name)
          : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        return {
          devices: [],
          issue:
            "MIDI access denied — allow MIDI in the browser prompt (or System Settings)",
        };
      }
      return {
        devices: [],
        issue: err instanceof Error ? err.message : String(err),
      };
    }
  }

  /**
   * Enumerate audioinput devices and probe max channelCount so multichannel
   * desks/interfaces (Wing, Dante, SoundGrid, aggregates) appear with full ch counts.
   * Requests mic permission once, then opens each device briefly.
   */
  static async listLtcAudioDevices(): Promise<LtcAudioDeviceInfo[]> {
    const result = await TimecodeSync.listLtcAudioDevicesDetailed();
    return result.devices;
  }

  /**
   * LTC audio-input enum with a reason when blocked (permission / secure context).
   */
  static async listLtcAudioDevicesDetailed(): Promise<{
    devices: LtcAudioDeviceInfo[];
    issue: string | null;
  }> {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      return {
        devices: [],
        issue: "Needs HTTPS or localhost (secure context) for mic / LTC",
      };
    }
    if (!navigator.mediaDevices?.enumerateDevices) {
      return {
        devices: [],
        issue: "Audio capture unavailable in this browser",
      };
    }
    // Labels + capabilities require a prior permission grant.
    let permissionDenied = false;
    try {
      const warm = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      for (const t of warm.getTracks()) t.stop();
    } catch (err) {
      const name =
        err && typeof err === "object" && "name" in err
          ? String((err as { name?: unknown }).name)
          : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        permissionDenied = true;
      }
      // Still try enumerate — may only get truncated ids without labels.
    }

    const devices = await navigator.mediaDevices.enumerateDevices();
    const inputs = devices.filter((d) => d.kind === "audioinput");
    const out: LtcAudioDeviceInfo[] = [];

    for (const d of inputs) {
      const channelCount = await probeInputChannelCount(d.deviceId);
      out.push({
        deviceId: d.deviceId,
        label: d.label || `Audio input (${d.deviceId.slice(0, 8)}…)`,
        channelCount,
      });
    }
    if (out.length === 0) {
      return {
        devices: [],
        issue: permissionDenied
          ? "Microphone access denied — allow in the browser prompt (or System Settings)"
          : "No audio inputs found",
      };
    }
    if (permissionDenied && out.every((d) => !d.label || d.label.startsWith("Audio input ("))) {
      return {
        devices: out,
        issue:
          "Microphone access denied — labels hidden until permission is granted",
      };
    }
    return { devices: out, issue: null };
  }

  // --- LTC -------------------------------------------------------------------

  private async startLtc(): Promise<void> {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      throw new Error(
        "Needs HTTPS or localhost (secure context) for mic / LTC",
      );
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Audio capture unavailable in this browser");
    }
    const deviceId = this.opts.getLtcDeviceId?.() || null;
    const wantCh = Math.max(0, Math.floor(this.opts.getLtcChannelIndex?.() ?? 0));
    this.ltcChannelIndex = wantCh;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          // Request a high channel count so Dante/Wing/SoundGrid open multichannel.
          channelCount: {
            ideal: Math.max(LTC_CHANNEL_COUNT_IDEAL, wantCh + 1),
            min: 1,
          },
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
    } catch (err) {
      const name =
        err && typeof err === "object" && "name" in err
          ? String((err as { name?: unknown }).name)
          : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        throw new Error(
          "Microphone access denied — allow in the browser prompt (or System Settings)",
        );
      }
      throw err instanceof Error ? err : new Error(String(err));
    }
    this.mediaStream = stream;

    const track = stream.getAudioTracks()[0];
    const settingsCh = track?.getSettings?.().channelCount;
    const capsMax = trackCapabilitiesMaxChannels(track);
    const streamCh = Math.max(
      1,
      capsMax ?? 0,
      typeof settingsCh === "number" ? settingsCh : 0,
      wantCh + 1,
    );
    this.ltcStreamChannelCount = streamCh;
    this.ltcChannelIndex = Math.min(wantCh, streamCh - 1);

    const AC =
      window.AudioContext ||
      (
        window as unknown as {
          webkitAudioContext: typeof AudioContext;
        }
      ).webkitAudioContext;
    const ctx = new AC();
    this.audioCtx = ctx;
    if (ctx.state === "suspended") await ctx.resume();

    const src = ctx.createMediaStreamSource(stream);
    // Prefer explicit multichannel so ChannelSplitter sees Dante/Wing/SoundGrid counts.
    try {
      src.channelCount = streamCh;
      src.channelCountMode = "explicit";
      src.channelInterpretation = "discrete";
    } catch {
      // Some builds reject explicit channelCount — splitter still works with defaults.
    }
    this.sourceNode = src;

    const splitter = ctx.createChannelSplitter(streamCh);
    const tap = ctx.createGain();
    tap.gain.value = 1;
    src.connect(splitter);
    splitter.connect(tap, this.ltcChannelIndex);

    // Mono ScriptProcessor on the selected channel only (never monitored to FOH).
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    this.processor = processor;
    const fps = frameRateApprox(this.opts.getProjectFps());
    this.ltcDecoder = new LtcAudioDecoder(ctx.sampleRate, fps);
    const blockClock = new AudioBlockClock(ctx.sampleRate);
    processor.onaudioprocess = (e) => {
      const input = e.inputBuffer.getChannelData(0);
      const arrivedAt = blockClock.block(input.length, performance.now());
      for (const f of this.ltcDecoder!.pushSamples(input)) {
        this.acceptFrame(f.frame, arrivedAt(f.index));
      }
      e.outputBuffer.getChannelData(0).fill(0);
    };
    tap.connect(processor);
    processor.connect(ctx.destination);

    const trackLabel = track?.label || "Default audio input";
    const chLabel = this.ltcChannelIndex + 1;
    this.emit({
      source: "ltc",
      lock: "unlocked",
      tc: null,
      tcDisplay: null,
      fpsMatch: true,
      detail: `Listening: ${trackLabel} · Ch ${chLabel}/${streamCh}`,
      lastFrameAtMs: null,
    });
  }
}

/** Probe max channels for one audioinput deviceId (opens stream briefly). */
async function probeInputChannelCount(deviceId: string): Promise<number> {
  if (!navigator.mediaDevices?.getUserMedia) return 1;
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: { exact: deviceId },
        channelCount: { ideal: LTC_CHANNEL_COUNT_IDEAL, min: 1 },
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
      video: false,
    });
    const track = stream.getAudioTracks()[0];
    const capsMax = trackCapabilitiesMaxChannels(track);
    const settingsCh = track?.getSettings?.().channelCount;
    // Also ask the Web Audio graph — some drivers only expose count there.
    let graphCh = 0;
    try {
      const AC =
        window.AudioContext ||
        (
          window as unknown as {
            webkitAudioContext: typeof AudioContext;
          }
        ).webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      graphCh = src.channelCount || 0;
      src.disconnect();
      await ctx.close();
    } catch {
      // ignore
    }
    return Math.max(
      1,
      capsMax ?? 0,
      typeof settingsCh === "number" ? settingsCh : 0,
      graphCh,
    );
  } catch {
    return 2; // safe stereo fallback when probe fails
  } finally {
    if (stream) {
      for (const t of stream.getTracks()) t.stop();
    }
  }
}

function trackCapabilitiesMaxChannels(
  track: MediaStreamTrack | undefined,
): number | null {
  if (!track || typeof track.getCapabilities !== "function") return null;
  try {
    const caps = track.getCapabilities() as {
      channelCount?: number | { max?: number; min?: number };
    };
    const cc = caps.channelCount;
    if (typeof cc === "number" && cc > 0) return cc;
    if (cc && typeof cc === "object" && typeof cc.max === "number") {
      return cc.max > 0 ? cc.max : null;
    }
  } catch {
    // getCapabilities can throw on some builds
  }
  return null;
}

function frameRateApprox(label: FrameRateLabel): number {
  switch (label) {
    case "23.976":
      return 24000 / 1001;
    case "24":
      return 24;
    case "25":
      return 25;
    case "29.97 DF":
    case "29.97 NDF":
      return 30000 / 1001;
    case "30":
      return 30;
    default:
      return 25;
  }
}

interface LtcDecodedFrame {
  frame: SyncTimecodeFrame;
  index: number;
}

/**
 * Soft real-time LTC decoder: zero-crossing → bi-phase mark bits → 80-bit frames.
 * Tuned for line-level LTC into the selected mic/input device.
 *
 * Bi-phase mark: transition at every bit start; an extra mid-bit transition
 * means '1', absence means '0'. Intervals between crossings are ~T/2 or ~T.
 */
class LtcAudioDecoder {
  private sampleRate: number;
  private fps: number;
  private samplesPerBit: number;
  private prev = 0;
  private sinceCross = 0;
  private bits: number[] = [];
  private calibratedSpb: number | null = null;
  private pendingHalf = false;
  private started = false;

  constructor(sampleRate: number, fps: number) {
    this.sampleRate = sampleRate;
    this.fps = fps > 0 ? fps : 25;
    this.samplesPerBit = sampleRate / (this.fps * 80);
  }

  reset(): void {
    this.prev = 0;
    this.sinceCross = 0;
    this.bits = [];
    this.calibratedSpb = null;
    this.pendingHalf = false;
    this.started = false;
  }

  setFps(fps: number): void {
    if (!(fps > 0)) return;
    this.fps = fps;
    this.samplesPerBit = this.sampleRate / (this.fps * 80);
  }

  /** Frames completed in this block, with the sample index each one ended on. */
  pushSamples(samples: Float32Array): LtcDecodedFrame[] {
    const out: LtcDecodedFrame[] = [];
    const spb = this.calibratedSpb ?? this.samplesPerBit;
    const halfLo = spb * 0.28;
    const halfHi = spb * 0.72;
    const bitLo = spb * 0.72;
    const bitHi = spb * 1.4;

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i]!;
      this.sinceCross += 1;
      const crossed =
        (this.prev < 0 && s >= 0) || (this.prev >= 0 && s < 0);
      if (crossed) {
        const gap = this.sinceCross;
        this.sinceCross = 0;
        if (!this.started) {
          // First crossing after silence — start of a bit cell
          this.started = true;
          this.pendingHalf = false;
        } else if (gap >= halfLo && gap <= halfHi) {
          if (this.pendingHalf) {
            this.pushBit(1, i, out);
            this.pendingHalf = false;
            this.calibratedSpb = lerp(this.calibratedSpb ?? spb, gap * 2, 0.08);
          } else {
            this.pendingHalf = true;
          }
        } else if (gap >= bitLo && gap <= bitHi) {
          if (this.pendingHalf) {
            // Desync — drop pending half
            this.pendingHalf = false;
          }
          this.pushBit(0, i, out);
          this.calibratedSpb = lerp(this.calibratedSpb ?? spb, gap, 0.08);
        } else if (gap > bitHi * 1.6) {
          this.bits = [];
          this.pendingHalf = false;
          this.started = true; // this crossing restarts a cell
        }
      }
      this.prev = s;
    }
    return out;
  }

  private pushBit(bit: number, index: number, out: LtcDecodedFrame[]): void {
    this.bits.push(bit & 1);
    if (this.bits.length > 160) {
      this.bits.splice(0, this.bits.length - 120);
    }
    if (this.bits.length < 80) return;

    for (
      let start = this.bits.length - 80;
      start >= Math.max(0, this.bits.length - 100);
      start--
    ) {
      const slice = this.bits.slice(start, start + 80);
      const frame = decodeLtcFrameBits(slice);
      if (frame) {
        // Infer fps from frames field when DF flag unset — leave null;
        // project FPS drives show seconds.
        out.push({ frame, index });
        this.bits = this.bits.slice(start + 80);
        break;
      }
    }
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
