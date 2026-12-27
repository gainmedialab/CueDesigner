/**
 * OSC drawer — personal library actions + project UDP targets (A2–A3).
 * Desktop stores the library in userData; web uses localStorage.
 */
import {
  createDmxAction,
  createMidiAction,
  createOscAction,
  createOscTarget,
  createRawAction,
  defaultDmxActionPayload,
  defaultMidiActionPayload,
  defaultRawActionPayload,
  DMX_TRIGGER_MODE_LABELS,
  DMX_TRIGGER_MODES,
  encodeRawPayload,
  formatDmxActionPreview,
  formatMidiActionPreview,
  formatRawActionPreview,
  isDmxLibraryAction,
  isMidiLibraryAction,
  isRawLibraryAction,
  MIDI_MESSAGE_KIND_LABELS,
  MIDI_MESSAGE_KINDS,
  OSC_TARGET_HEALTH_UDP_NOTE,
  OSC_TARGET_HEALTH_WEB,
  importOscLibraryFile,
  importWingDevicePackIntoLibrary,
  isImportedLibraryAction,
  isWingLibraryAction,
  libraryHasWingDevicePack,
  OSC_LIBRARY_FILE_EXTENSION,
  RAW_FORMAT_LABELS,
  RAW_LINE_ENDING_LABELS,
  removeOscAction,
  searchOscActions,
  serializeOscLibraryPack,
  upsertOscAction,
  wingPackActionCount,
  type DmxActionPayload,
  type DmxTriggerMode,
  type LibraryActionKind,
  type MidiActionPayload,
  type MidiMessageKind,
  type OscAction,
  type OscArg,
  type OscLibrary,
  type OscTarget,
  type OscTargetHealth,
  type RawActionPayload,
  type RawFormat,
  type RawLineEnding,
  oscTargetHealthLabel,
} from "@cuedesigner/core";
import { useMemo, useRef, useState } from "react";

type Props = {
  library: OscLibrary;
  targets: readonly OscTarget[];
  defaultTargetId?: string;
  disabled?: boolean;
  desktopUserData?: boolean;
  healthByTargetId?: Record<string, OscTargetHealth>;
  probeAvailable?: boolean;
  onLibraryChange: (next: OscLibrary) => void;
  onTargetsChange: (
    targets: OscTarget[],
    defaultTargetId?: string | null,
  ) => void;
  onProbeTarget?: (target: OscTarget) => void;
};

function parseArgsDraft(raw: string): OscArg[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  // Simple: space-separated tokens; ints / floats / quoted strings / T F N
  const tokens = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
  const args: OscArg[] = [];
  for (const tok of tokens) {
    if (tok === "T") {
      args.push({ type: "T" });
      continue;
    }
    if (tok === "F") {
      args.push({ type: "F" });
      continue;
    }
    if (tok === "N") {
      args.push({ type: "N" });
      continue;
    }
    if (
      (tok.startsWith('"') && tok.endsWith('"')) ||
      (tok.startsWith("'") && tok.endsWith("'"))
    ) {
      args.push({ type: "s", value: tok.slice(1, -1) });
      continue;
    }
    if (/^[+-]?\d+$/.test(tok)) {
      args.push({ type: "i", value: Number.parseInt(tok, 10) });
      continue;
    }
    const f = Number.parseFloat(tok);
    if (Number.isFinite(f) && /[.]/.test(tok)) {
      args.push({ type: "f", value: f });
      continue;
    }
    args.push({ type: "s", value: tok });
  }
  return args;
}

function formatArgsDraft(args: OscArg[]): string {
  return args
    .map((a) => {
      if (a.type === "s") return JSON.stringify(a.value);
      if (a.type === "i" || a.type === "f") return String(a.value);
      return a.type;
    })
    .join(" ");
}

