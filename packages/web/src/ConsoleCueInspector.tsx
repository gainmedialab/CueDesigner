/**
 * Cue inspector — ordered Wing (desk pack) console actions.
 * Searchable action picker + params; OSC path only under Advanced.
 */
import {
  createId,
  defaultParamsForAction,
  encodeDeskPackAction,
  formatOscMessagePreview,
  searchDeskPackActions,
  summarizeConsoleAction,
  summarizeCueConsole,
  type ConsoleCueAction,
  type CueConsole,
  type DeskPack,
  type DeskPackAction,
  type DeskPackCategory,
  type DeskPackParamDef,
} from "@cuedesigner/core";
import { useMemo, useState } from "react";

const CATEGORIES: { id: DeskPackCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "snapshots", label: "Snapshots" },
  { id: "channels", label: "Channels" },
  { id: "dcas", label: "DCAs" },
  { id: "mains", label: "Mains" },
  { id: "other", label: "Other" },
];

type Props = {
  pack: DeskPack;
  value: CueConsole | undefined;
  disabled?: boolean;
  onChange: (next: CueConsole | undefined) => void;
};

function ParamEditor({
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
    <label className="console-param">
      {param.label}
      <input
        type="number"
        disabled={disabled}
        min={param.min}
        max={param.max}
        step={param.step ?? (param.kind === "float" ? 0.5 : 1)}
        value={typeof value === "number" ? value : Number(value) || 0}
        onChange={(e) => {
          const n = Number(e.target.value);
          onChange(Number.isFinite(n) ? n : param.default);
        }}
      />
    </label>
  );
}

function ActionPicker({
  pack,
  disabled,
  onPick,
  onCancel,
}: {
  pack: DeskPack;
  disabled?: boolean;
  onPick: (action: DeskPackAction) => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DeskPackCategory | "all">("all");
  const hits = useMemo(
    () => searchDeskPackActions(pack, query, category),
    [pack, query, category],
  );
  return (
    <div className="console-picker" data-testid="console-action-picker">
      <input
        type="search"
        className="console-picker-search"
        placeholder="Search snap… mute…"
        value={query}
        disabled={disabled}
        autoFocus
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="console-cat-row" role="group" aria-label="Action category">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`console-cat-chip${category === c.id ? " active" : ""}`}
            disabled={disabled}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <ul className="console-picker-list">
        {hits.length === 0 ? (
          <li className="console-picker-empty">No actions match</li>
        ) : (
          hits.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(a)}
              >
                <span className="console-picker-label">{a.label}</span>
                <span className="console-picker-cat">{a.category}</span>
              </button>
            </li>
          ))
        )}
      </ul>
      <button type="button" className="console-cancel" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

