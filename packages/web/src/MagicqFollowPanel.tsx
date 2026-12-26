/**
 * Window → MagicQ Follow… — shows what the desk reports, display only (C6).
 * Cue times stay on File → Export MagicQ and timecode.
 */
import { useEffect, useState } from "react";
import type {
  Department,
  MagicqBinding,
  MagicqCueMatch,
  MagicqCueRow,
  MagicqFollowState,
  MagicqSendOutcome,
} from "@cuedesigner/core";
import {
  MAGICQ_FEEDBACK_PLAYBACKS,
  MAGICQ_FOLLOW_UNCERTIFIED,
  MAGICQ_FOLLOW_WEB,
  MAGICQ_MAX_PLAYBACK,
} from "@cuedesigner/core";

export interface MagicqFollowPanelProps {
  open: boolean;
  desktop: boolean;
  binding: MagicqBinding;
  departments: readonly Department[];
  /** Department in use, or null when the operator must choose one. */
  department: Department | null;
  rows: readonly MagicqCueRow[];
  follow: MagicqFollowState;
  match: MagicqCueMatch;
  editsLocked: boolean;
  listening: boolean;
  listenPort: number;
  listenError: string | null;
  lastRequest: {
    kind: MagicqSendOutcome["kind"];
    text: string;
    at: number;
  } | null;
  onClose: () => void;
  onBindingChange: (patch: Partial<MagicqBinding>) => void;
  onRequestFeedback: () => void;
  onEnableListen: () => void;
}

/** Text input that commits on blur or Enter, so half-typed values never save. */
function DraftInput({
  value,
  onCommit,
  ...rest
}: {
  value: string;
  onCommit: (value: string) => void;
  disabled?: boolean;
  inputMode?: "numeric";
  "data-testid"?: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    if (draft !== value) onCommit(draft);
    setDraft(value);
  };
  return (
    <input
      type="text"
      {...rest}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}

function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour12: false });
}

