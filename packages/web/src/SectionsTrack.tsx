import {
  createId,
  createSection,
  deleteSection,
  nextSectionColor,
  nextSectionName,
  timeToLanePercent,
  updateSection,
  type Section,
} from "@cuedesigner/core";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

function isDeleteKey(key: string, code: string): boolean {
  return key === "Backspace" || key === "Delete" || code === "Backspace" || code === "Delete";
}

/** Match App.tsx / TempoTrack: block only real text entry, not focused buttons. */
function isTextEntryTarget(el: EventTarget | null): boolean {
  const fromEvent = el instanceof Element ? el : null;
  const active =
    document.activeElement instanceof Element ? document.activeElement : null;
  for (const start of [fromEvent, active]) {
    if (!start) continue;
    const target = start.closest(
      "input, textarea, select, [contenteditable=true]",
    );
    if (!target) continue;
    if (target instanceof HTMLTextAreaElement) {
      if (!target.disabled && !target.readOnly) return true;
      continue;
    }
    if (target instanceof HTMLSelectElement) {
      if (!target.disabled) return true;
      continue;
    }
    if (target instanceof HTMLInputElement) {
      const type = (target.type || "text").toLowerCase();
      const textLike =
        type === "text" ||
        type === "search" ||
        type === "email" ||
        type === "url" ||
        type === "tel" ||
        type === "password" ||
        type === "number";
      if (textLike && !target.disabled && !target.readOnly) return true;
      continue;
    }
    return true;
  }
  return false;
}

type DragKind = "create" | "move" | "resize-start" | "resize-end";

interface DragState {
  kind: DragKind;
  sectionId: string | null;
  originT: number;
  startTStart: number;
  startTEnd: number;
}

export interface SectionsTrackProps {
  sections: Section[];
  durationSec: number;
  playheadSec: number;
  editsLocked: boolean;
  showModeBanner: string;
  selectedSectionId: string | null;
  onSelectSection: (id: string | null) => void;
  onChangeSections: (sections: Section[]) => void;
  allowEdit: () => boolean;
  snapTime: (tAbs: number) => number;
  formatPlayheadTime: (tAbs: number) => string;
  onStatus?: (message: string) => void;
  onSeekSection?: (section: Section) => void;
}

/**
 * Cubase Arrangement-style Sections lane: draw named ranges under the ruler
 * (same family as Tempo track).
 */