export function ConsoleCueInspector({
  pack,
  value,
  disabled,
  onChange,
}: Props) {
  const actions = value?.actions ?? [];
  const [picking, setPicking] = useState(false);
  /** When set, the next picker choice replaces this row instead of appending. */
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const summary = summarizeCueConsole(
    pack,
    value,
    pack.label.split(" ").pop() ?? "Wing",
  );
  // Prefer short "Wing" brand in summary
  const chipSummary = summarizeCueConsole(pack, value, "Wing");

  const commit = (nextActions: ConsoleCueAction[]) => {
    if (nextActions.length === 0) {
      onChange(undefined);
      return;
    }
    onChange({ packId: pack.id, actions: nextActions });
  };

  const addAction = (action: DeskPackAction) => {
    if (replaceId) {
      commit(
        actions.map((a) =>
          a.id === replaceId
            ? {
                ...a,
                actionId: action.id,
                params: defaultParamsForAction(action),
              }
            : a,
        ),
      );
      setEditingId(replaceId);
      setReplaceId(null);
      setPicking(false);
      return;
    }
    const row: ConsoleCueAction = {
      id: createId(),
      actionId: action.id,
      params: defaultParamsForAction(action),
    };
    commit([...actions, row]);
    setPicking(false);
    setEditingId(row.id);
  };

  const move = (id: string, dir: -1 | 1) => {
    const idx = actions.findIndex((a) => a.id === id);
    if (idx < 0) return;
    const j = idx + dir;
    if (j < 0 || j >= actions.length) return;
    const next = [...actions];
    const tmp = next[idx]!;
    next[idx] = next[j]!;
    next[j] = tmp;
    commit(next);
  };

  const oscPreview = useMemo(() => {
    const lines: string[] = [];
    for (const row of actions) {
      const msgs = encodeDeskPackAction(pack, row.actionId, row.params);
      if (!msgs) {
        lines.push(`# unknown ${row.actionId}`);
        continue;
      }
      for (const m of msgs) lines.push(formatOscMessagePreview(m));
    }
    return lines;
  }, [actions, pack]);

  return (
    <div className="console-inspector" data-testid="console-cue-inspector">
      <div className="console-inspector-head">
        <span className="console-inspector-title">Console</span>
        {chipSummary ? (
          <span className="console-summary" title={chipSummary}>
            {chipSummary}
          </span>
        ) : (
          <span className="console-summary muted">No actions</span>
        )}
      </div>
      <p className="console-inspector-hint">
        Actions fire in order at cue time ({pack.firmwareHint}).
      </p>

      <ol className="console-action-list">
        {actions.map((row, i) => {
          const editing = editingId === row.id;
          const action = pack.actions.find((a) => a.id === row.actionId);
          return (
            <li key={row.id} className="console-action-row">
              <div className="console-action-main">
                <span className="console-action-idx">{i + 1}.</span>
                <span className="console-action-label">
                  {summarizeConsoleAction(pack, row)}
                </span>
                <div className="console-action-tools">
                  <button
                    type="button"
                    title="Edit"
                    disabled={disabled}
                    onClick={() =>
                      setEditingId(editing ? null : row.id)
                    }
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    title="Move up"
                    disabled={disabled || i === 0}
                    onClick={() => move(row.id, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    title="Move down"
                    disabled={disabled || i === actions.length - 1}
                    onClick={() => move(row.id, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    title="Remove"
                    disabled={disabled}
                    onClick={() =>
                      commit(actions.filter((a) => a.id !== row.id))
                    }
                  >
                    ×
                  </button>
                </div>
              </div>
              {editing && action ? (
                <div className="console-action-edit">
                  <div className="console-params">
                    {action.params.map((p) => (
                      <ParamEditor
                        key={p.id}
                        param={p}
                        disabled={disabled}
                        value={row.params[p.id] ?? p.default}
                        onChange={(v) => {
                          commit(
                            actions.map((a) =>
                              a.id === row.id
                                ? {
                                    ...a,
                                    params: { ...a.params, [p.id]: v },
                                  }
                                : a,
                            ),
                          );
                        }}
                      />
                    ))}
                    {action.params.length === 0 ? (
                      <span className="hint">No parameters</span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setReplaceId(row.id);
                      setEditingId(null);
                      setPicking(true);
                    }}
                  >
                    Change action…
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {picking ? (
        <ActionPicker
          pack={pack}
          disabled={disabled}
          onPick={addAction}
          onCancel={() => {
            setPicking(false);
            setReplaceId(null);
          }}
        />
      ) : (
        <button
          type="button"
          className="console-add"
          disabled={disabled}
          data-testid="console-add-action"
          onClick={() => {
            setReplaceId(null);
            setPicking(true);
          }}
        >
          + Add action
        </button>
      )}

      <button
        type="button"
        className="console-advanced-toggle"
        aria-expanded={advancedOpen}
        onClick={() => setAdvancedOpen((v) => !v)}
      >
        {advancedOpen ? "Hide" : "Show"} Advanced OSC
      </button>
      {advancedOpen ? (
        <pre className="console-osc-preview" data-testid="console-osc-preview">
          {oscPreview.length ? oscPreview.join("\n") : "(no messages)"}
        </pre>
      ) : null}

      {/* Keep summary string available for tests / a11y */}
      <span className="sr-only">{summary}</span>
    </div>
  );
}
