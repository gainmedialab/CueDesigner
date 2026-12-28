/**
 * Chase clock for incoming timecode: freewheel, lock-error measurement and
 * optional correction. Pure and time-injected, so it runs the same in tests and
 * behind LTC, MTC, Art-Net and sACN.
 *
 * All show times are absolute show-TC seconds. All wall times are
 * performance.now()-style milliseconds.
 */

import { syncFreewheelMs, syncUnlockMs } from "./timecodeIo.js";
import { frameRateInfo } from "./time.js";
import type { FrameRateLabel } from "./types.js";

// ── Settings (per computer, never in the show file) ──────────────────

export interface TcChasePrefs {
  /** Seconds the clock keeps running after the signal is lost. 0 = off. */
  freewheelSec: number;
  correctionEnabled: boolean;
  /** Furthest the corrected clock may sit from an incoming frame. */
  correctionLimitMs: number;
}

export const TC_FREEWHEEL_MAX_SEC = 3600;
export const TC_CORRECTION_LIMIT_MIN_MS = 5;
export const TC_CORRECTION_LIMIT_MAX_MS = 250;

export const DEFAULT_TC_CHASE_PREFS: Readonly<TcChasePrefs> = {
  freewheelSec: 2,
  correctionEnabled: false,
  correctionLimitMs: 50,
};

/** Lock measurement needs the desktop app's timecode inputs. */
export const TC_LOCK_ERROR_WEB =
  "Lock-error measurement and correction need the desktop app";

function clampNumber(
  raw: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (raw === null || raw === "" || typeof raw === "boolean") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function normalizeTcChasePrefs(raw: unknown): TcChasePrefs {
  const d = DEFAULT_TC_CHASE_PREFS;
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    freewheelSec:
      Math.round(
        clampNumber(s.freewheelSec ?? null, 0, TC_FREEWHEEL_MAX_SEC, d.freewheelSec) *
          10,
      ) / 10,
    correctionEnabled: s.correctionEnabled === true,
    correctionLimitMs: Math.round(
      clampNumber(
        s.correctionLimitMs ?? null,
        TC_CORRECTION_LIMIT_MIN_MS,
        TC_CORRECTION_LIMIT_MAX_MS,
        d.correctionLimitMs,
      ),
    ),
  };
}

// ── Report shown in the Timecode panel ───────────────────────────────

export type TcSourceState =
  /** No usable frames yet. */
  | "idle"
  /** Running, but not long enough to judge. */
  | "measuring"
  | "steady"
  /** Same frame repeating, or an MTC locate. */
  | "stopped"
  | "lost";

export type TcCorrectionState = "off" | "waiting" | "on" | "paused";

export interface TcLockReport {
  source: TcSourceState;
  /** Last frame minus the measured steady clock. Positive = frame is ahead. */
  errorMs: number | null;
  /** RMS and largest distance of recent frames from the steady clock. */
  jitterMs: number | null;
  peakMs: number | null;
  /** Source speed against this computer's clock. Null until measured long enough. */
  driftPpm: number | null;
  windowSec: number;
  missingFrames: number;
  /** Times the signal went quiet long enough to freewheel. */
  dropouts: number;
  /** Times incoming timecode moved to a different position. */
  jumps: number;
  /** Stray frames correction (or freewheel) refused to follow. */
  ignoredFrames: number;
  /** Returning signal minus the freewheeling clock, last time it came back. */
  relockErrorMs: number | null;
  correction: TcCorrectionState;
  /** Why correction is not moving the clock, when it is switched on. */
  correctionReason: string | null;
  /** What correction adds to the incoming frame right now. */
  appliedMs: number;
}

export function emptyTcLockReport(): TcLockReport {
  return {
    source: "idle",
    errorMs: null,
    jitterMs: null,
    peakMs: null,
    driftPpm: null,
    windowSec: 0,
    missingFrames: 0,
    dropouts: 0,
    jumps: 0,
    ignoredFrames: 0,
    relockErrorMs: null,
    correction: "off",
    correctionReason: null,
    appliedMs: 0,
  };
}

/** Signed milliseconds for the panel, e.g. "+3.2 ms". */
export function formatSignedMs(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const abs = Math.abs(ms);
  if (abs >= 1000) return `${ms < 0 ? "−" : "+"}${(abs / 1000).toFixed(2)} s`;
  const text = abs.toFixed(1);
  if (text === "0.0") return "0.0 ms";
  return `${ms < 0 ? "−" : "+"}${text} ms`;
}

