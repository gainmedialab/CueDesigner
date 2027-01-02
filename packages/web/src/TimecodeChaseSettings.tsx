/**
 * Timecode panel section: freewheel length, lock-error readings, correction.
 * Settings are editable in a browser; readings and correction need the desktop app.
 */
import { useState } from "react";
import {
  TC_CORRECTION_LIMIT_MAX_MS,
  TC_CORRECTION_LIMIT_MIN_MS,
  TC_FREEWHEEL_MAX_SEC,
  TC_LOCK_ERROR_WEB,
  formatDrift,
  formatFreewheelTime,
  formatSignedMs,
  type TcChasePrefs,
  type TcChaseView,
  type TcLockReport,
} from "@cuedesigner/core";

interface Props {
  desktop: boolean;
  chasing: boolean;
  prefs: TcChasePrefs;
  view: TcChaseView;
  onChange: (patch: Partial<TcChasePrefs>) => void;
  onStopFreewheel: () => void;
  onResetCounters: () => void;
}

function NumberField({
  value,
  min,
  max,
  unit,
  label,
  title,
  testId,
  onCommit,
}: {
  value: number;
  min: number;
  max: number;
  unit: string;
  label: string;
  title: string;
  testId: string;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft == null) return;
    const text = draft.trim().replace(",", ".");
    setDraft(null);
    const n = Number(text);
    if (text === "" || !Number.isFinite(n)) return;
    onCommit(Math.min(max, Math.max(min, n)));
  };
  return (
    <label className="sync-source-field" title={title}>
      {label}
      <input
        className="tc-chase-number"
        inputMode="decimal"
        data-testid={testId}
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape" && draft != null) {
            e.stopPropagation();
            setDraft(null);
          }
        }}
      />
      {unit}
    </label>
  );
}

function measurementStatus(report: TcLockReport, chasing: boolean): string {
  if (!chasing) return "Choose a Sync source to measure it.";
  switch (report.source) {
    case "idle":
      return "Waiting for timecode.";
    case "measuring":
      return "Measuring. Needs 2 seconds of running timecode.";
    case "steady":
      return `Measured over the last ${Math.round(report.windowSec)} s, against this computer’s clock.`;
    case "stopped":
      return "The source is stopped.";
    case "lost":
      return "No signal.";
    default: {
      const _exhaustive: never = report.source;
      return _exhaustive;
    }
  }
}

function correctionStatus(view: TcChaseView, chasing: boolean): string {
  const { report, freewheel } = view;
  if (report.correction === "off") {
    return "Off. The clock follows each frame as received.";
  }
  if (!chasing || report.source === "idle" || report.source === "lost") {
    return "On. Starts once a source is measured.";
  }
  if (report.correction === "on") {
    return freewheel
      ? "Freewheeling from the corrected clock."
      : `Correcting: ${formatSignedMs(report.appliedMs)} on the last frame.`;
  }
  return `Not correcting: ${report.correctionReason}. The clock follows each frame as received.`;
}

