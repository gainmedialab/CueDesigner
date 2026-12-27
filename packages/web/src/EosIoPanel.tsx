/**
 * Window → Eos I/O… — OSC fire / follow + limited cue push (C5).
 * Export remains File → Export. Web states that live Eos send needs the desktop app.
 */
import type {
  Department,
  EosBinding,
  EosCueBinding,
  OscSendStatus,
} from "@cuedesigner/core";
import {
  EOS_DEPARTMENT_MISSING,
  EOS_PUSH_SCOPE,
  EOS_SHOW_LOCK_BLOCKED,
  EOS_SYNC_UNCERTIFIED,
  EOS_SYNC_WEB,
  eosSharedCueNumbers,
} from "@cuedesigner/core";

export interface EosIoPanelProps {
  open: boolean;
  desktop: boolean;
  focused: boolean;
  binding: EosBinding;
  departments: readonly Department[];
  /** Department in use, or null when the operator must choose one. */
  department: Department | null;
  rows: readonly EosCueBinding[];
  showLocked: boolean;
  editsLocked: boolean;
  lastPush: OscSendStatus | null;
  lastFire: OscSendStatus | null;
  followStatus: string | null;
  followCueId: string | null;
  pushCount: number;
  onClose: () => void;
  onBindingChange: (patch: Partial<EosBinding>) => void;
  onPush: () => void;
  onFireNext: () => void;
  onLock: () => void;
  onUnlock: () => void;
}

function SendStatusLine({
  status,
  testId,
}: {
  status: OscSendStatus | null;
  testId: string;
}) {
  if (!status) return null;
  const warn = status.kind === "failed" || status.kind === "blocked";
  return (
    <p
      role="status"
      className={`eos-io-status${warn ? " io-status-warn" : ""}`}
      data-testid={testId}
      data-outcome={status.kind}
    >
      {status.text}
    </p>
  );
}

