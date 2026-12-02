import {
  bpmAt,
  clampBpm,
  isSameTempoTime,
  removeTempoEventAt,
  setTempoEventCurve,
  tempoMapFromSettings,
  tempoSegmentKind,
  timeToLanePercent,
  upsertTempoEvent,
  type ProjectViewSettings,
  type TempoCurve,
  type TempoEvent,
} from "@cuedesigner/core";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const BPM_PAD = 8; // vertical padding inside lane (px-equivalent via %)
const MIN_BPM_SPAN = 40;

function bpmRange(events: readonly TempoEvent[]): { lo: number; hi: number } {
  let lo = Infinity;
  let hi = -Infinity;
  for (const e of events) {
    lo = Math.min(lo, e.bpm);
    hi = Math.max(hi, e.bpm);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    return { lo: 60, hi: 180 };
  }
  if (hi - lo < MIN_BPM_SPAN) {
    const mid = (lo + hi) / 2;
    lo = mid - MIN_BPM_SPAN / 2;
    hi = mid + MIN_BPM_SPAN / 2;
  }
  lo = Math.max(20, Math.floor(lo / 10) * 10 - 10);
  hi = Math.min(400, Math.ceil(hi / 10) * 10 + 10);
  if (hi <= lo) {
    lo = 60;
    hi = 180;
  }
  return { lo, hi };
}

function bpmToYPct(bpm: number, lo: number, hi: number): number {
  const t = (bpm - lo) / (hi - lo);
  return BPM_PAD + (100 - 2 * BPM_PAD) * (1 - Math.max(0, Math.min(1, t)));
}

function yPctToBpm(yPct: number, lo: number, hi: number): number {
  const usable = 100 - 2 * BPM_PAD;
  const t = 1 - (yPct - BPM_PAD) / usable;
  return lo + Math.max(0, Math.min(1, t)) * (hi - lo);
}

function isDeleteKey(key: string, code: string): boolean {
  return key === "Backspace" || key === "Delete" || code === "Backspace" || code === "Delete";
}

/** Match App.tsx: block only real text entry, not focused buttons. */
function isTextEntryTarget(el: EventTarget | null): boolean {
  const fromEvent = el instanceof Element ? el : null;
  const active =
    document.activeElement instanceof Element ? document.activeElement : null;
  for (const start of [fromEvent, active]) {
    if (!start) continue;
    const target = start.closest(
      "input, textarea, select, [contenteditable=true]",
    );
    if (!target) continue;
    if (target instanceof HTMLTextAreaElement) {
      if (!target.disabled && !target.readOnly) return true;
      continue;
    }
    if (target instanceof HTMLSelectElement) {
      if (!target.disabled) return true;
      continue;
    }
    if (target instanceof HTMLInputElement) {
      const type = (target.type || "text").toLowerCase();
      const textLike =
        type === "text" ||
        type === "search" ||
        type === "email" ||
        type === "url" ||
        type === "tel" ||
        type === "password" ||
        type === "number";
      if (textLike && !target.disabled && !target.readOnly) return true;
      continue;
    }
    return true;
  }
  return false;
}

export interface TempoTrackProps {
  settings: ProjectViewSettings;
  durationSec: number;
  /** Current playhead (file-relative) for + at playhead. */
  playheadSec: number;
  editsLocked: boolean;
  showModeBanner: string;
  onChangeMap: (tempoMap: TempoEvent[], bpm: number) => void;
  allowEdit: () => boolean;
  /** Snap absolute time when placing / dragging horizontally. */
  snapTime: (tAbs: number) => number;
  formatPlayheadTime: (tAbs: number) => string;
  onStatus?: (message: string) => void;
}

/**
 * Cubase-style tempo track: timeline-adjacent BPM graph with points +
 * jump/ramp segments. Absolute times stay file-relative; Abs/TC unchanged.
 */