/** Drift as milliseconds gained or lost each minute. */
export function formatDrift(ppm: number | null): string {
  if (ppm == null) return "—";
  return `${formatSignedMs((ppm * 60) / 1000)}/min`;
}

/** Freewheel lengths and countdowns, e.g. "2.0 s" or "4:05". */
export function formatFreewheelTime(sec: number): string {
  const s = Math.max(0, sec);
  if (s < 60) return `${s.toFixed(1)} s`;
  const whole = Math.floor(s);
  const mm = Math.floor(whole / 60);
  return `${mm}:${String(whole % 60).padStart(2, "0")}`;
}

// ── Chase clock ──────────────────────────────────────────────────────

const WINDOW_MS = 10_000;
/** Correction and jitter need this much running signal first. */
const MIN_SPAN_MS = 2_000;
const MIN_SAMPLES = 20;
/** Drift over shorter spans is mostly jitter. */
const DRIFT_SPAN_MS = 5_000;
/** Beyond this the source is varispeed, not drift. */
const MAX_DRIFT_PPM = 10_000;
/** A new position must hold for this many frames before a protected clock moves. */
const JUMP_CONFIRM_FRAMES = 3;
/**
 * Small backward steps wait for the source instead, so cues cannot fire twice.
 * Longer than the loss detection time (8 frames, 334 ms at 23.976) so a stall too
 * short to count as a loss cannot step back.
 */
const BACKSTEP_HOLD_SEC = 0.35;

interface Fit {
  meanAt: number;
  meanShow: number;
  /** Show seconds per wall second. */
  slope: number;
  slopeStdErr: number;
  jitterSec: number;
  peakSec: number;
  spanMs: number;
  count: number;
}

interface Candidate {
  show: number;
  at: number;
  lastShow: number;
  frames: { show: number; at: number }[];
}

/** What the Timecode panel shows next to the lock status. */
export interface TcChaseView {
  report: TcLockReport;
  /** Set while the clock runs without a signal. */
  freewheel: { elapsedSec: number; totalSec: number } | null;
}

export function emptyTcChaseView(): TcChaseView {
  return { report: emptyTcLockReport(), freewheel: null };
}

export interface TcChaseSample {
  showSec: number;
  running: boolean;
}

export type TcPushResult =
  /** The clock follows this frame. */
  | "followed"
  /** A stray frame: the clock stayed where it was. */
  | "ignored";

export class TimecodeChaseClock {
  private prefs: TcChasePrefs = { ...DEFAULT_TC_CHASE_PREFS };
  private fps: FrameRateLabel = "25";

  private samples: { at: number; show: number }[] = [];
  private fit: Fit | null = null;
  private candidate: Candidate | null = null;

  private last: number | null = null;
  /** Last frame that agreed with the clock; stray frames do not move it. */
  private good = { show: 0, at: 0 };
  /** When `last` first arrived; repeats of the same frame do not move it. */
  private valueAt = 0;
  private signalAt = 0;
  private running = false;
  private freewheeling = false;
  private lost = false;
  private minStepFrames = Infinity;

  private fpsMatch = true;
  private applied = 0;
  private rate = 1;
  private correction: TcCorrectionState = "off";
  private correctionReason: string | null = null;

  private floor: number | null = null;

  private errorSec: number | null = null;
  private relockErrorSec: number | null = null;
  private missingFrames = 0;
  private dropouts = 0;
  private jumps = 0;
  private ignoredFrames = 0;

  /** Turning correction off takes effect on the next sample, not the next frame. */
  setPrefs(prefs: TcChasePrefs): void {
    this.prefs = prefs;
    this.updateCorrection();
  }

  setProjectFps(fps: FrameRateLabel): void {
    if (fps === this.fps) return;
    this.fps = fps;
    // The same frame numbers now mean different seconds.
    this.reset();
  }

  /** New source or route. */
  reset(): void {
    this.last = null;
    this.running = false;
    this.freewheeling = false;
    this.lost = false;
    this.candidate = null;
    this.floor = null;
    this.restartWindow();
    this.resetCounters();
  }

  resetCounters(): void {
    this.missingFrames = 0;
    this.dropouts = 0;
    this.jumps = 0;
    this.ignoredFrames = 0;
    this.relockErrorSec = null;
  }

