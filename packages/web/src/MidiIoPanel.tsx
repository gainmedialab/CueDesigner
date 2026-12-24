/**
 * Window → MIDI I/O… — enumerate ports and project MIDI targets (D1).
 * Web states that library MIDI send needs the desktop app.
 * MTC chase / generate stay in Window → Timecode…
 */
import type { MidiPortInfo, MidiTarget } from "@cuedesigner/core";

export interface MidiIoPanelProps {
  open: boolean;
  desktop: boolean;
  focused: boolean;
  inputs: MidiPortInfo[];
  outputs: MidiPortInfo[];
  loading: boolean;
  issue: string | null;
  targets: readonly MidiTarget[];
  defaultTargetId?: string;
  disabled?: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onTargetsChange: (
    targets: MidiTarget[],
    defaultTargetId?: string | null,
  ) => void;
  onAddTarget: () => void;
}

export function MidiIoPanel({
  open,
  desktop,
  focused,
  inputs,
  outputs,
  loading,
  issue,
  targets,
  defaultTargetId,
  disabled,
  onClose,
  onRefresh,
  onTargetsChange,
  onAddTarget,
}: MidiIoPanelProps) {
  if (!open) return null;

  const patchTarget = (id: string, patch: Partial<MidiTarget>) => {
    if (disabled) return;
    const next = targets.map((t) => (t.id === id ? { ...t, ...patch } : t));
    onTargetsChange(next, defaultTargetId);
  };

  const removeTarget = (id: string) => {
    if (disabled) return;
    const next = targets.filter((t) => t.id !== id);
    const nextDefault =
      defaultTargetId === id ? (next[0]?.id ?? null) : (defaultTargetId ?? null);
    onTargetsChange(next, nextDefault);
  };

  return (
    <div
      id="midi-io-panel"
      className={`midi-io-panel${focused ? " focused" : ""}`}
      role="dialog"
      aria-label="MIDI I/O"
      aria-modal="false"
      data-testid="midi-io-panel"
    >
      <div className="timecode-panel-header">
        <h2>MIDI I/O</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close MIDI I/O"
          aria-label="Close MIDI I/O"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="midi-io-web-note" data-testid="midi-io-web-note">
          Library MIDI and MSC send needs the desktop app. This browser can
          still program MIDI actions and project targets; it does not fire
          them. MTC chase and generate stay in Window → Timecode…
        </p>
      ) : (
        <>
          <p className="midi-io-lead">
            Ports on this machine for library MIDI / MSC. MTC chase and generate
            keep their own pickers in Window → Timecode…
          </p>
          <div className="midi-io-toolbar">
            <button
              type="button"
              className="sync-refresh-btn"
              disabled={loading}
              title="Re-enumerate MIDI inputs and outputs"
              data-testid="midi-io-refresh"
              onClick={onRefresh}
            >
              {loading ? "…" : "↻ Refresh ports"}
            </button>
          </div>
          {issue ? (
            <p className="midi-io-issue" data-testid="midi-io-issue">
              {issue}
            </p>
          ) : null}
          <div className="midi-io-ports">
            <section className="midi-io-port-col" data-testid="midi-io-outputs">
              <h3>Outputs</h3>
              {outputs.length === 0 ? (
                <p className="midi-io-empty">No MIDI outputs</p>
              ) : (
                <ul>
                  {outputs.map((p) => (
                    <li key={p.id}>{p.name}</li>
                  ))}
                </ul>
              )}
            </section>
            <section className="midi-io-port-col" data-testid="midi-io-inputs">
              <h3>Inputs</h3>
              {inputs.length === 0 ? (
                <p className="midi-io-empty">No MIDI inputs</p>
              ) : (
                <ul>
                  {inputs.map((p) => (
                    <li key={p.id}>{p.name}</li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
          <section className="midi-io-targets" data-testid="midi-io-targets">
            <h3>Project targets</h3>
            <p className="midi-io-lead">
              Saved in the .socd. Dry-run logs the bytes without sending. New
              targets start in dry-run.
            </p>
            {targets.map((t) => {
              const live = outputs.find(
                (p) => p.id === t.portId || p.name === t.portName,
              );
              return (
                <div
                  key={t.id}
                  className="midi-io-target-row"
                  data-testid={`midi-io-target-${t.id}`}
                >
                  <label className="audio-io-field">
                    Name
                    <input
                      type="text"
                      value={t.name}
                      disabled={disabled}
                      onChange={(e) =>
                        patchTarget(t.id, { name: e.target.value })
                      }
                    />
                  </label>
                  <label className="audio-io-field">
                    Output
                    <select
                      value={live?.id ?? t.portId}
                      disabled={disabled}
                      aria-label={`${t.name} MIDI output`}
                      onChange={(e) => {
                        const id = e.target.value;
                        const port = outputs.find((p) => p.id === id);
                        patchTarget(t.id, {
                          portId: id,
                          portName: port?.name ?? t.portName,
                        });
                      }}
                    >
                      {outputs.length === 0 ? (
                        <option value={t.portId}>
                          {t.portName || "No MIDI outputs"}
                        </option>
                      ) : (
                        <>
                          {!live && t.portId ? (
                            <option value={t.portId}>
                              Missing: {t.portName || t.portId}
                            </option>
                          ) : null}
                          {outputs.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                  </label>
                  <label className="audio-io-field midi-io-dry">
                    <input
                      type="checkbox"
                      checked={t.dryRun}
                      disabled={disabled}
                      onChange={(e) =>
                        patchTarget(t.id, { dryRun: e.target.checked })
                      }
                    />
                    Dry-run
                  </label>
                  <label className="audio-io-field midi-io-dry">
                    <input
                      type="radio"
                      name="midi-default-target"
                      checked={defaultTargetId === t.id}
                      disabled={disabled}
                      onChange={() => onTargetsChange([...targets], t.id)}
                    />
                    Default
                  </label>
                  <button
                    type="button"
                    disabled={disabled}
                    title="Remove MIDI target"
                    onClick={() => removeTarget(t.id)}
                  >
                    ×
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className="console-add"
              disabled={disabled}
              data-testid="midi-io-add-target"
              onClick={onAddTarget}
            >
              Add MIDI target
            </button>
          </section>
    </div>
  );
}
