/**
 * Cue inspector — personal OSC library binding (A4) plus Wing pack params (A6).
 * Pick a library action + project target; break-link freezes a detached snapshot.
 */
import {
  defaultPackParamsForLibraryAction,
  detachCueOsc,
  cueOscBindingKind,
  encodeOscLibraryDevicePackAction,
  findMidiTarget,
  findOscAction,
  findOscTarget,
  findRawTarget,
  formatOscMessagePreview,
  isConsoleNumericDraft,
  isImportedLibraryAction,
  isDmxLibraryAction,
  isMidiLibraryAction,
  isRawLibraryAction,
  isWingLibraryAction,
  libraryActionKind,
  linkCueOsc,
  liveWingLibraryActionName,
  parseConsoleNumericParam,
  rawTargetAddress,
  relinkCueOsc,
  resolveCueDmxAction,
  resolveCueMidiAction,
  resolveCueOscAction,
  resolveCueRawAction,
  searchOscActions,
  summarizeCueOsc,
  wingCatalogActionForLibrary,
  type CueOsc,
  type DeskPackParamDef,
  type MidiTarget,
  type OscAction,
  type OscLibrary,
  type OscPackParams,
  type OscTarget,
  type RawTarget,
} from "@cuedesigner/core";
import { useMemo, useState } from "react";

type Props = {
  library: OscLibrary;
  targets: readonly OscTarget[];
  defaultTargetId?: string;
  midiTargets?: readonly MidiTarget[];
  defaultMidiTargetId?: string;
  rawTargets?: readonly RawTarget[];
  defaultRawTargetId?: string;
  value: CueOsc | undefined;
  disabled?: boolean;
  /** Arm stays editable in Show Mode (operate / safety). */
  armDisabled?: boolean;
  departmentArmed?: boolean;
  onChange: (next: CueOsc | undefined) => void;
};

function formatCommittedNumeric(value: string | number | boolean): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : "0";
}