  /** Age after which the watchdog unlocks. */
  unlockAfterMs(): number {
    const detect = syncFreewheelMs(this.fps);
    // A parked source is not a lost one: hold its frame briefly so a DAW that
    // sends one locate at a time still steers the playhead.
    if (!this.running) return syncUnlockMs(this.fps);
    return Math.max(detect, this.prefs.freewheelSec * 1000);
  }

  isRunning(): boolean {
    return this.running;
  }

  /** The watchdog saw the signal go quiet. */
  noteFreewheel(): void {
    if (this.freewheeling) return;
    this.freewheeling = true;
    this.candidate = null;
    if (this.running) this.dropouts += 1;
  }

  /** Freewheel ran out, or the operator stopped it. */
  noteLost(): void {
    this.lost = true;
    this.freewheeling = false;
    this.running = false;
    this.candidate = null;
    this.floor = null;
    this.restartWindow();
  }

  /**
   * Take one incoming frame.
   * @param opts.locate a single "go here" message (MTC full frame), not running TC
   */
  push(
    showSec: number,
    atMs: number,
    opts: { fpsMatch: boolean; locate?: boolean },
  ): TcPushResult {
    this.fpsMatch = opts.fpsMatch;
    if (this.last == null || this.lost) {
      this.lost = false;
      this.take(showSec, atMs, false);
      this.good = { show: showSec, at: atMs };
      this.samples = [{ at: atMs, show: showSec }];
      return "followed";
    }
    if (opts.locate) {
      if (showSec !== this.last) this.jumps += 1;
      this.freewheeling = false;
      this.restartWindow();
      this.floor = null;
      this.candidate = null;
      this.take(showSec, atMs, false);
      this.good = { show: showSec, at: atMs };
      this.updateCorrection();
      return "followed";
    }

    if (showSec === this.last && !this.freewheeling) {
      this.signalAt = atMs;
      if (this.running && atMs - this.valueAt >= Math.max(100, 3 * this.frameMs())) {
        if (this.candidate) this.jumps += 1;
        this.candidate = null;
        this.running = false;
        this.good = { show: showSec, at: atMs };
        this.restartWindow();
        this.updateCorrection();
      }
      return "followed";
    }

    const expected = this.expectedAt(atMs);
    const error = showSec - expected;
    const step = showSec - this.last;
    const frameSec = this.frameMs() / 1000;
    const tolerance = Math.max(0.1, 2.5 * frameSec);
    // The next frame in sequence is never a jump, however late it arrives.
    const inSequence =
      !this.freewheeling &&
      this.candidate == null &&
      step > 0 &&
      step <= 2.5 * frameSec;

    if (this.running && !inSequence && Math.abs(error) > tolerance) {
      return this.takeOutlier(showSec, atMs, error);
    }
    if (!this.running && (step < 0 || step > tolerance)) {
      this.jumps += 1;
      this.restartWindow();
      this.floor = null;
    }

    if (this.freewheeling) {
      if (this.running) this.relockErrorSec = error;
      this.freewheeling = false;
      this.restartWindow();
    } else if (this.running) {
      this.errorSec = error;
      if (!this.candidate) this.countMissing(step / frameSec);
    }
    this.candidate = null;
    this.take(showSec, atMs, step > 0 || this.running);
    this.good = { show: showSec, at: atMs };
    this.addSample(showSec, atMs);
    this.updateCorrection();
    return "followed";
  }

  /** Clock reading at a moment, or null when there is nothing to follow. */
  sample(nowMs: number): TcChaseSample | null {
    if (this.last == null || this.lost) return null;
    if (nowMs - this.signalAt > this.unlockAfterMs()) return null;
    let show = this.read(nowMs);
    if (this.running) {
      if (
        this.floor != null &&
        show < this.floor &&
        this.floor - show < BACKSTEP_HOLD_SEC
      ) {
        show = this.floor;
      }
      this.floor = show;
    } else if (this.floor != null) {
      // Overshoot between the last frame and noticing the source had parked.
      if (this.floor > show && this.floor - show < BACKSTEP_HOLD_SEC) {
        show = this.floor;
      }
    }
    return { showSec: show, running: this.running };
  }

