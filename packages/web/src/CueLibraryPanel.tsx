/**
 * Personal cue library panel — browse/search templates; insert at playhead
 * or apply console actions onto the selected cue.
 */
import {
  searchCueLibrary,
  summarizeLibraryEntry,
  type CueLibraryEntry,
} from "@cuedesigner/core";
import { useMemo, useState } from "react";

export type CueLibraryPanelProps = {
  open: boolean;
  /** When true, render as a right-rail tab body (not a floating dialog). */
  embedded?: boolean;
  entries: CueLibraryEntry[];
  /** True when a single cue is selected (apply target). */
  hasSelectedCue: boolean;
  editsLocked?: boolean;
  onClose: () => void;
  onInsertAtPlayhead: (entry: CueLibraryEntry) => void;
  onApplyToSelected: (
    entry: CueLibraryEntry,
    mode: "actions" | "template",
  ) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
};

export function CueLibraryPanel({
  open,
  embedded = false,
  entries,
  hasSelectedCue,
  editsLocked,
  onClose,
  onInsertAtPlayhead,
  onApplyToSelected,
  onDelete,
  onRename,
}: CueLibraryPanelProps) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const hits = useMemo(
    () => searchCueLibrary(entries, query),
    [entries, query],
  );

  const selected =
    hits.find((e) => e.id === selectedId) ??
    entries.find((e) => e.id === selectedId) ??
    null;

  if (!open) return null;

  const commitRename = () => {
    if (!renamingId) return;
    const name = renameDraft.trim();
    if (name) onRename(renamingId, name);
    setRenamingId(null);
    setRenameDraft("");
  };

  return (
    <div
      className={`cue-library-panel${embedded ? " embedded" : ""}`}
      role={embedded ? "region" : "dialog"}
      aria-label="Cue library"
      data-testid="cue-library-panel"
    >
      <div className="cue-library-header">
        <div className="cue-library-title">Cue library</div>
        {!embedded ? (
          <button
            type="button"
            className="cue-library-close"
            title="Close"
            aria-label="Close cue library"
            onClick={onClose}
          >
            Done
          </button>
        ) : null}
      </div>
      <p className="cue-library-blurb">
        Personal templates (this device). Save from a selected cue; insert at
        playhead or replace console actions on the selection.
      </p>
      <input
        type="search"
        className="cue-library-search"
        placeholder="Search name, label, snap…"
        value={query}
        aria-label="Search cue library"
        data-testid="cue-library-search"
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="cue-library-meta" aria-live="polite">
        {hits.length} template{hits.length === 1 ? "" : "s"}
        {query.trim() ? ` · “${query.trim()}”` : ""}
      </div>
      <ul className="cue-library-list" data-testid="cue-library-list">
        {hits.length === 0 ? (
          <li className="cue-library-empty">
            {entries.length === 0
              ? "Empty — select a cue and Save to library…"
              : "No templates match"}
          </li>
        ) : (
          hits.map((entry) => {
            const active = selectedId === entry.id;
            const renaming = renamingId === entry.id;
            return (
              <li
                key={entry.id}
                className={`cue-library-row${active ? " active" : ""}`}
              >
                {renaming ? (
                  <form
                    className="cue-library-rename"
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitRename();
                    }}
                  >
                    <input
                      type="text"
                      value={renameDraft}
                      autoFocus
                      aria-label="Rename template"
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          setRenamingId(null);
                          setRenameDraft("");
                        }
                      }}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    className="cue-library-select"
                    onClick={() => setSelectedId(entry.id)}
                  >
                    <span className="cue-library-name">{entry.name}</span>
                    <span className="cue-library-summary">
                      {summarizeLibraryEntry(entry)}
                      {entry.label !== entry.name
                        ? ` · ${entry.label}`
                        : ""}
                    </span>
                  </button>
                )}
              </li>
            );
          })
        )}
      </ul>
      {selected ? (
        <div className="cue-library-actions" data-testid="cue-library-actions">
          <button
            type="button"
            disabled={editsLocked}
            title={
              editsLocked
                ? "Show Mode blocks edits"
                : "Create a new cue at the playhead from this template"
            }
            data-testid="cue-library-insert"
            onClick={() => onInsertAtPlayhead(selected)}
          >
            Insert at playhead
          </button>
          <button
            type="button"
            disabled={editsLocked || !hasSelectedCue}
            title={
              !hasSelectedCue
                ? "Select one cue to replace its console actions"
                : editsLocked
                  ? "Show Mode blocks edits"
                  : "Replace console actions on the selected cue"
            }
            data-testid="cue-library-apply-actions"
            onClick={() => onApplyToSelected(selected, "actions")}
          >
            Apply actions
          </button>
          <button
            type="button"
            disabled={editsLocked || !hasSelectedCue}
            title={
              !hasSelectedCue
                ? "Select one cue to apply the full template"
                : "Replace label, note, fields, and console actions"
            }
            data-testid="cue-library-apply-template"
            onClick={() => onApplyToSelected(selected, "template")}
          >
            Apply all
          </button>
          <button
            type="button"
            className="cue-library-secondary"
            disabled={editsLocked}
            onClick={() => {
              setRenamingId(selected.id);
              setRenameDraft(selected.name);
            }}
          >
            Rename
          </button>
          <button
            type="button"
            className="cue-library-danger"
            disabled={editsLocked}
            title="Remove from this device’s library"
            data-testid="cue-library-delete"
            onClick={() => {
              onDelete(selected.id);
              if (selectedId === selected.id) setSelectedId(null);
            }}
          >
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}
