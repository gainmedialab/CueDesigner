/**
 * Window → grandMA3 Sync… — Timecode-event bind / push / show-lock (C1–C4).
 * Export remains File → Export. Web states that live MA3 sync needs the desktop app.
 */
import type {
  Ma3Binding,
  Ma3CueBinding,
  OscSendStatus,
} from "@cuedesigner/core";
import {
  MA3_SHOW_LOCK_BLOCKED,
  MA3_SYNC_UNCERTIFIED,
  MA3_SYNC_WEB,
} from "@cuedesigner/core";

export interface Ma3SyncPanelProps {
  open: boolean;
  desktop: boolean;
  focused: boolean;
  binding: Ma3Binding;
  rows: readonly Ma3CueBinding[];
  showLocked: boolean;
  editsLocked: boolean;
  lastPush: OscSendStatus | null;
  watcherStatus: string | null;
  commandCount: number;
  onClose: () => void;
  onBindingChange: (patch: Partial<Ma3Binding>) => void;
  onPush: () => void;
  onLock: () => void;
  onUnlock: () => void;
  onDownloadWatcher: () => void;
}

export function Ma3SyncPanel({
  open,
  desktop,
  focused,
  binding,
  rows,
  showLocked,
  editsLocked,
  lastPush,
  watcherStatus,
  commandCount,
  onClose,
  onBindingChange,
  onPush,
  onLock,
  onUnlock,
  onDownloadWatcher,
}: Ma3SyncPanelProps) {
  if (!open) return null;

  const bindDisabled = editsLocked;
  const skipped = rows.filter((r) => !r.cueNo).length;

  return (
    <div
      id="ma3-sync-panel"
      className={`ma3-sync-panel${focused ? " focused" : ""}`}
      role="dialog"
      aria-label="grandMA3 Sync"
      aria-modal="false"
      data-testid="ma3-sync-panel"
    >
      <div className="timecode-panel-header">
        <h2>grandMA3 Sync</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close grandMA3 Sync"
          aria-label="Close grandMA3 Sync"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <p className="ma3-sync-lead" data-testid="ma3-sync-uncertified">
        {MA3_SYNC_UNCERTIFIED} File → Export still writes the grandMA3 macro.
        Live sync only creates, moves, and labels Timecode events — it does not
        reorder Sequence cues.
      </p>

      {!desktop ? (
        <p className="ma3-sync-web-note" data-testid="ma3-sync-web-note">
          {MA3_SYNC_WEB}. This browser can still edit the sequence and Timecode
          pool binding; it does not send OSC to the desk.
        </p>
      ) : null}

      <section className="ma3-sync-bind" data-testid="ma3-sync-bind">
        <h3>Binding</h3>
        <div className="ma3-sync-fields">
          <label>
            DataPool
            <input
              type="text"
              value={binding.dataPoolName}
              disabled={bindDisabled}
              data-testid="ma3-sync-pool"
              onChange={(e) => onBindingChange({ dataPoolName: e.target.value })}
            />
          </label>
          <label>
            Sequence start
            <input
              type="number"
              min={1}
              step={1}
              value={binding.sequencePoolStart}
              disabled={bindDisabled}
              data-testid="ma3-sync-seq-start"
              onChange={(e) =>
                onBindingChange({
                  sequencePoolStart: Math.max(
                    1,
                    Number.parseInt(e.target.value, 10) || 1,
                  ),
                })
              }
            />
          </label>
          <label>
            Timecode slot
            <input
              type="number"
              min={1}
              step={1}
              value={binding.timecodePoolSlot}
              disabled={bindDisabled}
              data-testid="ma3-sync-tc-slot"
              onChange={(e) =>
                onBindingChange({
                  timecodePoolSlot: Math.max(
                    1,
                    Number.parseInt(e.target.value, 10) || 1,
                  ),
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
              data-testid="ma3-sync-host"
              onChange={(e) => onBindingChange({ host: e.target.value })}
            />
          </label>
          <label>
            OSC port
            <input
              type="number"
              min={1}
              max={65535}
              step={1}
              value={binding.port}
              disabled={bindDisabled}
              data-testid="ma3-sync-port"
              onChange={(e) =>
                onBindingChange({
                  port: Number.parseInt(e.target.value, 10) || binding.port,
                })
              }
            />
          </label>
          <label className="ma3-sync-dry">
            <input
              type="checkbox"
              checked={binding.dryRun}
              disabled={bindDisabled}
              data-testid="ma3-sync-dry-run"
              onChange={(e) => onBindingChange({ dryRun: e.target.checked })}
            />
            Dry-run
          </label>
        </div>
      </section>

      <section className="ma3-sync-map" data-testid="ma3-sync-map">
        <h3>Cue map</h3>
        {rows.length === 0 ? (
          <p className="ma3-sync-empty">No cues to bind on the active song.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Cue</th>
                <th>Seq</th>
                <th>TC event</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.cueId} data-testid={`ma3-sync-row-${r.cueId}`}>
                  <td>{r.label}</td>
                  <td className={r.cueNo ? undefined : "io-status-warn"}>
                    {r.cueNo
                      ? `Seq ${r.sequenceIndex} Cue ${r.cueNo}`
                      : "Not a grandMA3 cue number"}
                  </td>
                  <td>
                    {r.cueNo
                      ? `TC ${r.timecodeSlot}.${r.track}.${r.eventIndex}`
                      : "Skipped"}
                  </td>
                  <td>{r.eventTimeSec.toFixed(3)}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="ma3-sync-lock" data-testid="ma3-sync-lock">
        <h3>Show-lock</h3>
        <p className="ma3-sync-lead">
          While locked, ShowCueDesigner will not rewrite the cue directory on
          the desk or accept watcher event edits. Unlock only when you intend
          to push timing.
        </p>
        <div className="ma3-sync-lock-row">
          <span
            className={`ma3-sync-lock-chip${showLocked ? " locked" : " open"}`}
            data-testid="ma3-sync-lock-state"
          >
            {showLocked ? "Locked" : "Unlocked"}
          </span>
          {showLocked ? (
            <button
              type="button"
              data-testid="ma3-sync-unlock"
              onClick={onUnlock}
            >
              Unlock…
            </button>
          ) : (
            <button type="button" data-testid="ma3-sync-lock-btn" onClick={onLock}>
              Lock
            </button>
          )}
        </div>
        {showLocked ? (
          <p className="ma3-sync-lock-note" data-testid="ma3-sync-lock-note">
            {MA3_SHOW_LOCK_BLOCKED}
          </p>
        ) : null}
      </section>

      <section className="ma3-sync-push">
        <h3>Timecode events</h3>
        <p className="ma3-sync-lead">
          Sends MA3 command-line strings on{" "}
          <code>{binding.oscCommandAddress}</code> via the existing OSC UDP
          path. {commandCount} command{commandCount === 1 ? "" : "s"} planned.
        </p>
        {skipped > 0 ? (
          <p
            className="ma3-sync-status io-status-warn"
            data-testid="ma3-sync-skipped"
          >
            {skipped === 1 ? "1 cue is" : `${skipped} cues are`} skipped: push
            needs a cue number from 0.001 to 9999.999.
          </p>
        ) : null}
        <button
          type="button"
          className="ma3-sync-push-btn"
          data-testid="ma3-sync-push"
          disabled={showLocked}
          title={
            showLocked
              ? MA3_SHOW_LOCK_BLOCKED
              : desktop
                ? "Push Timecode events to the desk"
                : MA3_SYNC_WEB
          }
          onClick={onPush}
        >
          Push Timecode events
        </button>
        {lastPush ? (
          <p
            role="status"
            className={`ma3-sync-status${lastPush.kind === "failed" || lastPush.kind === "blocked" ? " io-status-warn" : ""}`}
            data-testid="ma3-sync-last-push"
            data-outcome={lastPush.kind}
          >
            {lastPush.text}
          </p>
        ) : null}
      </section>

      <section className="ma3-sync-watch" data-testid="ma3-sync-watch">
        <h3>Optional watcher</h3>
        <p className="ma3-sync-lead">
          Optional Lua plugin reports current cue and event edits over OSC.
          Uncertified without a desk. Enable OSC listen, then run the plugin
          on grandMA3. Show-lock ignores directory rewrites from the desk.
        </p>
        <button
          type="button"
          data-testid="ma3-sync-download-watcher"
          onClick={onDownloadWatcher}
        >
          Download watcher plugin
        </button>
        {watcherStatus ? (
          <p className="ma3-sync-status" data-testid="ma3-sync-watcher-status">
            {watcherStatus}
          </p>
        ) : (
          <p className="ma3-sync-empty">No watcher messages yet.</p>
        )}
      </section>
    </div>
  );
}