  report(): TcLockReport {
    const fit = this.fit;
    const judged = fit != null && this.isJudged(fit);
    const ppm = fit ? (fit.slope - 1) * 1e6 : 0;
    return {
      source: this.lost
        ? "lost"
        : this.last == null
          ? "idle"
          : !this.running && this.samples.length < 2
            ? "stopped"
            : judged
              ? "steady"
              : "measuring",
      errorMs: judged && this.errorSec != null ? this.errorSec * 1000 : null,
      jitterMs: judged ? fit.jitterSec * 1000 : null,
      peakMs: judged ? fit.peakSec * 1000 : null,
      driftPpm: judged && fit.spanMs >= DRIFT_SPAN_MS ? ppm : null,
      windowSec: fit ? fit.spanMs / 1000 : 0,
      missingFrames: this.missingFrames,
      dropouts: this.dropouts,
      jumps: this.jumps,
      ignoredFrames: this.ignoredFrames,
      relockErrorMs:
        this.relockErrorSec == null ? null : this.relockErrorSec * 1000,
      correction: this.correction,
      correctionReason: this.correctionReason,
      appliedMs: this.applied * 1000,
    };
  }

  // ── internals ──────────────────────────────────────────────────────

  private frameMs(): number {
    return 1000 / frameRateInfo(this.fps).fps;
  }

  private isJudged(fit: Fit): boolean {
    return fit.spanMs >= MIN_SPAN_MS && fit.count >= MIN_SAMPLES;
  }

  private take(show: number, at: number, running: boolean): void {
    this.last = show;
    this.valueAt = at;
    this.signalAt = at;
    this.running = running;
  }

  /** Clock without the backward-step hold. */
  private read(nowMs: number): number {
    const last = this.last!;
    if (!this.running) return last;
    const quiet = nowMs - this.signalAt;
    const coastAfter = Math.max(150, 4 * this.frameMs());
    const correcting = this.correction === "on";
    if (!correcting && !this.freewheeling && quiet <= coastAfter) return last;
    const limit = Math.max(
      this.prefs.freewheelSec * 1000,
      correcting ? coastAfter : 0,
    );
    const end = Math.min(nowMs, this.signalAt + limit);
    const elapsed = Math.max(0, end - this.valueAt) / 1000;
    return last + this.applied + elapsed * this.rate;
  }

  /** Where the source should be now, from its own steady clock when known. */
  private expectedAt(atMs: number): number {
    if (!this.running) return this.last!;
    if (this.freewheeling) return this.read(atMs);
    const fit = this.fit;
    if (fit && this.isJudged(fit)) return lineAt(fit, atMs);
    return this.good.show + (atMs - this.good.at) / 1000;
  }

  private takeOutlier(
    show: number,
    at: number,
    error: number,
  ): TcPushResult {
    const c = this.candidate;
    const frameSec = this.frameMs() / 1000;
    const consistent =
      c != null &&
      show >= c.lastShow &&
      (show === c.show ||
        Math.abs(show - c.show - (at - c.at) / 1000) <=
          Math.max(0.05, 1.5 * frameSec));
    if (consistent) {
      c.lastShow = show;
      c.frames.push({ show, at });
    } else {
      this.candidate = { show, at, lastShow: show, frames: [{ show, at }] };
    }
    const chain = this.candidate!;

    if (chain.frames.length >= JUMP_CONFIRM_FRAMES) {
      this.candidate = null;
      if (this.freewheeling) this.relockErrorSec = error;
      else this.jumps += 1;
      this.freewheeling = false;
      this.restartWindow();
      this.floor = null;
      this.samples = [...chain.frames];
      this.take(show, at, show > chain.show);
      this.good = { show, at };
      this.updateCorrection();
      return "followed";
    }
    if (this.correction === "on" || this.freewheeling) {
      this.ignoredFrames += 1;
      return "ignored";
    }
    // Correction off: every frame sets the clock exactly as received.
    this.take(show, at, true);
    return "followed";
  }

  private countMissing(stepFrames: number): void {
    const step = Math.round(stepFrames);
    if (step < 1) return;
    // MTC completes every second frame, so learn the step instead of assuming 1.
    this.minStepFrames = Math.min(this.minStepFrames, step);
    this.missingFrames += Math.max(0, Math.round(step / this.minStepFrames) - 1);
  }

  private addSample(show: number, at: number): void {
    this.samples.push({ at, show });
    const oldest = at - WINDOW_MS;
    while (this.samples.length > 0 && this.samples[0]!.at < oldest) {
      this.samples.shift();
    }
    this.fit = fitLine(this.samples);
  }