function NumericParamEditor({
  param,
  value,
  disabled,
  onChange,
}: {
  param: DeskPackParamDef;
  value: string | number | boolean;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const kind = param.kind === "float" ? "float" : "int";
  const shown = draft ?? formatCommittedNumeric(value);

  const commitDraft = () => {
    if (draft == null) return;
    const n = parseConsoleNumericParam(draft, param);
    setDraft(null);
    onChange(n);
  };

  return (
    <label className="console-param">
      {param.label}
      <input
        type="text"
        inputMode={kind === "float" ? "decimal" : "numeric"}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        value={shown}
        title="Type freely (including −); Enter or leave field to apply"
        aria-label={param.label}
        onFocus={(e) => {
          e.currentTarget.select();
        }}
        onChange={(e) => {
          if (disabled) return;
          const v = e.target.value;
          if (!isConsoleNumericDraft(v, kind)) return;
          setDraft(v);
        }}
        onBlur={() => {
          commitDraft();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          (e.target as HTMLInputElement).blur();
        }}
      />
    </label>
  );
}

function PackParamEditor({
  param,
  value,
  disabled,
  onChange,
}: {
  param: DeskPackParamDef;
  value: string | number | boolean;
  disabled?: boolean;
  onChange: (v: string | number | boolean) => void;
}) {
  if (param.kind === "enum" || param.kind === "bool") {
    const opts = param.options ?? [
      { value: true, label: "On" },
      { value: false, label: "Off" },
    ];
    return (
      <label className="console-param">
        {param.label}
        <select
          disabled={disabled}
          value={String(value)}
          onChange={(e) => {
            const raw = e.target.value;
            const match = opts.find((o) => String(o.value) === raw);
            onChange(match ? match.value : raw);
          }}
        >
          {opts.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <NumericParamEditor
      param={param}
      value={value}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

export function OscLibraryInspector({
  library,
  targets,
  defaultTargetId,
  midiTargets = [],
  defaultMidiTargetId,
  rawTargets = [],
  defaultRawTargetId,
  value,
  disabled,
  armDisabled,
  departmentArmed = true,
  onChange,
}: Props) {
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");

  const hits = useMemo(
    () => searchOscActions(library.actions, query),
    [library.actions, query],
  );

  const bindingKind = value ? cueOscBindingKind(value, library) : "osc";
  const midiBinding = bindingKind === "midi";
  const dmxBinding = bindingKind === "dmx";
  const rawBinding = bindingKind === "raw";
  const resolved = value && bindingKind === "osc"
    ? resolveCueOscAction(value, library, encodeOscLibraryDevicePackAction)
    : null;
  const midiResolved =
    value && midiBinding ? resolveCueMidiAction(value, library) : null;
  const dmxResolved =
    value && dmxBinding ? resolveCueDmxAction(value, library) : null;
  const rawResolved = value ? resolveCueRawAction(value, library) : null;
  const linkedAction =
    value && !value.detached
      ? findOscAction(library, value.actionId)
      : undefined;
  const liveName =
    linkedAction && isWingLibraryAction(linkedAction)
      ? liveWingLibraryActionName(linkedAction, value?.packParams)
      : null;
  const summary = value?.detached
    ? (() => {
        const base = summarizeCueOsc(value, library);
        if (!base) return null;
        if (value.armed === false) return `${base} · disarmed`;
        if (departmentArmed === false) return `${base} · dept disarmed`;
        return base;
      })()
    : liveName
      ? `OSC · ${liveName} · Wing${
          value?.armed === false
            ? " · disarmed"
            : departmentArmed === false
              ? " · dept disarmed"
              : ""
        }`
      : (() => {
          const base = summarizeCueOsc(value, library);
          if (!base) return null;
          if (value?.armed === false) return base;
          if (departmentArmed === false) return `${base} · dept disarmed`;
          return base;
        })();
  const target = value && !midiBinding && !rawBinding
    ? findOscTarget(targets, value.targetId, defaultTargetId)
    : undefined;
  const midiTarget = value && midiBinding
    ? findMidiTarget(midiTargets, value.targetId, defaultMidiTargetId)
    : undefined;
  const rawTarget = value && rawBinding
    ? findRawTarget(rawTargets, value.targetId, defaultRawTargetId)
    : undefined;
  const catalog = linkedAction
    ? wingCatalogActionForLibrary(linkedAction)
    : undefined;
  const packParams: OscPackParams | undefined = linkedAction
    ? {
        ...(defaultPackParamsForLibraryAction(linkedAction) ?? {}),
        ...(value?.packParams ?? {}),
      }
    : undefined;

  const selectAction = (action: OscAction) => {
    if (disabled) return;
    const packParamsNext = isWingLibraryAction(action)
      ? defaultPackParamsForLibraryAction(action)
      : undefined;
    const next = value
      ? relinkCueOsc(value, action.id)
      : linkCueOsc({ actionId: action.id, packParams: packParamsNext });
    // Preserve target / armed from prior binding when re-picking the same kind.
    const prevKind = value ? cueOscBindingKind(value, library) : null;
    const nextKind = libraryActionKind(action);
    const defaultTargets = {
      osc: defaultTargetId ?? targets[0]?.id,
      midi: defaultMidiTargetId ?? midiTargets[0]?.id,
      dmx: undefined,
      raw: defaultRawTargetId ?? rawTargets[0]?.id,
    };
    const targetId =
      value?.targetId && prevKind === nextKind
        ? value.targetId
        : defaultTargets[nextKind];
    if (targetId) next.targetId = targetId;
    else delete next.targetId;
    if (value?.armed !== undefined) next.armed = value.armed;
    if (packParamsNext) next.packParams = packParamsNext;
    else delete next.packParams;
    onChange(next);
    setPicking(false);
    setQuery("");
  };

  const preview = midiResolved
    ? midiResolved.preview
    : dmxResolved
      ? dmxResolved.preview
      : rawResolved
      ? rawResolved.preview
      : resolved != null
        ? resolved.messages
            .map((m) => formatOscMessagePreview(m))
            .join(" · ")
        : null;

  return (
    <div className="osc-lib-inspector" data-testid="osc-library-inspector">
      <div className="osc-lib-inspector-head">
        <span className="osc-lib-inspector-title">Library action</span>
        {summary ? (
          <span className="console-summary" title={summary}>
            {summary}
          </span>
        ) : (
          <span className="console-summary muted">None</span>
        )}
      </div>
      <p className="console-inspector-hint">
        Personal OSC / MIDI / DMX / raw and Wing pack actions (this device). Linked
        cues follow library edits; Break link freezes the recipe on the cue.
      </p>

      {value ? (
        <div className="osc-lib-bound" data-testid="osc-library-bound">
          <div className="console-action-main">
            <span className="console-action-label">
              {liveName ??
                midiResolved?.name ??
                dmxResolved?.name ??
                rawResolved?.name ??
                resolved?.name ??
                value.actionId}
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
                title="Freeze the recipe on this cue (stop following the library)"
                data-testid="osc-library-break-link"
                onClick={() => {
                  if (disabled) return;
                  if (midiResolved) {
                    const next = detachCueOsc(value, library, {
                      name: midiResolved.name,
                      address: midiResolved.preview,
                      args: [],
                      kind: "midi",
                      midi: midiResolved.midi,
                    });
                    onChange(next);
                    return;
                  }
                  if (dmxResolved) {
                    const next = detachCueOsc(value, library, {
                      name: dmxResolved.name,
                      address: dmxResolved.preview,
                      args: [],
                      kind: "dmx",
                      dmx: dmxResolved.dmx,
                    });
                    onChange(next);
                    return;
                  }
                  if (rawResolved) {
                    onChange(detachCueOsc(value, library));
                    return;
                  }
                  if (!resolved) return;
                  const next = detachCueOsc(value, library, {
                    name: resolved.name,
                    address: resolved.address,
                    args: resolved.args,
                    messages: resolved.messages,
                  });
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
            <span>
              {value.armed !== false ? "Armed" : "Disarmed"}
            </span>
            <input
              type="checkbox"
              disabled={armDisabled ?? disabled}
              checked={value.armed !== false}
              data-testid="osc-library-armed"
              aria-label="Cue library action armed"
              onChange={(e) => {
                if (armDisabled ?? disabled) return;
                onChange({ ...value, armed: e.target.checked });
              }}
            />
          </label>
          {departmentArmed === false ? (
            <p
              className="console-inspector-hint"
              data-testid="osc-library-dept-disarmed"
            >
              This department’s library fire is disarmed — crossing skips this
              cue even if the cue is armed. Wing console fire is unchanged.
            </p>
          ) : null}
          {value.armed === false ? (
            <p className="console-inspector-hint" data-testid="osc-library-disarmed-note">
              Cue disarmed — playhead crossing skips library OSC / MIDI / DMX / raw for this cue.
            </p>
          ) : null}

          {catalog && packParams && !value.detached ? (
            <div
              className="osc-lib-pack-params"
              data-testid="osc-library-pack-params"
            >
              {catalog.params.map((param) => (
                <PackParamEditor
                  key={param.id}
                  param={param}
                  value={packParams[param.id] ?? param.default}
                  disabled={disabled}
                  onChange={(v) => {
                    if (disabled) return;
                    onChange({
                      ...value,
                      packParams: { ...packParams, [param.id]: v },
                    });
                  }}
                />
              ))}
            </div>
          ) : null}

          {dmxBinding ? (
            <p className="console-inspector-hint" data-testid="osc-library-dmx-output">
              Fires the thin DMX trigger in Window → Art-Net / sACN…. Send needs
              the desktop app.
            </p>
          ) : rawBinding ? (
            <>
              <label className="console-param">
                Raw target
                <select
                  disabled={disabled || rawTargets.length === 0}
                  value={rawTarget?.id ?? ""}
                  data-testid="osc-library-raw-target"
                  onChange={(e) => {
                    if (disabled) return;
                    onChange({ ...value, targetId: e.target.value });
                  }}
                >
                  {rawTarget ? null : (
                    <option value="" disabled>
                      {rawTargets.length === 0
                        ? "Add a target in Raw UDP / TCP…"
                        : "Target removed. Choose one…"}
                    </option>
                  )}
                  {rawTargets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({rawTargetAddress(t)}
                      {t.dryRun ? ", dry-run" : ""})
                    </option>
                  ))}
                </select>
              </label>
              {rawTarget ? null : (
                <p
                  className="console-inspector-hint"
                  data-testid="osc-library-raw-target-missing"
                >
                  Nothing is sent until this cue has a raw target.
                </p>
              )}
            </>
          ) : midiBinding ? (
            <label className="console-param">
              MIDI target
              <select
                disabled={disabled || midiTargets.length === 0}
                value={value.targetId ?? defaultMidiTargetId ?? ""}
                data-testid="osc-library-midi-target"
                onChange={(e) => {
                  if (disabled) return;
                  const id = e.target.value;
                  const next = { ...value };
                  if (id) next.targetId = id;
                  else delete next.targetId;
                  onChange(next);
                }}
              >
                {midiTargets.length === 0 ? (
                  <option value="">Add a target in MIDI I/O…</option>
                ) : (
                  midiTargets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.portName || "no port"}
                      {t.dryRun ? ", dry-run" : ""})
                    </option>
                  ))
                )}
              </select>
            </label>
          ) : (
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
          )}

          {preview ? (
            <p className="osc-lib-preview mono" title={preview}>
              {preview}
              {dmxBinding
                ? " → DMX output"
                : rawBinding
                ? rawTarget
                  ? ` → ${rawTargetAddress(rawTarget)}`
                  : ""
                : midiBinding
                  ? midiTarget
                    ? ` → ${midiTarget.portName || midiTarget.name}`
                    : ""
                  : target
                    ? ` → ${target.host}:${target.port}`
                    : ""}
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
            : "Attach library action…"}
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
                    <span className="console-picker-label">
                      {a.name}
                      {isWingLibraryAction(a)
                        ? " · Wing"
                        : isImportedLibraryAction(a)
                          ? " · imported"
                          : isMidiLibraryAction(a)
                            ? " · MIDI"
                            : isDmxLibraryAction(a)
                              ? " · DMX"
                              : isRawLibraryAction(a)
                                ? " · Raw"
                                : ""}
                    </span>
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