export function TempoTrack({
  settings,
  durationSec,
  playheadSec,
  editsLocked,
  showModeBanner,
  onChangeMap,
  allowEdit,
  snapTime,
  formatPlayheadTime,
  onStatus,
}: TempoTrackProps) {
  const events = useMemo(
    () => tempoMapFromSettings(settings),
    [settings],
  );
  const { lo, hi } = useMemo(() => bpmRange(events), [events]);
  const rootRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);
  const pointRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  /** Live BPM while dragging a point (shown as a floating label). */
  const [dragBpm, setDragBpm] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const duration = Math.max(0.001, durationSec);

  const clientToTimeBpm = useCallback(
    (clientX: number, clientY: number): { tAbs: number; bpm: number } | null => {
      const el = laneRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (!(rect.width > 0) || !(rect.height > 0)) return null;
      const xPct = ((clientX - rect.left) / rect.width) * 100;
      const yPct = ((clientY - rect.top) / rect.height) * 100;
      const tAbs = Math.max(
        0,
        Math.min(duration, (xPct / 100) * duration),
      );
      const bpm = clampBpm(yPctToBpm(yPct, lo, hi));
      return { tAbs, bpm };
    },
    [duration, lo, hi],
  );

  const polyline = useMemo(() => {
    if (events.length === 0) return "";
    const pts: string[] = [];
    // Cubase geometry: different t → ramp samples; same t → vertical jump
    for (let i = 0; i < events.length; i++) {
      const cur = events[i]!;
      const next = events[i + 1];
      const x0 = timeToLanePercent(cur.tAbs, duration);
      const y0 = bpmToYPct(cur.bpm, lo, hi);
      pts.push(`${x0},${y0}`);
      if (!next) continue;
      const kind = tempoSegmentKind(cur, next);
      if (kind === "ramp" && next.tAbs > cur.tAbs) {
        const steps = 12;
        for (let s = 1; s < steps; s++) {
          const t = cur.tAbs + ((next.tAbs - cur.tAbs) * s) / steps;
          const bpm = bpmAt(t, settings);
          pts.push(
            `${timeToLanePercent(t, duration)},${bpmToYPct(bpm, lo, hi)}`,
          );
        }
      } else if (kind === "jump") {
        // Coincident pair — vertical step at this time
        pts.push(`${x0},${bpmToYPct(next.bpm, lo, hi)}`);
      }
    }
    // Hold to end of timeline
    const last = events[events.length - 1]!;
    pts.push(
      `${timeToLanePercent(duration, duration)},${bpmToYPct(last.bpm, lo, hi)}`,
    );
    return pts.join(" ");
  }, [events, duration, lo, hi, settings]);

  const applyUpsert = useCallback(
    (tAbs: number, bpm: number, curve?: TempoCurve) => {
      const next = upsertTempoEvent(settings, tAbs, bpm, curve);
      onChangeMap(next.tempoMap, next.bpm);
    },
    [settings, onChangeMap],
  );

  const onLanePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (editsLocked) return;
    if (e.button !== 0) return;
    // Ignore if clicking a point (handled separately)
    if ((e.target as HTMLElement).closest(".tempo-track-point")) return;
    if (!allowEdit()) return;
    const hit = clientToTimeBpm(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    const t = snapTime(hit.tAbs);
    applyUpsert(t, hit.bpm);
    // Select the nearest event after upsert
    const map = upsertTempoEvent(settings, t, hit.bpm).tempoMap;
    const idx = map.findIndex((ev) => Math.abs(ev.tAbs - t) < 0.001);
    setSelectedIdx(idx >= 0 ? idx : null);
  };

  const onPointPointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    idx: number,
  ) => {
    if (editsLocked) return;
    if (e.button !== 0) return;
    if (!allowEdit()) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedIdx(idx);
    setDragIdx(idx);
    setDragBpm(events[idx]?.bpm ?? null);
    e.currentTarget.focus();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragIdx == null || editsLocked) return;
    const hit = clientToTimeBpm(e.clientX, e.clientY);
    if (!hit) return;
    const prev = events[dragIdx];
    if (!prev) return;
    // First event stays locked to downbeat time; BPM still editable
    const tAbs =
      dragIdx === 0
        ? prev.tAbs
        : snapTime(Math.max(0, hit.tAbs));
    const bpm = clampBpm(hit.bpm);
    setDragBpm(bpm);
    // Rebuild map: move this index (geometry from timestamps)
    const map = events.map((ev, i) =>
      i === dragIdx ? { tAbs, bpm } : { tAbs: ev.tAbs, bpm: ev.bpm },
    );
    onChangeMap(map, map[0]!.bpm);
  };

  const onPointPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragIdx == null) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    setDragIdx(null);
    setDragBpm(null);
  };

  const toggleCurve = (idx: number) => {
    if (editsLocked) return;
    if (!allowEdit()) return;
    if (idx >= events.length - 1) return; // last event has no outgoing segment
    const kind = tempoSegmentKind(events[idx], events[idx + 1]);
    const nextCurve: TempoCurve = kind === "ramp" ? "jump" : "ramp";
    const next = setTempoEventCurve(settings, idx, nextCurve);
    onChangeMap(next.tempoMap, next.bpm);
  };

  const removeSelected = () => {
    if (editsLocked || selectedIdx == null) return;
    if (events.length <= 1) return;
    if (!allowEdit()) return;
    const next = removeTempoEventAt(settings, selectedIdx);
    onChangeMap(next.tempoMap, next.bpm);
    setSelectedIdx(null);
  };

  const onPointKeyDown = (
    e: ReactKeyboardEvent<HTMLButtonElement>,
    idx: number,
  ) => {
    if (!isDeleteKey(e.key, e.code)) return;
    if (editsLocked || events.length <= 1) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedIdx(idx);
    if (!allowEdit()) return;
    const next = removeTempoEventAt(settings, idx);
    onChangeMap(next.tempoMap, next.bpm);
    setSelectedIdx(null);
  };

  useEffect(() => {
    if (selectedIdx == null) return;
    const point = pointRefs.current[selectedIdx];
    point?.focus();
  }, [selectedIdx, events.length]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || selectedIdx == null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDeleteKey(e.key, e.code)) return;
      if (editsLocked || events.length <= 1) return;
      if (isTextEntryTarget(e.target)) return;
      const active = document.activeElement;
      if (
        active instanceof Node &&
        active !== document.body &&
        !root.contains(active)
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (!allowEdit()) return;
      const next = removeTempoEventAt(settings, selectedIdx);
      onChangeMap(next.tempoMap, next.bpm);
      setSelectedIdx(null);
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [
    allowEdit,
    editsLocked,
    events.length,
    onChangeMap,
    selectedIdx,
    settings,
  ]);

  const midBpmLabel = Math.round((lo + hi) / 2);

  return (
    <div
      ref={rootRef}
      className={`tempo-track${editsLocked ? " locked" : ""}`}
      data-testid="tempo-track"
      aria-label="Tempo track"
    >
      <div className="tempo-track-label">
        <span className="tempo-track-title">Tempo</span>
        <span className="tempo-track-scale" title="BPM range">
          {hi}
          <br />
          {midBpmLabel}
          <br />
          {lo}
        </span>
        <button
          type="button"
          className="tempo-track-add-btn"
          disabled={editsLocked}
          title={
            editsLocked
              ? showModeBanner
              : "Add a tempo change at the playhead (snapped when Magnetic snap is on)"
          }
          onClick={() => {
            if (editsLocked) return;
            if (!allowEdit()) return;
            const t = snapTime(playheadSec);
            const next = upsertTempoEvent(settings, t, settings.bpm);
            onChangeMap(next.tempoMap, next.bpm);
            onStatus?.(`Tempo change at ${formatPlayheadTime(t)}`);
          }}
        >
          + playhead
        </button>
        {selectedIdx != null && selectedIdx < events.length - 1 ? (
          <button
            type="button"
            className="tempo-track-curve-btn"
            disabled={editsLocked}
            title={
              editsLocked
                ? showModeBanner
                : tempoSegmentKind(
                      events[selectedIdx],
                      events[selectedIdx + 1],
                    ) === "ramp"
                  ? "Ramp between different times — click to make a same-time jump"
                  : "Jump at the same time — click to spread into a ramp"
            }
            onClick={() => toggleCurve(selectedIdx)}
          >
            {tempoSegmentKind(events[selectedIdx], events[selectedIdx + 1]) ===
            "ramp"
              ? "Ramp"
              : "Jump"}
          </button>
        ) : null}
        {selectedIdx != null && events.length > 1 ? (
          <button
            type="button"
            className="tempo-track-remove-btn"
            disabled={editsLocked}
            title={editsLocked ? showModeBanner : "Remove selected tempo point"}
            onClick={removeSelected}
          >
            ×
          </button>
        ) : null}
      </div>
      <div
        ref={laneRef}
        className="tempo-track-lane"
        onPointerDown={onLanePointerDown}
        title={
          editsLocked
            ? showModeBanner
            : "Click to add a point · drag · same time = jump · different times = ramp"
        }
      >
        <svg
          className="tempo-track-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          <polyline
            className="tempo-track-curve"
            fill="none"
            points={polyline}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {events.map((ev, idx) => {
          const left = timeToLanePercent(ev.tAbs, duration);
          const top = bpmToYPct(ev.bpm, lo, hi);
          const next = events[idx + 1];
          const kind = tempoSegmentKind(ev, next);
          const isLast = idx === events.length - 1;
          const coincident =
            next != null && isSameTempoTime(ev.tAbs, next.tAbs);
          const dragging = dragIdx === idx;
          const liveBpm = dragging && dragBpm != null ? dragBpm : ev.bpm;
          return (
            <button
              key={`${ev.tAbs}-${ev.bpm}-${idx}`}
              type="button"
              className={`tempo-track-point${selectedIdx === idx ? " selected" : ""}${kind === "ramp" && !isLast ? " ramp" : ""}${coincident ? " jump-pair" : ""}${dragging ? " dragging" : ""}`}
              style={{ left: `${left}%`, top: `${top}%` }}
              disabled={editsLocked}
              title={
                editsLocked
                  ? showModeBanner
                  : `${liveBpm} BPM @ ${ev.tAbs.toFixed(3)}s${isLast ? "" : ` · ${kind}`}`
              }
              aria-label={`Tempo point ${idx + 1}: ${liveBpm} BPM`}
              aria-valuenow={liveBpm}
              aria-valuetext={`${liveBpm} BPM`}
              ref={(el) => {
                pointRefs.current[idx] = el;
              }}
              onPointerDown={(e) => onPointPointerDown(e, idx)}
              onPointerMove={onPointPointerMove}
              onPointerUp={onPointPointerUp}
              onPointerCancel={onPointPointerUp}
              onFocus={() => setSelectedIdx(idx)}
              onKeyDown={(e) => onPointKeyDown(e, idx)}
              onDoubleClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleCurve(idx);
              }}
            />
          );
        })}
        {dragIdx != null && dragBpm != null && events[dragIdx] ? (
          <div
            className="tempo-track-drag-bpm"
            data-testid="tempo-drag-bpm"
            style={{
              left: `${timeToLanePercent(events[dragIdx]!.tAbs, duration)}%`,
              top: `${bpmToYPct(events[dragIdx]!.bpm, lo, hi)}%`,
            }}
            aria-live="polite"
          >
            {Math.round(dragBpm)} BPM
          </div>
        ) : null}
      </div>
    </div>
  );
}
