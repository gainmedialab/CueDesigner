/**
 * Cue inspector — personal OSC library binding (A4).
 * Pick a library action + project target; break-link freezes a detached snapshot.
 */
import {
  detachCueOsc,
  findOscAction,
  findOscTarget,
  formatOscMessagePreview,
  linkCueOsc,
  relinkCueOsc,
  resolveCueOscAction,
  searchOscActions,
  summarizeCueOsc,
  type CueOsc,
  type OscAction,
  type OscLibrary,
  type OscTarget,
} from "@cuedesigner/core";
import { useMemo, useState } from "react";

type Props = {
  library: OscLibrary;
  targets: readonly OscTarget[];
  defaultTargetId?: string;
  value: CueOsc | undefined;
  disabled?: boolean;
  onChange: (next: CueOsc | undefined) => void;
};

export function OscLibraryInspector({
  library,
  targets,
  defaultTargetId,
  value,
  disabled,
  onChange,
}: Props) {
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");

  const hits = useMemo(
    () => searchOscActions(library.actions, query),
    [library.actions, query],
  );

  const resolved = value ? resolveCueOscAction(value, library) : null;
  const summary = summarizeCueOsc(value, library);
  const target = value
    ? findOscTarget(targets, value.targetId, defaultTargetId)
    : undefined;
  const linkedAction = value && !value.detached
    ? findOscAction(library, value.actionId)
    : undefined;

  const selectAction = (action: OscAction) => {
    if (disabled) return;
    const next = value
      ? relinkCueOsc(value, action.id)
      : linkCueOsc({
          actionId: action.id,
          targetId: defaultTargetId ?? targets[0]?.id,
        });
    // Preserve target / armed from prior binding when re-picking.
    if (value?.targetId) next.targetId = value.targetId;
    else if (!next.targetId && (defaultTargetId || targets[0]?.id)) {
      next.targetId = defaultTargetId ?? targets[0]!.id;
    }
    if (value?.armed !== undefined) next.armed = value.armed;
    onChange(next);
    setPicking(false);
    setQuery("");
  };

  const preview =
    resolved != null
      ? formatOscMessagePreview({
          address: resolved.address,
          args: resolved.args,
        })
      : null;

  return (
    <div className="osc-lib-inspector" data-testid="osc-library-inspector">
      <div className="osc-lib-inspector-head">
        <span className="osc-lib-inspector-title">OSC library</span>
        {summary ? (
          <span className="console-summary" title={summary}>
            {summary}
          </span>
        ) : (
          <span className="console-summary muted">None</span>
        )}
      </div>
      <p className="console-inspector-hint">
        Personal actions (this device). Linked cues follow library edits;
        Break link freezes the address on the cue.
      </p>

      {value ? (
        <div className="osc-lib-bound" data-testid="osc-library-bound">
          <div className="console-action-main">
            <span className="console-action-label">
              {resolved?.name ?? value.actionId}
              {value.detached ? " (detached)" : ""}
            </span>
            <div className="console-action-tools">
              <button
                type="button"
                disabled={disabled}
                title="Pick a different library action"
                onClick={() => setPicking((p) => !p)}
              >
                Change
              </button>
              <button
                type="button"
                disabled={disabled || Boolean(value.detached) || !linkedAction}
                title="Freeze address/args on this cue (stop following the library)"
                data-testid="osc-library-break-link"
                onClick={() => {
                  if (disabled) return;
                  const next = detachCueOsc(value, library);
                  onChange(next);
                }}
              >
                Break link
              </button>
              <button
                type="button"
                disabled={disabled}
                title="Remove OSC library binding"
                onClick={() => onChange(undefined)}
              >
                Clear
              </button>
            </div>
          </div>

          <label className="console-param osc-lib-armed">
            <span>Armed</span>
            <input
              type="checkbox"
              disabled={disabled}
              checked={value.armed !== false}
              data-testid="osc-library-armed"
              onChange={(e) => {
                if (disabled) return;
                onChange({ ...value, armed: e.target.checked });
              }}
            />
          </label>

          <label className="console-param">
            Target
            <select
              disabled={disabled || targets.length === 0}
              value={value.targetId ?? defaultTargetId ?? ""}
              data-testid="osc-library-target"
              onChange={(e) => {
                if (disabled) return;
                const id = e.target.value;
                const next = { ...value };
                if (id) next.targetId = id;
                else delete next.targetId;
                onChange(next);
              }}
            >
              {targets.length === 0 ? (
                <option value="">Add a target in OSC…</option>
              ) : (
                targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.host}:{t.port}
                    {t.dryRun ? ", dry-run" : ""})
                  </option>
                ))
              )}
            </select>
          </label>

          {preview ? (
            <p className="osc-lib-preview mono" title={preview}>
              {preview}
              {target ? ` → ${target.host}:${target.port}` : ""}
            </p>
          ) : (
            <p className="console-inspector-hint">
              Action missing from library — Break link is unavailable; Clear or
              Change to fix.
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="console-add"
          disabled={disabled || library.actions.length === 0}
          data-testid="osc-library-attach"
          onClick={() => setPicking(true)}
        >
          {library.actions.length === 0
            ? "Create actions in OSC…"
            : "Attach OSC action…"}
        </button>
      )}

      {picking ? (
        <div className="console-picker" data-testid="osc-library-picker">
          <input
            type="search"
            className="console-picker-search"
            placeholder="Search library actions…"
            value={query}
            autoFocus
            aria-label="Search OSC library"
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul className="console-picker-list">
            {hits.length === 0 ? (
              <li className="console-picker-empty">No matching actions</li>
            ) : (
              hits.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="console-picker-item"
                    disabled={disabled}
                    onClick={() => selectAction(a)}
                  >
                    <span className="console-picker-label">{a.name}</span>
                    <span className="console-picker-meta mono">{a.address}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
          <button
            type="button"
            className="console-cancel"
            onClick={() => {
              setPicking(false);
              setQuery("");
            }}
          >
            Cancel
          </button>
        </div>
      ) : null}
    </div>
  );
}
