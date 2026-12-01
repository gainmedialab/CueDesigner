/**
 * Cue inspector — ordered Wing (desk pack) console actions.
 * Searchable action picker + params; OSC path only under Advanced.
 */
import {
  createId,
  defaultParamsForAction,
  deriveCategoryChips,
  encodeDeskPackAction,
  findCategoryNode,
  formatOscMessagePreview,
  isConsoleNumericDraft,
  parseConsoleNumericParam,
  searchDeskPackActions,
  summarizeConsoleAction,
  summarizeCueConsole,
  type ConsoleCueAction,
  type CueConsole,
  type DeskPack,
  type DeskPackAction,
  type DeskPackCategory,
  type DeskPackCategoryNode,
  type DeskPackParamDef,
} from "@cuedesigner/core";
import { useMemo, useState } from "react";

type Props = {
  pack: DeskPack;
  value: CueConsole | undefined;
  disabled?: boolean;
  onChange: (next: CueConsole | undefined) => void;
};

function formatCommittedNumeric(value: string | number | boolean): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : "0";
}

/**
 * Int/float desk-pack params: text draft while editing (negatives + clear zero),
 * commit/parse on blur or Enter — matches BPM / inspector time draft pattern.
 */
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
          // Select-all so typing replaces a sticky leading 0.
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
    <NumericParamEditor
      param={param}
      value={value}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

function categoryLabel(
  tree: readonly DeskPackCategoryNode[],
  id: DeskPackCategory,
): string {
  return findCategoryNode(tree, id)?.label ?? id;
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
  /** Top-level chip (or "all"); may be a parent with children. */
  const [topCategory, setTopCategory] = useState<DeskPackCategory | "all">(
    "all",
  );
  /** Optional nested chip under the selected top category. */
  const [subCategory, setSubCategory] = useState<DeskPackCategory | "all">(
    "all",
  );

  const tree = useMemo(() => deriveCategoryChips(pack), [pack]);
  const topChips: { id: DeskPackCategory | "all"; label: string }[] = useMemo(
    () => [
      { id: "all", label: "All" },
      ...tree.map((n) => ({ id: n.id, label: n.label })),
    ],
    [tree],
  );
  const selectedTop =
    topCategory === "all" ? undefined : findCategoryNode(tree, topCategory);
  const subChips = selectedTop?.children ?? [];
  const filterCategory: DeskPackCategory | "all" =
    subCategory !== "all" ? subCategory : topCategory;

  const hits = useMemo(
    () => searchDeskPackActions(pack, query, filterCategory),
    [pack, query, filterCategory],
  );

  return (
    <div className="console-picker" data-testid="console-action-picker">
      <input
        type="search"
        className="console-picker-search"
        placeholder="Search snap… mute… send…"
        value={query}
        disabled={disabled}
        autoFocus
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="console-cat-row" role="group" aria-label="Action category">
        {topChips.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`console-cat-chip${topCategory === c.id ? " active" : ""}`}
            disabled={disabled}
            onClick={() => {
              setTopCategory(c.id);
              setSubCategory("all");
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
      {subChips.length > 0 ? (
        <div
          className="console-cat-row console-cat-row-sub"
          role="group"
          aria-label="Action subcategory"
        >
          <button
            type="button"
            className={`console-cat-chip${subCategory === "all" ? " active" : ""}`}
            disabled={disabled}
            onClick={() => setSubCategory("all")}
          >
            All {selectedTop?.label ?? ""}
          </button>
          {subChips.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`console-cat-chip${subCategory === c.id ? " active" : ""}`}
              disabled={disabled}
              onClick={() => setSubCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="console-picker-meta" aria-live="polite">
        {hits.length} action{hits.length === 1 ? "" : "s"}
        {filterCategory !== "all"
          ? ` · ${categoryLabel(tree, filterCategory)}`
          : ""}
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
                <span className="console-picker-cat">
                  {categoryLabel(tree, a.category)}
                </span>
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
        data-testid="console-advanced-toggle"
        onClick={() => setAdvancedOpen((v) => !v)}
      >
        Advanced OSC {advancedOpen ? "▴" : "▾"}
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