export function EosIoPanel({
  open,
  desktop,
  focused,
  binding,
  departments,
  department,
  rows,
  showLocked,
  editsLocked,
  lastPush,
  lastFire,
  followStatus,
  followCueId,
  pushCount,
  onClose,
  onBindingChange,
  onPush,
  onFireNext,
  onLock,
  onUnlock,
}: EosIoPanelProps) {
  if (!open) return null;

  const bindDisabled = editsLocked;
  const shared = eosSharedCueNumbers(rows);
  const sharedNumbers = new Set(shared.map((s) => s.cueNo));

  return (
    <div
      id="eos-io-panel"
      className={`eos-io-panel${focused ? " focused" : ""}`}
      role="dialog"
      aria-label="Eos I/O"
      aria-modal="false"
      data-testid="eos-io-panel"
    >
      <div className="timecode-panel-header">
        <h2>Eos I/O</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close Eos I/O"
          aria-label="Close Eos I/O"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <p className="eos-io-lead" data-testid="eos-io-uncertified">
        {EOS_SYNC_UNCERTIFIED} File → Export still writes the Eos USITT ASCII
        cue list. Live fire uses <code>/eos/cue/list/cue/fire</code>. Follow
        reads desk <code>/eos/out/active/cue</code> as display only.
      </p>

      {!desktop ? (
        <p className="eos-io-web-note" data-testid="eos-io-web-note">
          {EOS_SYNC_WEB}. This browser can still edit the cue-list binding; it
          does not send OSC to the desk.
        </p>
      ) : null}

      <section className="eos-io-bind" data-testid="eos-io-bind">
        <h3>Binding</h3>
        <div className="eos-io-fields">
          <label>
            Department
            <select
              value={department?.id ?? ""}
              disabled={bindDisabled}
              data-testid="eos-io-department"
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
            Cue list
            <input
              type="number"
              min={1}
              step={1}
              value={binding.cueList}
              disabled={bindDisabled}
              data-testid="eos-io-cue-list"
              onChange={(e) =>
                onBindingChange({
                  cueList: Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                })
              }
            />
          </label>
          <label>
            Desk host
            <input
              type="text"
              value={binding.host}
              disabled={bindDisabled}
              data-testid="eos-io-host"
              onChange={(e) => onBindingChange({ host: e.target.value })}
            />
          </label>
          <label>
            OSC RX port
            <input
              type="number"
              min={1}
              max={65535}
              step={1}
              value={binding.port}
              disabled={bindDisabled}
              data-testid="eos-io-port"
              onChange={(e) =>
                onBindingChange({
                  port: Number.parseInt(e.target.value, 10) || binding.port,
                })
              }
            />
          </label>
          <label className="eos-io-dry">
            <input
              type="checkbox"
              checked={binding.dryRun}
              disabled={bindDisabled}
              data-testid="eos-io-dry-run"
              onChange={(e) => onBindingChange({ dryRun: e.target.checked })}
            />
            Dry-run
          </label>
          <label className="eos-io-dry">
            <input
              type="checkbox"
              checked={binding.fireEnabled}
              disabled={bindDisabled}
              data-testid="eos-io-fire-enabled"
              onChange={(e) =>
                onBindingChange({ fireEnabled: e.target.checked })
              }
            />
            Fire on playhead
          </label>
        </div>
        {department ? null : (
          <p
            role="alert"
            className="eos-io-status io-status-warn"
            data-testid="eos-io-department-missing"
          >
            {EOS_DEPARTMENT_MISSING}
          </p>
        )}
        <p className="eos-io-lead">
          Point Eos OSC RX at this host and port (desk default 8000). For
          follow, enable OSC TX on Eos and set TX IP / port to ShowCueDesigner
          OSC listen (Companion chip, default UDP 9000). Fire, follow and push
          use only this department, because cue numbers repeat across
          departments.
        </p>
      </section>

      <section className="eos-io-map" data-testid="eos-io-map">
        <h3>Cue map</h3>
        {shared.length > 0 ? (
          <div
            role="alert"
            className="eos-io-status io-status-warn"
            data-testid="eos-io-shared-numbers"
          >
            {shared.map((s) => (
              <p key={s.cueNo}>
                Eos cue {s.cueNo} is used by {s.rows.length} cues:{" "}
                {s.rows.map((r) => r.label).join(", ")}.
              </p>
            ))}
            <p>
              Each of them fires the same Eos cue, and label push keeps only the
              last label. Renumber them if they should be different Eos cues.
            </p>
          </div>
        ) : null}
        {!department ? (
          <p className="eos-io-empty">Choose a department to list its cues.</p>
        ) : rows.length === 0 ? (
          <p className="eos-io-empty">
            No {department.name} cues on the active song.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Cue</th>
                <th>Eos</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.cueId}
                  data-testid={`eos-io-row-${r.cueId}`}
                  className={followCueId === r.cueId ? "eos-io-follow" : undefined}
                >
                  <td>{r.label}</td>
                  <td
                    className={
                      !r.cueNo || sharedNumbers.has(r.cueNo)
                        ? "io-status-warn"
                        : undefined
                    }
                  >
                    {r.cueNo
                      ? `List ${r.cueList} Cue ${r.cueNo}${sharedNumbers.has(r.cueNo) ? " (shared)" : ""}`
                      : "Not an Eos cue number"}
                  </td>
                  <td>{r.eventTimeSec.toFixed(3)}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="eos-io-fire" data-testid="eos-io-fire">
        <h3>Fire</h3>
        <p className="eos-io-lead">
          When Fire on playhead is on, crossing a bound cue sends{" "}
          <code>/eos/cue/{binding.cueList}/…/fire</code>. Cue Armed and
          department OSC on / off use the same library gates. Show Mode still
          fires armed cues. Dry-run logs without UDP.
        </p>
        <button
          type="button"
          data-testid="eos-io-fire-next"
          title={
            desktop ? "Fire the next bound Eos cue" : EOS_SYNC_WEB
          }
          onClick={onFireNext}
        >
          Fire next cue
        </button>
        <SendStatusLine status={lastFire} testId="eos-io-last-fire" />
      </section>

      <section className="eos-io-follow" data-testid="eos-io-follow">
        <h3>Follow</h3>
        <p className="eos-io-lead">
          Display only. Desk current cue does not move the SCD playhead or
          rewrite cue times. Enable OSC listen so inbound{" "}
          <code>/eos/out/…</code> can arrive.
        </p>
        {followStatus ? (
          <p className="eos-io-status" data-testid="eos-io-follow-status">
            {followStatus}
          </p>
        ) : (
          <p className="eos-io-empty">No desk cue yet.</p>
        )}
      </section>

      <section className="eos-io-lock" data-testid="eos-io-lock">
        <h3>Show-lock</h3>
        <p className="eos-io-lead">
          While locked, ShowCueDesigner will not push cue labels or notes to
          Eos. Fire and follow stay available. Unlock only when you intend to
          push.
        </p>
        <div className="eos-io-lock-row">
          <span
            className={`eos-io-lock-chip${showLocked ? " locked" : " open"}`}
            data-testid="eos-io-lock-state"
          >
            {showLocked ? "Locked" : "Unlocked"}
          </span>
          {showLocked ? (
            <button
              type="button"
              data-testid="eos-io-unlock"
              onClick={onUnlock}
            >
              Unlock…
            </button>
          ) : (
            <button type="button" data-testid="eos-io-lock-btn" onClick={onLock}>
              Lock
            </button>
          )}
        </div>
        {showLocked ? (
          <p className="eos-io-lock-note" data-testid="eos-io-lock-note">
            {EOS_SHOW_LOCK_BLOCKED}
          </p>
        ) : null}
      </section>

      <section className="eos-io-push" data-testid="eos-io-push">
        <h3>Limited cue push</h3>
        <p className="eos-io-lead" data-testid="eos-io-push-scope">
          {EOS_PUSH_SCOPE} {pushCount} message{pushCount === 1 ? "" : "s"}{" "}
          planned.
        </p>
        <button
          type="button"
          className="eos-io-push-btn"
          data-testid="eos-io-push"
          disabled={showLocked}
          title={
            showLocked
              ? EOS_SHOW_LOCK_BLOCKED
              : desktop
                ? "Push cue labels and notes to Eos"
                : EOS_SYNC_WEB
          }
          onClick={onPush}
        >
          Push labels and notes
        </button>
        <SendStatusLine status={lastPush} testId="eos-io-last-push" />
      </section>
    </div>
  );
}
