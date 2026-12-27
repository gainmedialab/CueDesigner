/**
 * Window → Hog Go… / Avolites Go… — run desk cues from the timeline (C7).
 * Cue lists still reach the desk through File → Export.
 */
import type { ReactNode } from "react";
import type {
  Department,
  DeskGoBinding,
  DeskGoKind,
  DeskGoRow,
  OscSendStatus,
} from "@cuedesigner/core";
import { DESK_GO_PROFILES, DESK_GO_UNCERTIFIED } from "@cuedesigner/core";
import { DraftInput } from "./DraftInput";

type TimedStatus = OscSendStatus & { at: number };

export interface DeskGoStatus {
  /** Last result that was not a failure. */
  last: TimedStatus | null;
  /** Last failure. Later results do not replace it; the operator clears it. */
  failure: TimedStatus | null;
}

export interface DeskGoPanelProps {
  kind: DeskGoKind;
  desktop: boolean;
  binding: DeskGoBinding;
  departments: readonly Department[];
  /** Department in use, or null when the operator must choose one. */
  department: Department | null;
  rows: readonly DeskGoRow[];
  editsLocked: boolean;
  status: DeskGoStatus;
  onClose: () => void;
  onBindingChange: (patch: Partial<DeskGoBinding>) => void;
  onGo: () => void;
  onClearFailure: () => void;
}

const DESK_NOTES: Record<DeskGoKind, { setup: ReactNode; cues: ReactNode }> = {
  hog: {
    setup: (
      <>
        On Hog, open Setup → Network, right-click the console, choose Settings →
        Open Sound Control, then turn on OSC In with this port. ShowCueDesigner
        sends <code>/hog/playback/go/0/list.cue</code>.
      </>
    ),
    cues: (
      <>
        Go uses the cue numbers below. Hog’s CSV import numbers cues 1, 2, 3… in
        time order, so check that the numbers on the desk match before you turn
        off Dry-run.
      </>
    ),
  },
  avolites: {
    setup: (
      <>
        Go uses the Titan WebAPI, which T1 does not have. It needs Titan 12 or
        later. Set the User Number on the cue list playback with Set Legend.
      </>
    ),
    cues: (
      <>
        Titan is asked whether each cue exists before Go. If it does not, nothing
        runs. If the cue list is paused, Go can resume it instead of running the
        cue.
      </>
    ),
  },
};

function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour12: false });
}

export function DeskGoPanel({
  kind,
  desktop,
  binding,
  departments,
  department,
  rows,
  editsLocked,
  status,
  onClose,
  onBindingChange,
  onGo,
  onClearFailure,
}: DeskGoPanelProps) {
  const { name, web, listLabel, portLabel, cueNumberName } =
    DESK_GO_PROFILES[kind];
  const title = `${name} Go`;
  const { last, failure } = status;

  return (
    <div
      id="desk-go-panel"
      className="magicq-follow-panel"
      role="dialog"
      aria-label={title}
      aria-modal="false"
      data-testid={`${kind}-go-panel`}
    >
      <div className="timecode-panel-header">
        <h2>{title}</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title={`Close ${title}`}
          aria-label={`Close ${title}`}
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="magicq-follow-note" data-testid="desk-go-web-note">
          {web}. You can still set up the desk here.
        </p>
      ) : null}

      <section>
        <h3>Go</h3>
        <div className="magicq-follow-row">
          <button
            type="button"
            data-testid="desk-go-next"
            title={desktop ? "Send Go for the next cue at the playhead" : web}
            onClick={onGo}
          >
            Go Next Cue
          </button>
          <label className="magicq-follow-dry">
            <input
              type="checkbox"
              checked={binding.fireEnabled}
              disabled={editsLocked}
              data-testid="desk-go-on-playhead"
              onChange={(e) =>
                onBindingChange({ fireEnabled: e.target.checked })
              }
            />
            Go on playhead
          </label>
          <label className="magicq-follow-dry">
            <input
              type="checkbox"
              checked={binding.dryRun}
              disabled={editsLocked}
              data-testid="desk-go-dry-run"
              onChange={(e) => onBindingChange({ dryRun: e.target.checked })}
            />
            Dry-run
          </label>
        </div>
        {failure ? (
          <div className="magicq-follow-row desk-go-failure">
            <p
              role="alert"
              className="magicq-follow-warn"
              data-testid="desk-go-failure"
              data-outcome={failure.kind}
            >
              {clock(failure.at)} {failure.text}
            </p>
            <button
              type="button"
              data-testid="desk-go-clear-failure"
              onClick={onClearFailure}
            >
              Clear
            </button>
          </div>
        ) : null}
        {last ? (
          <p
            role="status"
            className={
              last.kind === "blocked" ? "magicq-follow-warn" : undefined
            }
            data-testid="desk-go-last"
            data-outcome={last.kind}
          >
            {clock(last.at)} {last.text}
          </p>
        ) : null}
        <p>
          Disarmed cues and departments with OSC off are skipped. Show Mode still
          sends Go for armed cues.
        </p>
      </section>

      <section>
        <h3>Setup</h3>
        <div className="magicq-follow-fields">
          <label>
            Department
            <select
              value={department?.id ?? ""}
              disabled={editsLocked}
              data-testid="desk-go-department"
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
            {listLabel}
            <DraftInput
              inputMode="numeric"
              value={String(binding.cueList)}
              disabled={editsLocked}
              data-testid="desk-go-cue-list"
              onCommit={(v) => onBindingChange({ cueList: Number(v) })}
            />
          </label>
          <label>
            Desk host
            <DraftInput
              value={binding.host}
              disabled={editsLocked}
              data-testid="desk-go-host"
              onCommit={(host) => onBindingChange({ host })}
            />
          </label>
          <label>
            {portLabel}
            <DraftInput
              inputMode="numeric"
              value={String(binding.port)}
              disabled={editsLocked}
              data-testid="desk-go-port"
              onCommit={(v) => onBindingChange({ port: Number(v) })}
            />
          </label>
        </div>
        <p>{DESK_NOTES[kind].setup}</p>
      </section>

      <section>
        <h3>Cues</h3>
        {!department ? (
          <p
            role="alert"
            className="magicq-follow-warn"
            data-testid="desk-go-department-missing"
          >
            Choose a department. No Go is sent until you do.
          </p>
        ) : rows.length === 0 ? (
          <p>No {department.name} cues in the active song.</p>
        ) : (
          <>
            <p>{DESK_NOTES[kind].cues}</p>
            <table>
              <thead>
                <tr>
                  <th>{department.name} cue</th>
                  <th>{cueNumberName}</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.cueId} data-testid={`desk-go-row-${r.cueId}`}>
                    <td>{r.label}</td>
                    <td>{r.cueNo ?? `Not a ${cueNumberName}`}</td>
                    <td>{r.tAbs.toFixed(3)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <p data-testid="desk-go-uncertified">
        {DESK_GO_UNCERTIFIED} File → Export still writes the {name} cue list.
      </p>
    </div>
  );
}