export function TimecodeChaseSettings({
  desktop,
  chasing,
  prefs,
  view,
  onChange,
  onStopFreewheel,
  onResetCounters,
}: Props) {
  const { report, freewheel } = view;
  const readings: [string, string, string, string][] = [
    [
      "error",
      "Lock error",
      formatSignedMs(report.errorMs),
      "Last frame against the steady clock. + means the frame is ahead.",
    ],
    [
      "jitter",
      "Jitter",
      report.jitterMs == null ? "—" : `${report.jitterMs.toFixed(1)} ms`,
      "Typical distance of a frame from the steady clock (RMS).",
    ],
    [
      "peak",
      "Peak",
      report.peakMs == null ? "—" : `${report.peakMs.toFixed(1)} ms`,
      "Largest distance in the measured time.",
    ],
    [
      "drift",
      "Drift",
      formatDrift(report.driftPpm),
      "How much the source gains on this computer’s clock each minute. Needs 5 seconds.",
    ],
    [
      "missing",
      "Missing frames",
      String(report.missingFrames),
      "Frames that never arrived while the signal was present.",
    ],
    [
      "dropouts",
      "Dropouts",
      String(report.dropouts),
      "Times the signal was lost long enough to freewheel.",
    ],
    [
      "jumps",
      "Jumps",
      String(report.jumps),
      "Times incoming timecode moved to another position.",
    ],
    [
      "ignored",
      "Ignored frames",
      String(report.ignoredFrames),
      "Stray frames the clock did not follow. Only while correcting or freewheeling.",
    ],
    [
      "relock",
      "Error on return",
      formatSignedMs(report.relockErrorMs),
      "Returning signal against the freewheeling clock, last time it came back.",
    ],
  ];

  return (
    <div
      id="timecode-chase"
      className="timecode-section tc-chase"
      aria-label="Freewheel and lock error"
      data-testid="tc-chase"
    >
      <h3 className="timecode-section-title">Freewheel</h3>
      <div className="tc-chase-row">
        <NumberField
          label="Keep running for"
          unit="seconds after the signal is lost"
          value={prefs.freewheelSec}
          min={0}
          max={TC_FREEWHEEL_MAX_SEC}
          title={`0 to ${TC_FREEWHEEL_MAX_SEC} seconds. 0 turns freewheel off.`}
          testId="tc-freewheel-sec"
          onCommit={(freewheelSec) => onChange({ freewheelSec })}
        />
        {prefs.freewheelSec === 0 ? (
          <span className="tc-chase-state">Off</span>
        ) : null}
      </div>
      {freewheel ? (
        <div className="tc-freewheel-live" data-testid="tc-freewheel-live">
          <progress
            max={freewheel.totalSec}
            value={Math.min(freewheel.elapsedSec, freewheel.totalSec)}
            aria-label="Freewheel time used"
          />
          <span>
            {formatFreewheelTime(freewheel.totalSec - freewheel.elapsedSec)} left
          </span>
          <button
            type="button"
            data-testid="tc-freewheel-stop"
            title="Stop the clock now. It locks again when the signal returns."
            onClick={onStopFreewheel}
          >
            Stop Freewheel
          </button>
        </div>
      ) : null}
      <p className="tc-map-hint">
        Cues keep firing while it runs. Stopping the source on purpose can look
        like a lost signal.
      </p>

      <h3 className="timecode-section-title">Lock error</h3>
      {desktop ? (
        <>
          <dl className="tc-lock-readings">
            {readings.map(([id, label, value, title]) => (
              <div key={id} title={title}>
                <dt>{label}</dt>
                <dd data-testid={`tc-lock-${id}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="tc-chase-row">
            <p className="tc-map-hint" data-testid="tc-lock-status">
              {measurementStatus(report, chasing)}
            </p>
            <button
              type="button"
              className="tc-chase-reset"
              data-testid="tc-lock-reset"
              title="Set the counters and Error on return back to zero"
              disabled={!chasing}
              onClick={onResetCounters}
            >
              Reset Counts
            </button>
          </div>
        </>
      ) : (
        <p className="media-cap-hint" data-testid="tc-lock-web-note">
          {TC_LOCK_ERROR_WEB}. Settings are saved in this browser only.
        </p>
      )}

      <h3 className="timecode-section-title">Correction</h3>
      <div className="tc-chase-row">
        <label className="tc-map-check">
          <input
            type="checkbox"
            data-testid="tc-correction-toggle"
            checked={desktop && prefs.correctionEnabled}
            disabled={!desktop}
            onChange={(e) => onChange({ correctionEnabled: e.target.checked })}
          />
          Correct incoming timecode
        </label>
        <NumberField
          label="Limit"
          unit="ms"
          value={prefs.correctionLimitMs}
          min={TC_CORRECTION_LIMIT_MIN_MS}
          max={TC_CORRECTION_LIMIT_MAX_MS}
          title={`${TC_CORRECTION_LIMIT_MIN_MS} to ${TC_CORRECTION_LIMIT_MAX_MS} ms. Correction never adds more than this to a frame, and pauses when jitter is above it.`}
          testId="tc-correction-limit"
          onCommit={(correctionLimitMs) => onChange({ correctionLimitMs })}
        />
      </div>
      {desktop ? (
        <p
          className={`tc-chase-state tc-correction-${report.correction}`}
          data-testid="tc-correction-status"
        >
          {correctionStatus(view, chasing)}
        </p>
      ) : null}
      <p className="tc-map-hint">
        Smooths jitter, ignores stray frames and freewheels at the measured
        speed. A real jump in timecode is followed after 3 matching frames.
      </p>
    </div>
  );
}
