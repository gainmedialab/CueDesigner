import {
  formatTimecode,
  setlistSlots,
  setlistStats,
  setlistsReferencingSong,
  type FrameRateLabel,
  type Project,
  type Song,
} from "@cuedesigner/core";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from "react";

export interface SetlistPanelProps {
  doc: Project;
  fps: FrameRateLabel;
  /** Show Mode: structure is locked; recalling a setlist / switching still works. */
  locked: boolean;
  /** Live TC following state: auto = song follows timecode, held = paused. */
  tcFollow?: "auto" | "held" | null;
  onClose: () => void;
  onSwitchSong: (songId: string, itemId?: string) => void;
  onMoveItem: (itemId: string, toIndex: number) => void;
  onRemoveItem: (itemId: string) => void;
  onAddToSetlist: (songId: string) => void;
  onNewSong: () => void;
  onDeleteSong: (songId: string) => void;
  onRecallSetlist: (setlistId: string) => void;
  onNewSetlist: (name: string) => void;
  onSaveOrderAs: (name: string) => void;
  onDuplicateSetlist: (setlistId: string) => void;
  onRenameSetlist: (setlistId: string, name: string) => void;
  onDeleteSetlist: (setlistId: string) => void;
}

type PanelTab = "setlist" | "songs";
type ManagerForm =
  | { kind: "new"; name: string }
  | { kind: "saveAs"; name: string }
  | { kind: "rename"; id: string; name: string }
  | null;

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "--:--";
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatTotal(sec: number): string {
  if (sec <= 0) return "0 min";
  const mins = Math.round(sec / 60);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, "0")} min`;
}

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

function songMeta(song: Song): string {
  return `${formatDuration(song.media?.durationSec ?? 0)} · ${plural(song.cues.length, "cue")}`;
}

export default function SetlistPanel(props: SetlistPanelProps) {
  const { doc, fps, locked } = props;
  const [tab, setTab] = useState<PanelTab>("setlist");
  const [managerOpen, setManagerOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [form, setForm] = useState<ManagerForm>(null);
  const [filter, setFilter] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);

  const active = doc.setlists.find((l) => l.id === doc.activeSetlistId) ?? doc.setlists[0]!;
  const slots = useMemo(() => setlistSlots(doc), [doc]);
  const stats = useMemo(() => setlistStats(doc), [doc]);
  const activeItemKey = useMemo(() => {
    if (doc.activeItemId && slots.some((s) => s.item.itemId === doc.activeItemId)) {
      return doc.activeItemId;
    }
    return slots.find((s) => s.song.id === doc.activeSongId)?.item.itemId ?? null;
  }, [doc.activeItemId, doc.activeSongId, slots]);

  const activeIndex = slots.findIndex((s) => s.item.itemId === activeItemKey);

  useEffect(() => {
    if (!managerOpen && !addMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = headerRef.current;
      if (root && e.target instanceof Node && root.contains(e.target)) return;
      setManagerOpen(false);
      setAddMenuOpen(false);
      setForm(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setManagerOpen(false);
      setAddMenuOpen(false);
      setForm(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [managerOpen, addMenuOpen]);

  const lockHint = locked ? "Locked in Show Mode — switch to Edit Mode to change the setlist." : undefined;

  const clearDrag = () => {
    setDragId(null);
    setDropIndex(null);
  };

  const onRowDragOver = (e: DragEvent<HTMLLIElement>, index: number) => {
    if (!dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const rect = e.currentTarget.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    setDropIndex(after ? index + 1 : index);
  };

  const commitDrop = () => {
    if (dragId == null || dropIndex == null) return clearDrag();
    const from = slots.findIndex((s) => s.item.itemId === dragId);
    if (from >= 0) {
      const to = dropIndex > from ? dropIndex - 1 : dropIndex;
      if (to !== from) props.onMoveItem(dragId, to);
    }
    clearDrag();
  };

  const onRowKeyDown = (e: KeyboardEvent<HTMLLIElement>, itemId: string, index: number) => {
    if (e.target !== e.currentTarget) return;
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      props.onMoveItem(itemId, index + (e.key === "ArrowUp" ? -1 : 1));
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      props.onRemoveItem(itemId);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const slot = slots[index];
      if (slot) props.onSwitchSong(slot.song.id, slot.item.itemId);
    }
  };

  const submitForm = () => {
    if (!form) return;
    const name = form.name.trim();
    if (!name) return;
    if (form.kind === "new") props.onNewSetlist(name);
    else if (form.kind === "saveAs") props.onSaveOrderAs(name);
    else props.onRenameSetlist(form.id, name);
    setForm(null);
    if (form.kind !== "rename") setManagerOpen(false);
  };

  const poolSongs = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return doc.songs.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.media?.name ?? "").toLowerCase().includes(q),
    );
  }, [doc.songs, filter]);

  const inActive = (songId: string) =>
    active.items.some((it) => it.songId === songId);

  return (
    <aside
      className="panel setlist-panel"
      data-testid="setlist-panel"
      aria-label="Setlist"
    >
      <div className="setlist-head" ref={headerRef}>
        <div className="setlist-head-row">
          <h2 className="setlist-title">Setlist</h2>
          <button
            type="button"
            className="setlist-name-btn"
            aria-haspopup="menu"
            aria-expanded={managerOpen}
            data-testid="setlist-manager-toggle"
            title="Named setlists — recall, duplicate, rename, delete"
            onClick={() => {
              setManagerOpen((v) => !v);
              setAddMenuOpen(false);
              setForm(null);
            }}
          >
            <span className="setlist-name-text">{active.name}</span>
            <span className="file-menu-caret" aria-hidden>
              ▾
            </span>
          </button>
          <button
            type="button"
            className="setlist-add-btn"
            data-testid="setlist-add-song"
            aria-haspopup="menu"
            aria-expanded={addMenuOpen}
            disabled={locked}
            title={lockHint ?? "Add a song to this setlist"}
            onClick={() => {
              setAddMenuOpen((v) => !v);
              setManagerOpen(false);
              setForm(null);
            }}
          >
            + Add Song
          </button>
          <button
            type="button"
            className="setlist-close"
            aria-label="Close setlist panel"
            title="Close"
            data-testid="setlist-close"
            onClick={props.onClose}
          >
            ×
          </button>
        </div>

        {managerOpen ? (
          <div className="setlist-popover" role="menu" data-testid="setlist-manager">
            <ul className="setlist-manager-list">
              {doc.setlists.map((list) => {
                const isActive = list.id === doc.activeSetlistId;
                const st = setlistStats(doc, list.id);
                const renaming = form?.kind === "rename" && form.id === list.id;
                return (
                  <li
                    key={list.id}
                    className={`setlist-manager-row${isActive ? " active" : ""}`}
                    data-testid="setlist-manager-row"
                  >
                    {renaming ? (
                      <form
                        className="setlist-inline-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          submitForm();
                        }}
                      >
                        <input
                          autoFocus
                          aria-label="Setlist name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                        />
                        <button type="submit" className="primary">
                          OK
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={isActive}
                          className="setlist-manager-recall"
                          title={isActive ? "Active setlist" : `Recall “${list.name}”`}
                          onClick={() => {
                            props.onRecallSetlist(list.id);
                            setManagerOpen(false);
                          }}
                        >
                          <span className="setlist-manager-check" aria-hidden>
                            {isActive ? "●" : ""}
                          </span>
                          <span className="setlist-manager-text">
                            <span className="setlist-manager-name">{list.name}</span>
                            <span className="setlist-manager-meta">
                              {plural(st.songCount, "song")} · {formatTotal(st.durationSec)}
                            </span>
                          </span>
                          {isActive ? <span className="setlist-badge">Active</span> : null}
                        </button>
                        <span className="setlist-manager-actions">
                          <button
                            type="button"
                            disabled={locked}
                            title={lockHint ?? "Duplicate this setlist"}
                            onClick={() => props.onDuplicateSetlist(list.id)}
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            disabled={locked}
                            title={lockHint ?? "Rename this setlist"}
                            onClick={() => setForm({ kind: "rename", id: list.id, name: list.name })}
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            className="danger"
                            disabled={locked || doc.setlists.length <= 1}
                            title={
                              doc.setlists.length <= 1
                                ? "A project keeps at least one setlist"
                                : (lockHint ?? "Delete this setlist (songs stay in the project)")
                            }
                            onClick={() => props.onDeleteSetlist(list.id)}
                          >
                            Delete
                          </button>
                        </span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
            {form && form.kind !== "rename" ? (
              <form
                className="setlist-inline-form setlist-create-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitForm();
                }}
              >
                <input
                  autoFocus
                  aria-label={form.kind === "new" ? "New setlist name" : "Save current order as"}
                  placeholder={form.kind === "new" ? "New setlist name" : "Name for this order"}
                  data-testid="setlist-name-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <button type="submit" className="primary" data-testid="setlist-name-ok">
                  {form.kind === "new" ? "Create" : "Save"}
                </button>
                <button type="button" onClick={() => setForm(null)}>
                  Cancel
                </button>
              </form>
            ) : (
              <div className="setlist-manager-footer">
                <button
                  type="button"
                  disabled={locked}
                  title={lockHint}
                  data-testid="setlist-new"
                  onClick={() =>
                    setForm({ kind: "new", name: `Setlist ${doc.setlists.length + 1}` })
                  }
                >
                  + New Setlist…
                </button>
                <button
                  type="button"
                  disabled={locked}
                  title={lockHint ?? "Fork the current running order into a new named setlist"}
                  data-testid="setlist-save-as"
                  onClick={() =>
                    setForm({ kind: "saveAs", name: `${active.name} copy` })
                  }
                >
                  Save Current Order As…
                </button>
              </div>
            )}
            <p className="setlist-manager-note">
              Setlists share the songs in this .socd project — removing a song from a
              setlist keeps its cues.
            </p>
          </div>
        ) : null}

        {addMenuOpen ? (
          <div className="setlist-popover setlist-add-menu" role="menu" data-testid="setlist-add-menu">
            <button
              type="button"
              role="menuitem"
              className="setlist-add-new"
              onClick={() => {
                setAddMenuOpen(false);
                props.onNewSong();
              }}
            >
              + New song
            </button>
            <p className="setlist-add-label">From project songs</p>
            <ul className="setlist-add-list">
              {doc.songs.map((song) => {
                const already = inActive(song.id);
                return (
                  <li key={song.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAddMenuOpen(false);
                        props.onAddToSetlist(song.id);
                      }}
                    >
                      <span className="setlist-add-name">{song.name}</span>
                      <span className="setlist-add-hint">
                        {already ? "add again (reprise)" : songMeta(song)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="setlist-tabs" role="tablist" aria-label="Setlist views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "setlist"}
          className={tab === "setlist" ? "active" : ""}
          data-testid="setlist-tab-setlist"
          onClick={() => setTab("setlist")}
        >
          Setlist ({active.name})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "songs"}
          className={tab === "songs" ? "active" : ""}
          data-testid="setlist-tab-songs"
          onClick={() => setTab("songs")}
        >
          All Songs ({doc.songs.length})
        </button>
      </div>

      {tab === "setlist" ? (
        <>
          {slots.length === 0 ? (
            <p className="setlist-empty" data-testid="setlist-empty">
              This setlist is empty. Use “+ Add Song” to add songs from the project.
            </p>
          ) : (
            <ol
              className="setlist-list"
              data-testid="setlist-list"
              onDragOver={(e) => {
                if (dragId) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                commitDrop();
              }}
            >
              {slots.map((slot, index) => {
                const isActive = slot.item.itemId === activeItemKey;
                const isPlayed = locked && activeIndex >= 0 && index < activeIndex;
                const showLineBefore = dragId != null && dropIndex === index;
                const showLineAfter =
                  dragId != null && dropIndex === slots.length && index === slots.length - 1;
                return (
                  <li
                    key={slot.item.itemId}
                    className={`setlist-row${isActive ? " active" : ""}${isPlayed ? " played" : ""}${
                      dragId === slot.item.itemId ? " dragging" : ""
                    }${showLineBefore ? " drop-before" : ""}${showLineAfter ? " drop-after" : ""}`}
                    data-testid="setlist-row"
                    data-song-id={slot.song.id}
                    data-item-id={slot.item.itemId}
                    aria-current={isActive ? "true" : undefined}
                    tabIndex={0}
                    draggable={!locked}
                    onDragStart={(e) => {
                      if (locked) return;
                      setDragId(slot.item.itemId);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", slot.item.itemId);
                    }}
                    onDragOver={(e) => onRowDragOver(e, index)}
                    onDragEnd={clearDrag}
                    onKeyDown={(e) => onRowKeyDown(e, slot.item.itemId, index)}
                    onClick={() => props.onSwitchSong(slot.song.id, slot.item.itemId)}
                    title={
                      locked
                        ? "Click to switch song"
                        : "Click to switch · drag to reorder · Alt+↑/↓ to move · Delete to remove from setlist"
                    }
                  >
                    <span className="setlist-grip" aria-hidden>
                      ⠿
                    </span>
                    <span className="setlist-slot">{String(index + 1).padStart(2, "0")}</span>
                    {isActive && props.tcFollow ? (
                      <span
                        className={`setlist-tc-live${props.tcFollow === "held" ? " held" : ""}`}
                        data-testid="setlist-tc-live"
                        title={
                          props.tcFollow === "held"
                            ? "TC auto-select held on this song"
                            : "Following incoming timecode"
                        }
                      >
                        {props.tcFollow === "held" ? "HOLD" : "TC"}
                      </span>
                    ) : null}
                    <span className="setlist-row-main">
                      <span className="setlist-row-title">{slot.song.name}</span>
                      <span className="setlist-row-meta">
                        {formatTimecode(slot.tcStartSec, fps)} · {songMeta(slot.song)}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="setlist-row-remove"
                      aria-label={`Remove ${slot.song.name} from setlist`}
                      title={lockHint ?? "Remove from this setlist only — to delete the song from the project use the All Songs tab"}
                      disabled={locked}
                      data-testid="setlist-remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onRemoveItem(slot.item.itemId);
                      }}
                    >
                      ×
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="setlist-foot" data-testid="setlist-foot">
            {plural(stats.songCount, "song")} · {formatTotal(stats.durationSec)} ·{" "}
            {plural(stats.cueCount, "cue")}
          </div>
          <p className="setlist-hint" data-testid="setlist-delete-hint">
            × removes a song from this setlist only. To delete a song from the
            project,{" "}
            <button
              type="button"
              className="setlist-link"
              data-testid="setlist-goto-all-songs"
              onClick={() => setTab("songs")}
            >
              open All Songs
            </button>
            .
          </p>
        </>
      ) : (
        <>
          <div className="setlist-pool-tools">
            <input
              type="text"
              className="setlist-filter"
              placeholder="Filter songs…"
              aria-label="Filter songs"
              data-testid="setlist-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <button
              type="button"
              disabled={locked}
              title={lockHint ?? "Create a new song in this project"}
              data-testid="setlist-new-song"
              onClick={props.onNewSong}
            >
              + New Song
            </button>
          </div>
          <ul className="setlist-pool" data-testid="setlist-pool">
            {poolSongs.length === 0 ? (
              <li className="setlist-empty">No songs match.</li>
            ) : null}
            {poolSongs.map((song) => {
              const lists = setlistsReferencingSong(doc, song.id);
              const member = inActive(song.id);
              const isActive = song.id === doc.activeSongId;
              return (
                <li
                  key={song.id}
                  className={`setlist-pool-row${isActive ? " active" : ""}`}
                  data-testid="setlist-pool-row"
                  data-song-id={song.id}
                >
                  <button
                    type="button"
                    className="setlist-pool-main"
                    title="Open this song"
                    onClick={() => props.onSwitchSong(song.id)}
                  >
                    <span className="setlist-row-title">{song.name}</span>
                    <span className="setlist-row-file">{song.media?.name ?? "No audio"}</span>
                    <span className="setlist-row-meta">
                      {songMeta(song)} · TC {formatTimecode(song.timecode.tcStartSec, fps)}
                    </span>
                  </button>
                  <span className="setlist-tags">
                    {lists.map((l) => (
                      <span
                        key={l.id}
                        className={`setlist-tag${l.id === active.id ? " active" : ""}`}
                      >
                        {l.name}
                      </span>
                    ))}
                    {!member ? <span className="setlist-tag muted">Not in active set</span> : null}
                  </span>
                  <span className="setlist-pool-actions">
                    {!member ? (
                      <button
                        type="button"
                        disabled={locked}
                        title={lockHint ?? `Add to ${active.name}`}
                        data-testid="setlist-pool-add"
                        onClick={() => props.onAddToSetlist(song.id)}
                      >
                        + Add to {active.name}
                      </button>
                    ) : null}
                    {confirmDeleteId === song.id ? (
                      <span
                        className="setlist-delete-confirm"
                        role="alertdialog"
                        aria-label={`Delete ${song.name} from project`}
                        data-testid="setlist-pool-delete-confirm"
                      >
                        <span className="setlist-delete-confirm-text">
                          Delete “{song.name}”
                          {song.cues.length > 0
                            ? ` and its ${plural(song.cues.length, "cue")}`
                            : ""}{" "}
                          from the project? Audio stays in the Media folder.
                        </span>
                        <button
                          type="button"
                          className="danger"
                          data-testid="setlist-pool-delete-yes"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            props.onDeleteSong(song.id);
                          }}
                        >
                          Delete from project
                        </button>
                        <button
                          type="button"
                          data-testid="setlist-pool-delete-cancel"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="danger"
                        disabled={locked || doc.songs.length <= 1}
                        title={
                          doc.songs.length <= 1
                            ? "A project needs at least one song"
                            : (lockHint ?? "Delete this song and its cues from the project")
                        }
                        data-testid="setlist-pool-delete"
                        onClick={() => setConfirmDeleteId(song.id)}
                      >
                        Delete from project…
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="setlist-foot">
            {plural(doc.songs.length, "song")} in this project ·{" "}
            {plural(doc.setlists.length, "setlist")}
          </div>
          <p className="setlist-hint">
            Delete removes a song from the whole project, including every setlist.
          </p>
        </>
      )}
    </aside>
  );
}