export function SectionsTrack({
  sections,
  durationSec,
  playheadSec,
  editsLocked,
  showModeBanner,
  selectedSectionId,
  onSelectSection,
  onChangeSections,
  allowEdit,
  snapTime,
  formatPlayheadTime,
  onStatus,
  onSeekSection,
}: SectionsTrackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [draftSpan, setDraftSpan] = useState<{
    tStart: number;
    tEnd: number;
  } | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const duration = Math.max(0.001, durationSec);

  const clientToTime = useCallback(
    (clientX: number): number | null => {
      const el = laneRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (!(rect.width > 0)) return null;
      const xPct = ((clientX - rect.left) / rect.width) * 100;
      return Math.max(0, Math.min(duration, (xPct / 100) * duration));
    },
    [duration],
  );

  const commitRename = useCallback(() => {
    if (!renameId) return;
    const name = renameDraft.trim() || "Section";
    onChangeSections(updateSection(sections, renameId, { name }));
    setRenameId(null);
    setRenameDraft("");
    onStatus?.(`Section renamed · ${name}`);
  }, [renameId, renameDraft, sections, onChangeSections, onStatus]);

  const onLanePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (editsLocked) return;
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".sections-track-block")) return;
    if (!allowEdit()) return;
    const t = clientToTime(e.clientX);
    if (t == null) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectSection(null);
    const origin = snapTime(t);
    setDrag({
      kind: "create",
      sectionId: null,
      originT: origin,
      startTStart: origin,
      startTEnd: origin,
    });
    setDraftSpan({ tStart: origin, tEnd: origin });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onLanePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const tRaw = clientToTime(e.clientX);
    if (tRaw == null) return;
    const t = snapTime(tRaw);
    if (drag.kind === "create") {
      const tStart = Math.min(drag.originT, t);
      const tEnd = Math.max(drag.originT, t);
      setDraftSpan({ tStart, tEnd });
      return;
    }
    const section = sections.find((s) => s.id === drag.sectionId);
    if (!section) return;
    if (drag.kind === "move") {
      const delta = t - drag.originT;
      const span = drag.startTEnd - drag.startTStart;
      let tStart = Math.max(0, drag.startTStart + delta);
      let tEnd = tStart + span;
      if (tEnd > duration) {
        tEnd = duration;
        tStart = Math.max(0, tEnd - span);
      }
      onChangeSections(
        updateSection(sections, section.id, { tStart, tEnd }),
      );
      return;
    }
    if (drag.kind === "resize-start") {
      onChangeSections(
        updateSection(sections, section.id, {
          tStart: Math.min(t, drag.startTEnd - 0.05),
          tEnd: drag.startTEnd,
        }),
      );
      return;
    }
    if (drag.kind === "resize-end") {
      onChangeSections(
        updateSection(sections, section.id, {
          tStart: drag.startTStart,
          tEnd: Math.max(t, drag.startTStart + 0.05),
        }),
      );
    }
  };

  const onLanePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    if (drag.kind === "create" && draftSpan) {
      const span = createSection({
        id: createId(),
        name: nextSectionName(sections),
        tStart: draftSpan.tStart,
        tEnd: draftSpan.tEnd,
        color: nextSectionColor(sections),
      });
      // Ignore tiny accidental clicks without drag — still create min span
      onChangeSections([...sections, span]);
      onSelectSection(span.id);
      onStatus?.(
        `${span.name} · ${formatPlayheadTime(span.tStart)} → ${formatPlayheadTime(span.tEnd)}`,
      );
    }
    setDrag(null);
    setDraftSpan(null);
  };

  const startBlockDrag = (
    e: ReactPointerEvent<HTMLElement>,
    section: Section,
    kind: Exclude<DragKind, "create">,
  ) => {
    if (editsLocked) return;
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectSection(section.id);
    if (!allowEdit()) return;
    const t = clientToTime(e.clientX);
    if (t == null) return;
    setDrag({
      kind,
      sectionId: section.id,
      originT: snapTime(t),
      startTStart: section.tStart,
      startTEnd: section.tEnd,
    });
    const lane = laneRef.current;
    lane?.setPointerCapture(e.pointerId);
  };

  const removeSelected = () => {
    if (editsLocked || !selectedSectionId) return;
    if (!allowEdit()) return;
    const name =
      sections.find((s) => s.id === selectedSectionId)?.name ?? "Section";
    onChangeSections(deleteSection(sections, selectedSectionId));
    onSelectSection(null);
    onStatus?.(`Removed ${name}`);
  };

  const addAtPlayhead = () => {
    if (editsLocked) return;
    if (!allowEdit()) return;
    const tStart = snapTime(playheadSec);
    const tEnd = Math.min(duration, tStart + Math.max(2, duration * 0.05));
    const span = createSection({
      id: createId(),
      name: nextSectionName(sections),
      tStart,
      tEnd,
      color: nextSectionColor(sections),
    });
    onChangeSections([...sections, span]);
    onSelectSection(span.id);
    onStatus?.(
      `${span.name} at playhead · ${formatPlayheadTime(span.tStart)}`,
    );
  };

  const selectedSection =
    selectedSectionId != null
      ? sections.find((s) => s.id === selectedSectionId)
      : undefined;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !selectedSectionId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDeleteKey(e.key, e.code)) return;
      if (editsLocked) return;
      if (isTextEntryTarget(e.target)) return;
      const active = document.activeElement;
      if (
        active instanceof Node &&
        active !== document.body &&
        !root.contains(active)
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      removeSelected();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- removeSelected closes over latest
  }, [selectedSectionId, editsLocked, sections, allowEdit]);

  const draftLeft =
    draftSpan != null ? timeToLanePercent(draftSpan.tStart, duration) : 0;
  const draftWidth =
    draftSpan != null
      ? Math.max(
          0.15,
          timeToLanePercent(draftSpan.tEnd, duration) -
            timeToLanePercent(draftSpan.tStart, duration),
        )
      : 0;

  return (
    <div
      ref={rootRef}
      className={`sections-track${editsLocked ? " locked" : ""}`}
      data-testid="sections-track"
      aria-label="Sections track"
    >
      <div className="sections-track-label">
        <div className="sections-track-label-top">
          <span className="sections-track-title">Sections</span>
          <span className="sections-track-meta" title="Named song ranges">
            {sections.length === 0 ? "draw" : `${sections.length}`}
          </span>
        </div>
        <div className="sections-track-label-actions">
          <button
            type="button"
            className="sections-track-add-btn"
            disabled={editsLocked}
            title={
              editsLocked
                ? showModeBanner
                : "Add a section starting at the playhead"
            }
            onClick={addAtPlayhead}
          >
            +
          </button>
          {selectedSection ? (
            <input
              type="color"
              className="sections-track-color"
              data-testid="sections-track-color"
              value={selectedSection.color}
              disabled={editsLocked}
              title={
                editsLocked
                  ? showModeBanner
                  : `Color for ${selectedSection.name}`
              }
              aria-label={`Color for ${selectedSection.name}`}
              onChange={(e) => {
                if (editsLocked) return;
                if (!allowEdit()) return;
                onChangeSections(
                  updateSection(sections, selectedSection.id, {
                    color: e.target.value,
                  }),
                );
              }}
              onPointerDown={(e) => e.stopPropagation()}
            />
          ) : null}
          {selectedSectionId ? (
            <button
              type="button"
              className="sections-track-remove-btn"
              disabled={editsLocked}
              title={editsLocked ? showModeBanner : "Remove selected section"}
              onClick={removeSelected}
            >
              ×
            </button>
          ) : null}
        </div>
      </div>
      <div
        ref={laneRef}
        className="sections-track-lane"
        onPointerDown={onLanePointerDown}
        onPointerMove={onLanePointerMove}
        onPointerUp={onLanePointerUp}
        onPointerCancel={onLanePointerUp}
        title={
          editsLocked
            ? showModeBanner
            : "Drag to draw · drag block to move · edges to resize · double-click (or F2) to rename"
        }
      >
        {sections.map((section) => {
          const left = timeToLanePercent(section.tStart, duration);
          const width = Math.max(
            0.2,
            timeToLanePercent(section.tEnd, duration) - left,
          );
          const selected = selectedSectionId === section.id;
          const renaming = renameId === section.id;
          return (
            <div
              key={section.id}
              className={`sections-track-block${selected ? " selected" : ""}`}
              style={{
                left: `${left}%`,
                width: `${width}%`,
                ["--section-color" as string]: section.color,
              }}
              title={`${section.name} · ${formatPlayheadTime(section.tStart)} → ${formatPlayheadTime(section.tEnd)} · double-click to rename`}
              onPointerDown={(e) => {
                // Double-click renames — skip drag so the block does not jump.
                if (e.detail >= 2) {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectSection(section.id);
                  onSeekSection?.(section);
                  if (editsLocked) return;
                  if (!allowEdit()) return;
                  setRenameId(section.id);
                  setRenameDraft(section.name);
                  return;
                }
                startBlockDrag(e, section, "move");
              }}
              onDoubleClick={(e) => {
                // Handled on pointerdown (detail>=2); keep for accessibility.
                e.preventDefault();
                e.stopPropagation();
              }}
              onKeyDown={(e: ReactKeyboardEvent<HTMLDivElement>) => {
                if (e.key === "F2" || (e.key === "Enter" && selected)) {
                  e.preventDefault();
                  onSelectSection(section.id);
                  if (editsLocked) return;
                  if (!allowEdit()) return;
                  setRenameId(section.id);
                  setRenameDraft(section.name);
                  return;
                }
                if (!isDeleteKey(e.key, e.code)) return;
                e.preventDefault();
                onSelectSection(section.id);
                removeSelected();
              }}
              role="button"
              tabIndex={0}
              aria-label={`Section ${section.name}`}
            >
              <span
                className="sections-track-handle start"
                onPointerDown={(e) =>
                  startBlockDrag(e, section, "resize-start")
                }
              />
              {renaming ? (
                <input
                  className="sections-track-rename"
                  value={renameDraft}
                  autoFocus
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitRename();
                    }
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setRenameId(null);
                      setRenameDraft("");
                    }
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="sections-track-name">{section.name}</span>
              )}
              <span
                className="sections-track-handle end"
                onPointerDown={(e) => startBlockDrag(e, section, "resize-end")}
              />
            </div>
          );
        })}
        {draftSpan ? (
          <div
            className="sections-track-block drafting"
            style={{
              left: `${draftLeft}%`,
              width: `${draftWidth}%`,
              ["--section-color" as string]: nextSectionColor(sections),
            }}
            aria-hidden
          />
        ) : null}
      </div>
    </div>
  );
}