export function MagicqFollowPanel({
  open,
  desktop,
  binding,
  departments,
  department,
  rows,
  follow,
  match,
  editsLocked,
  listening,
  listenPort,
  listenError,
  lastRequest,
  onClose,
  onBindingChange,
  onRequestFeedback,
  onEnableListen,
}: MagicqFollowPanelProps) {
  if (!open) return null;

  const reports = Object.values(follow).sort((a, b) => a.playback - b.playback);
  const current = follow[binding.playback];
  const matchText = !current?.cueNo
    ? null
    : !department
      ? "Choose a department to match this cue."
      : match.kind === "matched"
        ? match.row.label
        : match.kind === "ambiguous"
          ? `${match.count} ${department.name} cues use this number, so none is highlighted.`
          : `No ${department.name} cue ${current.cueNo} in the active song.`;

  return (
    <div
      id="magicq-follow-panel"
      className="magicq-follow-panel"
      role="dialog"
      aria-label="MagicQ Follow"
      aria-modal="false"
      data-testid="magicq-follow-panel"
    >
      <div className="timecode-panel-header">
        <h2>MagicQ Follow</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close MagicQ Follow"
          aria-label="Close MagicQ Follow"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="magicq-follow-note" data-testid="magicq-follow-web-note">
          {MAGICQ_FOLLOW_WEB}. You can still set up the binding and cue macros
          here.
        </p>
      ) : null}

      <section data-testid="magicq-follow-status">
        <h3>Desk reports</h3>
        <div className="magicq-follow-now" aria-live="polite">
          <span className="magicq-follow-pb">Playback {binding.playback}</span>
          <strong data-testid="magicq-follow-cue">
            {current?.cueNo ? `Cue ${current.cueNo}` : "No cue reported"}
          </strong>
          <span data-testid="magicq-follow-level">
            {current?.percent != null ? `Fader ${current.percent}%` : "Fader —"}
          </span>
        </div>
        {matchText ? (
          <p
            className={
              match.kind === "matched"
                ? "magicq-follow-match"
                : "magicq-follow-warn"
            }
            data-testid="magicq-follow-match"
          >
            {matchText}
          </p>
        ) : null}
        {current ? (
          <p>
            {current.cueAt != null
              ? `Cue reported at ${clock(current.cueAt)}. `
              : ""}
            Last report {clock(current.lastAt)}.
          </p>
        ) : null}
        {reports.length > 0 ? (
          <table data-testid="magicq-follow-playbacks">
            <thead>
              <tr>
                <th>Playback</th>
                <th>Last cue</th>
                <th>Fader</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr
                  key={r.playback}
                  className={
                    r.playback === binding.playback
                      ? "magicq-follow-hit"
                      : undefined
                  }
                >
                  <td>{r.playback}</td>
                  <td>{r.cueNo ?? "—"}</td>
                  <td>{r.percent != null ? `${r.percent}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <p>
          Display only. Desk reports never move the playhead or change cue
          times.
        </p>
      </section>

      <section data-testid="magicq-follow-bind">
        <h3>Setup</h3>
        <div className="magicq-follow-fields">
          <label>
            Department
            <select
              value={department?.id ?? ""}
              disabled={editsLocked}
              data-testid="magicq-follow-department"
              onChange={(e) =>
                onBindingChange({ departmentId: e.target.value })
              }
            >
              {department ? null : (
                <option value="" disabled>
                  Choose a department…
                </option>
              )}
              {departments
                .filter((d) => !d.archived || d.id === department?.id)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Playback (1–{MAGICQ_MAX_PLAYBACK})
            <DraftInput
              inputMode="numeric"
              value={String(binding.playback)}
              disabled={editsLocked}
              data-testid="magicq-follow-playback"
              onCommit={(v) => onBindingChange({ playback: Number(v) })}
            />
          </label>
          <label>
            Desk host
            <DraftInput
              value={binding.host}
              disabled={editsLocked}
              data-testid="magicq-follow-host"
              onCommit={(host) => onBindingChange({ host })}
            />
          </label>
          <label>
            Desk OSC receive port
            <DraftInput
              inputMode="numeric"
              value={String(binding.port)}
              disabled={editsLocked}
              data-testid="magicq-follow-port"
              onCommit={(v) => onBindingChange({ port: Number(v) })}
            />
          </label>
        </div>
        <div className="magicq-follow-row">
          <span
            className={listenError ? "magicq-follow-warn" : undefined}
            data-testid="magicq-follow-listen"
          >
            {!desktop
              ? "OSC listen: desktop only"
              : listenError
                ? `OSC listen failed: ${listenError}`
                : listening
                  ? `OSC listen: on, UDP ${listenPort}`
                  : "OSC listen: off"}
          </span>
          {desktop && !listening ? (
            <button
              type="button"
              data-testid="magicq-follow-listen-on"
              title="Same OSC listen setting as the Companion chip"
              onClick={onEnableListen}
            >
              Turn On Listen
            </button>
          ) : null}
        </div>
        <p>
          On MagicQ, open Setup → View Settings → Network. Set the OSC transmit
          IP to this computer and the transmit port to {listenPort}.
        </p>
      </section>

      <section data-testid="magicq-follow-feedback">
        <h3>Fader feedback</h3>
        <p>
          Asks the desk to report fader levels for playbacks 1–
          {MAGICQ_FEEDBACK_PLAYBACKS}. It does not run cues or change levels,
          but it can replace feedback that another controller asked for.
        </p>
        <div className="magicq-follow-row">
          <button
            type="button"
            data-testid="magicq-follow-request"
            title={desktop ? "Send /feedback/pb to MagicQ" : MAGICQ_FOLLOW_WEB}
            onClick={onRequestFeedback}
          >
            Request Fader Feedback
          </button>
          <label className="magicq-follow-dry">
            <input
              type="checkbox"
              checked={binding.dryRun}
              disabled={editsLocked}
              data-testid="magicq-follow-dry-run"
              onChange={(e) => onBindingChange({ dryRun: e.target.checked })}
            />
            Dry-run
          </label>
        </div>
        {lastRequest ? (
          <p
            role="status"
            className={
              lastRequest.kind === "failed" || lastRequest.kind === "blocked"
                ? "magicq-follow-warn"
                : undefined
            }
            data-testid="magicq-follow-last-request"
            data-outcome={lastRequest.kind}
          >
            {clock(lastRequest.at)} {lastRequest.text}
          </p>
        ) : null}
      </section>

      <section data-testid="magicq-follow-cues">
        <h3>Cue macros</h3>
        <p>
          MagicQ feedback has no cue numbers. To report a cue, type its macro
          into the Macro field of that cue in the MagicQ Cue Stack window. It
          must be the last command in the field.
        </p>
        {!department ? (
          <p className="magicq-follow-warn">
            Choose a department to list its cues.
          </p>
        ) : rows.length === 0 ? (
          <p>No {department.name} cues in the active song.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{department.name} cue</th>
                <th>MagicQ macro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.cueId}
                  data-testid={`magicq-follow-row-${r.cueId}`}
                  className={
                    match.kind === "matched" && match.row.cueId === r.cueId
                      ? "magicq-follow-hit"
                      : undefined
                  }
                >
                  <td>{r.label}</td>
                  <td>
                    {r.macro ? (
                      <code>{r.macro}</code>
                    ) : (
                      "Not a MagicQ cue ID"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p data-testid="magicq-follow-uncertified">
        {MAGICQ_FOLLOW_UNCERTIFIED} Cue times still go to MagicQ through File →
        Export and timecode.
      </p>
    </div>
  );
}