  private restartWindow(): void {
    this.samples = [];
    this.fit = null;
    this.errorSec = null;
    this.minStepFrames = Infinity;
    this.applied = 0;
    this.rate = 1;
    this.correction = this.prefs.correctionEnabled ? "waiting" : "off";
    this.correctionReason = this.prefs.correctionEnabled ? WAIT_REASON : null;
  }

  private updateCorrection(): void {
    this.applied = 0;
    this.rate = 1;
    this.correctionReason = null;
    if (!this.prefs.correctionEnabled) {
      this.correction = "off";
      return;
    }
    const fit = this.fit;
    if (!this.fpsMatch) {
      this.correction = "paused";
      this.correctionReason = FPS_REASON;
      return;
    }
    if (!fit || !this.isJudged(fit)) {
      this.correction = "waiting";
      this.correctionReason = WAIT_REASON;
      return;
    }
    const limitSec = this.prefs.correctionLimitMs / 1000;
    if (Math.abs(fit.slope - 1) * 1e6 > MAX_DRIFT_PPM) {
      this.correction = "paused";
      this.correctionReason = "The source is not running at normal speed";
      return;
    }
    if (fit.jitterSec > limitSec) {
      this.correction = "paused";
      this.correctionReason = "Jitter is above the limit";
      return;
    }
    this.correction = "on";
    const wanted = lineAt(fit, this.valueAt) - this.last!;
    this.applied = Math.min(limitSec, Math.max(-limitSec, wanted));
    // An uncertain speed would make a long freewheel worse than plain 1×.
    if (
      fit.spanMs >= DRIFT_SPAN_MS &&
      Math.abs(fit.slope - 1) > 3 * fit.slopeStdErr
    ) {
      this.rate = fit.slope;
    }
  }
}

const WAIT_REASON = "Measuring the signal first";
const FPS_REASON = "Incoming frame rate does not match the project";

function lineAt(fit: Fit, at: number): number {
  return fit.meanShow + ((at - fit.meanAt) / 1000) * fit.slope;
}

function fitLine(samples: readonly { at: number; show: number }[]): Fit | null {
  const n = samples.length;
  if (n < 3) return null;
  let meanAt = 0;
  let meanShow = 0;
  for (const s of samples) {
    meanAt += s.at / n;
    meanShow += s.show / n;
  }
  let sxx = 0;
  let sxy = 0;
  for (const s of samples) {
    const x = (s.at - meanAt) / 1000;
    sxx += x * x;
    sxy += x * (s.show - meanShow);
  }
  if (!(sxx > 0)) return null;
  const slope = sxy / sxx;
  let sq = 0;
  let peak = 0;
  for (const s of samples) {
    const r = s.show - meanShow - ((s.at - meanAt) / 1000) * slope;
    sq += r * r;
    peak = Math.max(peak, Math.abs(r));
  }
  return {
    meanAt,
    meanShow,
    slope,
    slopeStdErr: Math.sqrt(sq / Math.max(1, n - 2) / sxx),
    jitterSec: Math.sqrt(sq / n),
    peakSec: peak,
    spanMs: samples[n - 1]!.at - samples[0]!.at,
    count: n,
  };
}

// ── Arrival times for block-based audio ──────────────────────────────

const AUDIO_GAP_MS = 250;

/**
 * Turns "this audio block was handed over now" into per-sample wall times.
 * Callbacks only ever run late, so the earliest recent one marks the true pace.
 */
export class AudioBlockClock {
  private total = 0;
  private offsets: number[] = [];
  private readonly sampleRate: number;

  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
  }

  /** Call once per block; returns wall time for a sample index in that block. */
  block(length: number, nowMs: number): (index: number) => number {
    const start = this.total;
    this.total += length;
    const latest = nowMs - (this.total / this.sampleRate) * 1000;
    // Audio itself stopped for a while (device stall, system sleep): the old pace
    // would date every following frame in the past.
    if (latest - Math.min(...this.offsets) > AUDIO_GAP_MS) this.offsets = [];
    this.offsets.push(latest);
    if (this.offsets.length > 48) this.offsets.shift();
    const offset = Math.min(...this.offsets);
    return (index) => offset + ((start + index) / this.sampleRate) * 1000;
  }
}