export function OscLibraryManager({
  library,
  targets,
  defaultTargetId,
  disabled,
  desktopUserData,
  healthByTargetId,
  probeAvailable,
  onLibraryChange,
  onTargetsChange,
  onProbeTarget,
}: Props) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [addressDraft, setAddressDraft] = useState("/");
  const [argsDraft, setArgsDraft] = useState("");
  const [creating, setCreating] = useState(false);
  const [kindDraft, setKindDraft] = useState<LibraryActionKind>("osc");
  const [midiDraft, setMidiDraft] = useState<MidiActionPayload>(
    defaultMidiActionPayload("noteOn"),
  );
  const [dmxDraft, setDmxDraft] = useState<DmxActionPayload>(
    defaultDmxActionPayload("pulse"),
  );
  const [rawDraft, setRawDraft] = useState<RawActionPayload>(
    defaultRawActionPayload,
  );
  const rawDraftResult = encodeRawPayload(rawDraft);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importNote, setImportNote] = useState<string | null>(null);

  const hits = useMemo(
    () => searchOscActions(library.actions, query),
    [library.actions, query],
  );
  const wingPackLoaded = libraryHasWingDevicePack(library);

  const beginCreate = (kind: LibraryActionKind = "osc") => {
    setCreating(true);
    setEditingId(null);
    setKindDraft(kind);
    setNameDraft(
      kind === "midi"
        ? "New MIDI action"
        : kind === "dmx"
          ? "New DMX action"
          : kind === "raw"
            ? "New raw action"
            : "New action",
    );
    setAddressDraft("/");
    setArgsDraft("");
    setMidiDraft(defaultMidiActionPayload("noteOn"));
    setDmxDraft(defaultDmxActionPayload("pulse"));
    setRawDraft(defaultRawActionPayload());
  };

  const beginEdit = (action: OscAction) => {
    if (isWingLibraryAction(action)) return;
    setCreating(false);
    setEditingId(action.id);
    setNameDraft(action.name);
    if (isMidiLibraryAction(action)) {
      setKindDraft("midi");
      setMidiDraft(action.midi ?? defaultMidiActionPayload("noteOn"));
      setAddressDraft(action.address);
      setArgsDraft("");
      return;
    }
    if (isDmxLibraryAction(action)) {
      setKindDraft("dmx");
      setDmxDraft(action.dmx ?? defaultDmxActionPayload("pulse"));
      setAddressDraft(action.address);
      setArgsDraft("");
      return;
    }
    if (isRawLibraryAction(action)) {
      setKindDraft("raw");
      setRawDraft(action.raw ?? defaultRawActionPayload());
      return;
    }
    setKindDraft("osc");
    setAddressDraft(action.address);
    setArgsDraft(formatArgsDraft(action.args));
  };

  const commitEditor = () => {
    if (disabled) return;
    const name =
      nameDraft.trim() ||
      (kindDraft === "midi"
        ? "MIDI action"
        : kindDraft === "dmx"
          ? "DMX action"
          : kindDraft === "raw"
            ? "Raw action"
            : "OSC action");
    if (kindDraft === "raw") {
      if (!rawDraftResult.ok) return;
      const prev = library.actions.find((a) => a.id === editingId);
      if (!creating && !prev) return;
      const action = createRawAction({
        id: prev?.id ?? crypto.randomUUID(),
        name,
        raw: rawDraft,
        category: prev?.category,
        notes: prev?.notes,
      });
      onLibraryChange(upsertOscAction(library, action));
      setCreating(false);
      setEditingId(null);
      return;
    }
    if (kindDraft === "dmx") {
      if (creating) {
        const action = createDmxAction({
          id: crypto.randomUUID(),
          name,
          dmx: dmxDraft,
        });
        onLibraryChange(upsertOscAction(library, action));
      } else if (editingId) {
        const prev = library.actions.find((a) => a.id === editingId);
        if (!prev) return;
        const nextAction = createDmxAction({
          id: editingId,
          name,
          dmx: dmxDraft,
          category: prev.category,
          notes: prev.notes,
        });
        onLibraryChange(upsertOscAction(library, nextAction));
      }
      setCreating(false);
      setEditingId(null);
      return;
    }
    if (kindDraft === "midi") {
      if (creating) {
        const action = createMidiAction({
          id: crypto.randomUUID(),
          name,
          midi: midiDraft,
        });
        onLibraryChange(upsertOscAction(library, action));
      } else if (editingId) {
        const prev = library.actions.find((a) => a.id === editingId);
        if (!prev) return;
        const nextAction = createMidiAction({
          id: editingId,
          name,
          midi: midiDraft,
          category: prev.category,
          notes: prev.notes,
        });
        onLibraryChange(upsertOscAction(library, nextAction));
      }
      setCreating(false);
      setEditingId(null);
      return;
    }
    const address = addressDraft.trim() || "/";
    const args = parseArgsDraft(argsDraft);
    if (creating) {
      const action = createOscAction({
        id: crypto.randomUUID(),
        name,
        address,
        args,
      });
      onLibraryChange(upsertOscAction(library, action));
    } else if (editingId) {
      const prev = library.actions.find((a) => a.id === editingId);
      if (!prev) return;
      const nextAction = createOscAction({
        id: editingId,
        name,
        address,
        args,
        category: prev.category,
        notes: prev.notes,
      });
      if (prev.source === "imported") nextAction.source = "imported";
      onLibraryChange(upsertOscAction(library, nextAction));
    }
    setCreating(false);
    setEditingId(null);
  };

  const patchMidiDraft = (patch: Partial<MidiActionPayload>) => {
    setMidiDraft((prev) => {
      const message = (patch.message ?? prev.message) as MidiMessageKind;
      if (patch.message && patch.message !== prev.message) {
        return { ...defaultMidiActionPayload(message), channel: prev.channel };
      }
      return { ...prev, ...patch, message };
    });
  };

  const addTarget = () => {
    if (disabled) return;
    const t = createOscTarget({
      id: crypto.randomUUID(),
      name: `Target ${targets.length + 1}`,
      host: "127.0.0.1",
      port: 9001,
      dryRun: true,
    });
    const next = [...targets, t];
    onTargetsChange(next, defaultTargetId ?? t.id);
  };

  const patchTarget = (id: string, patch: Partial<OscTarget>) => {
    if (disabled) return;
    const next = targets.map((t) => (t.id === id ? { ...t, ...patch } : t));
    onTargetsChange(next, defaultTargetId);
  };

  const removeTarget = (id: string) => {
    if (disabled) return;
    const next = targets.filter((t) => t.id !== id);
    const nextDefault =
      defaultTargetId === id ? (next[0]?.id ?? null) : defaultTargetId ?? null;
    onTargetsChange(next, nextDefault);
  };

  const exportLib = () => {
    const json = serializeOscLibraryPack(library);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${library.name.replace(/\s+/g, "-") || "osc-library"}${OSC_LIBRARY_FILE_EXTENSION}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importLib = async (file: File) => {
    if (disabled) return;
    const text = await file.text();
    const result = importOscLibraryFile(
      library,
      text,
      file.name,
      () => crypto.randomUUID(),
    );
    if (result.error) {
      setImportNote(result.error);
      return;
    }
    onLibraryChange(result.library);
    setQuery("");
    const skipped =
      result.skipped > 0 ? ` (${result.skipped} row${result.skipped === 1 ? "" : "s"} skipped)` : "";
    if (result.imported === 0) {
      setImportNote(`No actions imported from ${file.name}${skipped}`);
      return;
    }
    const kind =
      result.format === "socdlib"
        ? OSC_LIBRARY_FILE_EXTENSION
        : result.format.toUpperCase();
    setImportNote(
      `Imported ${result.imported} action${result.imported === 1 ? "" : "s"} from ${kind}${skipped}`,
    );
  };

  return (
    <div className="osc-lib-manager" data-testid="osc-library-manager">
      <div className="osc-group osc-group-library">
        <span className="osc-group-label">Library</span>
        <div className="osc-group-controls osc-lib-controls">
          <p className="console-inspector-hint">
            Personal OSC, MIDI, DMX, and raw actions
            {desktopUserData
              ? " (desktop userData)"
              : " (this browser profile)"}
            . Export/import {OSC_LIBRARY_FILE_EXTENSION}. Import… also
            accepts generic JSON (`kind: osc-library-import`) or CSV columns
            id, name, address, args, category, notes. Re-import updates matching
            imported ids. Import Wing pack recalls the in-app catalog into this
            library for every project. MIDI fire uses Window → MIDI I/O…
            DMX fire uses Window → Art-Net / sACN… Raw fire uses Window → Raw
            UDP / TCP…
          </p>
          {importNote ? (
            <p className="console-inspector-hint" data-testid="osc-library-import-note">
              {importNote}
            </p>
          ) : null}
          <input
            type="search"
            className="console-picker-search"
            placeholder="Search actions…"
            value={query}
            aria-label="Search personal OSC library"
            data-testid="osc-library-search"
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul className="osc-lib-action-list" data-testid="osc-library-actions">
            {hits.length === 0 ? (
              <li className="console-picker-empty">No actions yet</li>
            ) : (
              hits.map((a) => (
                <li key={a.id} className="osc-lib-action-row">
                  <button
                    type="button"
                    className="osc-lib-action-select"
                    disabled={disabled}
                    onClick={() => beginEdit(a)}
                  >
                    <span>
                      {a.name}
                      {isWingLibraryAction(a) ? (
                        <span className="osc-lib-pack-badge">Wing</span>
                      ) : isImportedLibraryAction(a) ? (
                        <span className="osc-lib-pack-badge">Imported</span>
                      ) : isMidiLibraryAction(a) ? (
                        <span className="osc-lib-pack-badge">MIDI</span>
                      ) : isDmxLibraryAction(a) ? (
                        <span className="osc-lib-pack-badge">DMX</span>
                      ) : isRawLibraryAction(a) ? (
                        <span className="osc-lib-pack-badge">Raw</span>
                      ) : null}
                    </span>
                    <span className="mono">
                      {isMidiLibraryAction(a) && a.midi
                        ? formatMidiActionPreview(a.midi)
                        : isDmxLibraryAction(a) && a.dmx
                          ? formatDmxActionPreview(a.dmx)
                          : a.address}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    title="Delete action"
                    onClick={() =>
                      onLibraryChange(removeOscAction(library, a.id))
                    }
                  >
                    ×
                  </button>
                </li>
              ))
            )}
          </ul>
          {creating || editingId ? (
            <div className="osc-lib-editor" data-testid="osc-library-editor">
              <label className="console-param">
                Name
                <input
                  type="text"
                  value={nameDraft}
                  disabled={disabled}
                  onChange={(e) => setNameDraft(e.target.value)}
                />
              </label>
              <label className="console-param">
                Kind
                <select
                  value={kindDraft}
                  disabled={disabled || Boolean(editingId)}
                  data-testid="osc-library-kind"
                  onChange={(e) => {
                    const next = e.target.value as LibraryActionKind;
                    setKindDraft(next);
                    if (next === "midi") {
                      setMidiDraft(defaultMidiActionPayload("noteOn"));
                    }
                    if (next === "dmx") {
                      setDmxDraft(defaultDmxActionPayload("pulse"));
                    }
                  }}
                >
                  <option value="osc">OSC</option>
                  <option value="midi">MIDI</option>
                  <option value="dmx">DMX</option>
                  <option value="raw">Raw UDP / TCP</option>
                </select>
              </label>
              {kindDraft === "dmx" ? (
                <div className="osc-lib-midi-fields" data-testid="osc-library-dmx-fields">
                  <label className="console-param">
                    Trigger
                    <select
                      value={dmxDraft.mode}
                      disabled={disabled}
                      data-testid="osc-library-dmx-mode"
                      onChange={(e) =>
                        setDmxDraft((prev) => ({
                          ...prev,
                          mode: e.target.value as DmxTriggerMode,
                        }))
                      }
                    >
                      {DMX_TRIGGER_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {DMX_TRIGGER_MODE_LABELS[mode]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="console-param">
                    Channel
                    <input
                      type="number"
                      min={1}
                      max={512}
                      value={dmxDraft.channel ?? ""}
                      placeholder="Project channel"
                      disabled={disabled}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setDmxDraft((prev) => {
                          const next = { ...prev };
                          if (!raw) delete next.channel;
                          else next.channel = Number(raw);
                          return next;
                        });
                      }}
                    />
                  </label>
                  {dmxDraft.mode !== "clear" ? (
                    <label className="console-param">
                      Value
                      <input
                        type="number"
                        min={0}
                        max={255}
                        value={dmxDraft.value ?? ""}
                        placeholder="Project value"
                        disabled={disabled}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setDmxDraft((prev) => {
                            const next = { ...prev };
                            if (!raw) delete next.value;
                            else next.value = Number(raw);
                            return next;
                          });
                        }}
                      />
                    </label>
                  ) : null}
                  <p className="console-inspector-hint">
                    Uses the one-universe output in Window → Art-Net / sACN….
                    Empty channel / value follow that panel. Send needs the
                    desktop app.
                  </p>
                </div>
              ) : null}
              {kindDraft === "raw" ? (
                <div
                  className="osc-lib-midi-fields"
                  data-testid="osc-library-raw-fields"
                >
                  <label className="console-param">
                    Format
                    <select
                      value={rawDraft.format}
                      disabled={disabled}
                      data-testid="osc-library-raw-format"
                      onChange={(e) =>
                        setRawDraft((prev) => ({
                          ...prev,
                          format: e.target.value as RawFormat,
                        }))
                      }
                    >
                      {Object.entries(RAW_FORMAT_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="console-param">
                    Payload
                    <input
                      type="text"
                      className="mono"
                      value={rawDraft.data}
                      disabled={disabled}
                      spellCheck={false}
                      autoComplete="off"
                      placeholder={
                        rawDraft.format === "hex" ? "02 4F 0D" : "POWER ON"
                      }
                      data-testid="osc-library-raw-data"
                      onChange={(e) =>
                        setRawDraft((prev) => ({
                          ...prev,
                          data: e.target.value,
                        }))
                      }
                    />
                  </label>
                  {rawDraft.format === "text" ? (
                    <label className="console-param">
                      Line ending
                      <select
                        value={rawDraft.lineEnding}
                        disabled={disabled}
                        data-testid="osc-library-raw-line-ending"
                        onChange={(e) =>
                          setRawDraft((prev) => ({
                            ...prev,
                            lineEnding: e.target.value as RawLineEnding,
                          }))
                        }
                      >
                        {Object.entries(RAW_LINE_ENDING_LABELS).map(
                          ([id, label]) => (
                            <option key={id} value={id}>
                              {label}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                  ) : null}
                  <p
                    className="osc-lib-preview mono"
                    data-testid="osc-library-raw-preview"
                  >
                    {formatRawActionPreview(rawDraft)}
                  </p>
                  <p className="console-inspector-hint">
                    Advanced. Sends these exact bytes to the target chosen on the
                    cue. Text is sent as typed, so \r and \n are not converted.
                    Set up targets in Window → Raw UDP / TCP… Send needs the
                    desktop app.
                  </p>
                </div>
              ) : null}
              {kindDraft === "midi" ? (
                <div className="osc-lib-midi-fields" data-testid="osc-library-midi-fields">
                  <label className="console-param">
                    Message
                    <select
                      value={midiDraft.message}
                      disabled={disabled}
                      data-testid="osc-library-midi-message"
                      onChange={(e) =>
                        patchMidiDraft({
                          message: e.target.value as MidiMessageKind,
                        })
                      }
                    >
                      {MIDI_MESSAGE_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {MIDI_MESSAGE_KIND_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {midiDraft.message !== "mscGo" &&
                  midiDraft.message !== "mscLoad" ? (
                    <label className="console-param">
                      Channel
                      <input
                        type="number"
                        min={1}
                        max={16}
                        value={midiDraft.channel}
                        disabled={disabled}
                        onChange={(e) =>
                          patchMidiDraft({ channel: Number(e.target.value) })
                        }
                      />
                    </label>
                  ) : null}
                  {midiDraft.message === "noteOn" ||
                  midiDraft.message === "noteOff" ? (
                    <>
                      <label className="console-param">
                        Note
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.note ?? 60}
                          disabled={disabled}
                          onChange={(e) =>
                            patchMidiDraft({ note: Number(e.target.value) })
                          }
                        />
                      </label>
                      <label className="console-param">
                        Velocity
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.velocity ?? 0}
                          disabled={disabled}
                          onChange={(e) =>
                            patchMidiDraft({
                              velocity: Number(e.target.value),
                            })
                          }
                        />
                      </label>
                    </>
                  ) : null}
                  {midiDraft.message === "controlChange" ? (
                    <>
                      <label className="console-param">
                        Controller
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.controller ?? 1}
                          disabled={disabled}
                          onChange={(e) =>
                            patchMidiDraft({
                              controller: Number(e.target.value),
                            })
                          }
                        />
                      </label>
                      <label className="console-param">
                        Value
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.value ?? 0}
                          disabled={disabled}
                          onChange={(e) =>
                            patchMidiDraft({ value: Number(e.target.value) })
                          }
                        />
                      </label>
                    </>
                  ) : null}
                  {midiDraft.message === "programChange" ? (
                    <label className="console-param">
                      Program
                      <input
                        type="number"
                        min={0}
                        max={127}
                        value={midiDraft.program ?? 0}
                        disabled={disabled}
                        onChange={(e) =>
                          patchMidiDraft({ program: Number(e.target.value) })
                        }
                      />
                    </label>
                  ) : null}
                  {midiDraft.message === "channel" ? (
                    <>
                      <label className="console-param">
                        Status
                        <select
                          value={String(midiDraft.status ?? 0xb0)}
                          disabled={disabled}
                          onChange={(e) =>
                            patchMidiDraft({
                              status: Number(e.target.value),
                            })
                          }
                        >
                          <option value="128">Note off (8n)</option>
                          <option value="144">Note on (9n)</option>
                          <option value="160">Poly pressure (An)</option>
                          <option value="176">Control change (Bn)</option>
                          <option value="192">Program change (Cn)</option>
                          <option value="208">Channel pressure (Dn)</option>
                          <option value="224">Pitch bend (En)</option>
                        </select>
                      </label>
                      <label className="console-param">
                        Data 1
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.data1 ?? 0}
                          disabled={disabled}
                          onChange={(e) =>
                            patchMidiDraft({ data1: Number(e.target.value) })
                          }
                        />
                      </label>
                      {midiDraft.status !== 0xc0 && midiDraft.status !== 0xd0 ? (
                        <label className="console-param">
                          Data 2
                          <input
                            type="number"
                            min={0}
                            max={127}
                            value={midiDraft.data2 ?? 0}
                            disabled={disabled}
                            onChange={(e) =>
                              patchMidiDraft({ data2: Number(e.target.value) })
                            }
                          />
                        </label>
                      ) : null}
                    </>
                  ) : null}
                  {midiDraft.message === "mscGo" ||
                  midiDraft.message === "mscLoad" ? (
                    <>
                      <label className="console-param">
                        Device ID
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.deviceId ?? 127}
                          disabled={disabled}
                          title="127 = all-call"
                          onChange={(e) =>
                            patchMidiDraft({
                              deviceId: Number(e.target.value),
                            })
                          }
                        />
                      </label>
                      <label className="console-param">
                        Format
                        <input
                          type="number"
                          min={0}
                          max={127}
                          value={midiDraft.commandFormat ?? 1}
                          disabled={disabled}
                          title="1 = lighting general, 127 = all-types"
                          onChange={(e) =>
                            patchMidiDraft({
                              commandFormat: Number(e.target.value),
                            })
                          }
                        />
                      </label>
                      <label className="console-param">
                        Cue
                        <input
                          type="text"
                          value={midiDraft.cueNumber ?? ""}
                          disabled={disabled}
                          spellCheck={false}
                          onChange={(e) =>
                            patchMidiDraft({ cueNumber: e.target.value })
                          }
                        />
                      </label>
                      <label className="console-param">
                        Cue list
                        <input
                          type="text"
                          value={midiDraft.cueList ?? ""}
                          disabled={disabled}
                          spellCheck={false}
                          onChange={(e) =>
                            patchMidiDraft({ cueList: e.target.value })
                          }
                        />
                      </label>
                      <label className="console-param">
                        Cue path
                        <input
                          type="text"
                          value={midiDraft.cuePath ?? ""}
                          disabled={disabled}
                          spellCheck={false}
                          onChange={(e) =>
                            patchMidiDraft({ cuePath: e.target.value })
                          }
                        />
                      </label>
                    </>
                  ) : null}
                  <p className="osc-lib-preview mono">
                    {formatMidiActionPreview(midiDraft)}
                  </p>
                </div>
              ) : null}
              {kindDraft === "osc" ? (
                <>
                  <label className="console-param">
                    Address
                    <input
                      type="text"
                      className="mono"
                      value={addressDraft}
                      disabled={disabled}
                      spellCheck={false}
                      onChange={(e) => setAddressDraft(e.target.value)}
                    />
                  </label>
                  <label className="console-param">
                    Args
                    <input
                      type="text"
                      className="mono"
                      value={argsDraft}
                      disabled={disabled}
                      spellCheck={false}
                      placeholder='e.g. 1 or "GO" or T'
                      title="Space-separated: ints, floats, quoted strings, T/F/N"
                      onChange={(e) => setArgsDraft(e.target.value)}
                    />
                  </label>
                </>
              ) : null}
              <div className="console-action-tools">
                <button
                  type="button"
                  disabled={
                    disabled || (kindDraft === "raw" && !rawDraftResult.ok)
                  }
                  data-testid="osc-library-save-action"
                  onClick={commitEditor}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="console-cancel"
                  onClick={() => {
                    setCreating(false);
                    setEditingId(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="console-action-tools">
              <button
                type="button"
                className="console-add"
                disabled={disabled}
                data-testid="osc-library-new-action"
                onClick={() => beginCreate("osc")}
              >
                New action…
              </button>
              <button
                type="button"
                className="console-add"
                disabled={disabled}
                data-testid="osc-library-new-midi-action"
                onClick={() => beginCreate("midi")}
              >
                New MIDI action…
              </button>
              <button
                type="button"
                className="console-add"
                disabled={disabled}
                data-testid="osc-library-new-dmx-action"
                onClick={() => beginCreate("dmx")}
              >
                New DMX action…
              </button>
              <button
                type="button"
                className="console-add"
                disabled={disabled}
                data-testid="osc-library-new-raw-action"
                onClick={() => beginCreate("raw")}
              >
                New raw action…
              </button>
              <button
                type="button"
                disabled={library.actions.length === 0}
                data-testid="osc-library-export"
                onClick={exportLib}
              >
                Export{OSC_LIBRARY_FILE_EXTENSION}
              </button>
              <button
                type="button"
                disabled={disabled}
                data-testid="osc-library-import"
                onClick={() => fileRef.current?.click()}
              >
                Import…
              </button>
              <button
                type="button"
                disabled={disabled}
                data-testid="osc-library-import-wing-pack"
                title="Load the in-app Wing OSC catalog into this library (available in every project)"
                onClick={() => {
                  if (disabled) return;
                  const { library: next, imported, updated } =
                    importWingDevicePackIntoLibrary(library);
                  onLibraryChange(next);
                  setQuery("");
                  setImportNote(
                    imported > 0
                      ? `Imported Wing pack (${imported} actions)`
                      : `Recalled Wing pack (${updated} actions)`,
                  );
                }}
              >
                {wingPackLoaded
                  ? `Recall Wing pack (${wingPackActionCount()})`
                  : "Import Wing pack"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept={`${OSC_LIBRARY_FILE_EXTENSION},.json,.csv,application/json,text/csv`}
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void importLib(file);
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="osc-group osc-group-targets" data-testid="osc-lib-targets">
        <span className="osc-group-label">Targets</span>
        <div className="osc-group-controls">
          <p className="console-inspector-hint">
            Project UDP destinations for library actions (saved in the .socd).
            Health is a desktop UDP send check
            {probeAvailable
              ? ` — ${OSC_TARGET_HEALTH_UDP_NOTE}`
              : ` — ${OSC_TARGET_HEALTH_WEB}`}
          </p>
          {targets.map((t) => {
            const health = healthByTargetId?.[t.id];
            const healthLabel = probeAvailable
              ? oscTargetHealthLabel(health)
              : oscTargetHealthLabel({
                  targetId: t.id,
                  host: t.host,
                  port: t.port,
                  state: "web_unavailable",
                  lastError: OSC_TARGET_HEALTH_WEB,
                  lastCheckedAt: null,
                  detail: OSC_TARGET_HEALTH_WEB,
                });
            return (
            <div key={t.id} className="osc-lib-target-row" data-testid={`osc-lib-target-${t.id}`}>
              <label className="grid-field">
                Name
                <input
                  type="text"
                  value={t.name}
                  disabled={disabled}
                  onChange={(e) => patchTarget(t.id, { name: e.target.value })}
                />
              </label>
              <label className="grid-field">
                Host
                <input
                  type="text"
                  className="osc-host-input"
                  value={t.host}
                  disabled={disabled}
                  spellCheck={false}
                  onChange={(e) => patchTarget(t.id, { host: e.target.value })}
                />
              </label>
              <label className="grid-field">
                Port
                <input
                  type="number"
                  className="osc-port-input"
                  min={1}
                  max={65535}
                  value={t.port}
                  disabled={disabled}
                  onChange={(e) =>
                    patchTarget(t.id, {
                      port: Number(e.target.value) || 9001,
                    })
                  }
                />
              </label>
              <label className="grid-field osc-arm">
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
              <label className="grid-field osc-arm">
                <input
                  type="radio"
                  name="osc-default-target"
                  checked={defaultTargetId === t.id}
                  disabled={disabled}
                  onChange={() => onTargetsChange([...targets], t.id)}
                />
                Default
              </label>
              <button
                type="button"
                disabled={disabled}
                title="Remove target"
                onClick={() => removeTarget(t.id)}
              >
                ×
              </button>
              <div
                className={`osc-lib-target-health state-${
                  probeAvailable ? (health?.state ?? "unknown") : "web_unavailable"
                }`}
                data-testid="osc-target-health"
              >
                <span className="osc-lib-target-health-label">{healthLabel}</span>
                {health?.lastError ? (
                  <span
                    className="osc-lib-target-health-error"
                    data-testid="osc-target-health-error"
                    title={health.lastError}
                  >
                    {health.lastError}
                  </span>
                ) : health?.detail && health.state !== "unknown" ? (
                  <span className="osc-lib-target-health-detail" title={health.detail}>
                    {health.detail}
                  </span>
                ) : !probeAvailable ? (
                  <span className="osc-lib-target-health-detail">
                    {OSC_TARGET_HEALTH_WEB}
                  </span>
                ) : (
                  <span className="osc-lib-target-health-detail">
                    Not checked yet
                  </span>
                )}
                <button
                  type="button"
                  data-testid="osc-target-probe"
                  disabled={!probeAvailable || health?.state === "checking"}
                  title={
                    probeAvailable
                      ? "Send a UDP probe. OSC targets may not reply."
                      : OSC_TARGET_HEALTH_WEB
                  }
                  onClick={() => onProbeTarget?.(t)}
                >
                  Probe
                </button>
              </div>
            </div>
            );
          })}
          <button
            type="button"
            className="console-add"
            disabled={disabled}
            data-testid="osc-library-add-target"
            onClick={addTarget}
          >
            Add target…
          </button>
        </div>
      </div>
    </div>
  );
}
