/**
 * Window → Raw UDP / TCP… — project targets for library raw actions (D4).
 * Web can program them; send needs the desktop app.
 */
import {
  isRawHost,
  isRawPort,
  RAW_DEFAULT_PORT,
  RAW_SEND_UNCERTIFIED,
  RAW_SEND_WEB,
  type RawTarget,
  type RawTransport,
} from "@cuedesigner/core";
import type { DeskGoStatus } from "./DeskGoPanel";
import { DraftInput } from "./DraftInput";

export interface RawIoPanelProps {
  desktop: boolean;
  targets: readonly RawTarget[];
  defaultTargetId?: string;
  editsLocked: boolean;
  status: DeskGoStatus;
  onClose: () => void;
  onTargetsChange: (targets: RawTarget[], defaultTargetId?: string) => void;
  onClearFailure: () => void;
}

function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour12: false });
}

export function RawIoPanel({
  desktop,
  targets,
  defaultTargetId,
  editsLocked,
  status,
  onClose,
  onTargetsChange,
  onClearFailure,
}: RawIoPanelProps) {
  const { last, failure } = status;

  const patchTarget = (id: string, patch: Partial<RawTarget>) =>
    onTargetsChange(
      targets.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      defaultTargetId,
    );

  const addTarget = () =>
    onTargetsChange(
      [
        ...targets,
        {
          id: crypto.randomUUID(),
          name: `Raw ${targets.length + 1}`,
          transport: "udp",
          host: "127.0.0.1",
          port: RAW_DEFAULT_PORT,
          dryRun: true,
        },
      ],
      defaultTargetId,
    );

  return (
    <div
      id="raw-io-panel"
      className="midi-io-panel"
      role="dialog"
      aria-label="Raw UDP / TCP"
      aria-modal="false"
      data-testid="raw-io-panel"
    >
      <div className="timecode-panel-header">
        <h2>Raw UDP / TCP</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close Raw UDP / TCP"
          aria-label="Close Raw UDP / TCP"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="midi-io-web-note" data-testid="raw-io-web-note">
          {RAW_SEND_WEB}. You can still program raw actions and targets here.
        </p>
      ) : null}

      <p className="midi-io-lead">
        For devices that OSC, MIDI and DMX do not cover. Create a raw action in
        OSC Wing → Library, then choose the action and one of these targets in
        the cue Inspector.
      </p>

      {failure ? (
        <div className="raw-io-failure">
          <p
            role="alert"
            className="midi-io-issue"
            data-testid="raw-io-failure"
          >
            {clock(failure.at)} {failure.text}
          </p>
          <button
            type="button"
            data-testid="raw-io-clear-failure"
            onClick={onClearFailure}
          >
            Clear
          </button>
        </div>
      ) : null}
      {last ? (
        <p
          role="status"
          className="midi-io-lead"
          data-testid="raw-io-last"
          data-outcome={last.kind}
        >
          {clock(last.at)} {last.text}
        </p>
      ) : null}

      <section className="midi-io-targets" data-testid="raw-io-targets">
        <h3>Project targets</h3>
        <p className="midi-io-lead">
          Saved in the .socd. New targets start in Dry-run, which logs the bytes
          and sends nothing. TCP opens a connection for each send, then closes
          it.
        </p>
        {targets.map((t) => (
          <div
            key={t.id}
            className="midi-io-target-row raw-io-target-row"
            data-testid="raw-io-target"
          >
            <label className="audio-io-field">
              Name
              <DraftInput
                value={t.name}
                disabled={editsLocked}
                data-testid="raw-io-name"
                onCommit={(name) => {
                  if (name.trim()) patchTarget(t.id, { name });
                }}
              />
            </label>
            <label className="audio-io-field">
              Protocol
              <select
                value={t.transport}
                disabled={editsLocked}
                data-testid="raw-io-transport"
                onChange={(e) =>
                  patchTarget(t.id, {
                    transport: e.target.value as RawTransport,
                  })
                }
              >
                <option value="udp">UDP</option>
                <option value="tcp">TCP</option>
              </select>
            </label>
            <label className="audio-io-field">
              Host
              <DraftInput
                value={t.host}
                disabled={editsLocked}
                data-testid="raw-io-host"
                onCommit={(v) => {
                  const host = v.trim();
                  if (isRawHost(host)) patchTarget(t.id, { host });
                }}
              />
            </label>
            <label className="audio-io-field raw-io-port">
              Port
              <DraftInput
                inputMode="numeric"
                value={String(t.port)}
                disabled={editsLocked}
                data-testid="raw-io-port"
                onCommit={(v) => {
                  const port = Number(v);
                  if (isRawPort(port)) patchTarget(t.id, { port });
                }}
              />
            </label>
            <label className="audio-io-field midi-io-dry">
              <input
                type="checkbox"
                checked={t.dryRun}
                disabled={editsLocked}
                data-testid="raw-io-dry-run"
                onChange={(e) =>
                  patchTarget(t.id, { dryRun: e.target.checked })
                }
              />
              Dry-run
            </label>
            <label className="audio-io-field midi-io-dry">
              <input
                type="radio"
                name="raw-default-target"
                checked={defaultTargetId === t.id}
                disabled={editsLocked}
                onChange={() => onTargetsChange([...targets], t.id)}
              />
              Default
            </label>
            <button
              type="button"
              disabled={editsLocked}
              title={`Remove ${t.name}`}
              aria-label={`Remove ${t.name}`}
              data-testid="raw-io-remove"
              onClick={() =>
                onTargetsChange(
                  targets.filter((x) => x.id !== t.id),
                  defaultTargetId,
                )
              }
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="console-add"
          disabled={editsLocked}
          data-testid="raw-io-add-target"
          onClick={addTarget}
        >
          Add raw target
        </button>
      </section>

      <p className="midi-io-lead">
        Disarmed cues and departments with OSC off are skipped. Show Mode still
        sends for armed cues.
      </p>
      <p className="midi-io-lead" data-testid="raw-io-uncertified">
        {RAW_SEND_UNCERTIFIED}
      </p>
    </div>
  );
}
