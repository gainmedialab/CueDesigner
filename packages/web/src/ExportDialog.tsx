import {
  EXPORT_FORMATS,
  PYRO_ACK_LABEL,
  PYRO_PLANNING_FIELDS_NOTE,
  PYRO_SAFETY_COPY,
  EXPORT_SCOPES,
  buildExportPack,
  buildScopedExportPack,
  countScopedExportCues,
  exportScopeEntries,
  getActiveSetlist,
  sanitizeFilename,
  type ExportFormatId,
  type ExportScope,
  type Project,
  type ProjectView,
} from "@cuedesigner/core";
import { useEffect, useMemo, useState } from "react";
import { loadPyroExportAck, savePyroExportAck } from "./pyroSafetyPrefs";
import { buildZipBlob, downloadBlob } from "./zipDownload";

export interface ExportDialogProps {
  /** Active song as a flat view (single-song exports). */
  project: ProjectView;
  /** The whole document — needed for setlist / all-songs scopes. */
  doc: Project;
  open: boolean;
  onClose: () => void;
  onStatus: (message: string) => void;
}

const DEFAULT_FORMATS: ExportFormatId[] = [
  "magicq",
  "grandma3",
  "sfx-finale",
  "generic-csv",
];

export function ExportDialog({
  project,
  doc,
  open,
  onClose,
  onStatus,
}: ExportDialogProps) {
  const [selected, setSelected] = useState<Set<ExportFormatId>>(
    () => new Set(DEFAULT_FORMATS),
  );
  const [deptIds, setDeptIds] = useState<Set<string>>(() => new Set());
  const [perDepartment, setPerDepartment] = useState(false);
  const [scope, setScope] = useState<ExportScope>("song");
  const [sequencePoolStart, setSequencePoolStart] = useState(1);
  const [timecodePoolSlot, setTimecodePoolSlot] = useState(1);
  /** Session checkbox; seeded from per-user localStorage on open. */
  const [pyroAck, setPyroAck] = useState(() => loadPyroExportAck());
  const [pyroAckStored, setPyroAckStored] = useState(() => loadPyroExportAck());

  // Reset dept selection to all when opening / departments change
  useEffect(() => {
    if (!open) return;
    setDeptIds(new Set(project.departments.map((d) => d.id)));
    const stored = loadPyroExportAck();
    setPyroAckStored(stored);
    setPyroAck(stored);
    if (doc.ma3Binding) {
      setSequencePoolStart(doc.ma3Binding.sequencePoolStart);
      setTimecodePoolSlot(doc.ma3Binding.timecodePoolSlot);
    }
  }, [open, project.departments, doc.ma3Binding]);

  const activeDepts = useMemo(() => {
    if (deptIds.size === 0) return undefined;
    if (deptIds.size === project.departments.length) return undefined;
    return [...deptIds];
  }, [deptIds, project.departments.length]);

  const scopeStats = useMemo(
    () =>
      EXPORT_SCOPES.map((s) => ({
        ...s,
        songs: exportScopeEntries(doc, s.id).length,
        cues: countScopedExportCues(doc, s.id, activeDepts),
      })),
    [doc, activeDepts],
  );
  const cueCount = scopeStats.find((s) => s.id === scope)?.cues ?? 0;
  const multiSong = scope !== "song";
  const needsPyroAck = [...selected].some(
    (id) => EXPORT_FORMATS.find((f) => f.id === id)?.pyroSafety,
  );
  /** First pyro export: checkbox required until stored. Later: copy only. */
  const pyroAckRequired = needsPyroAck && !pyroAckStored;
  const pyroAckBlocksExport = pyroAckRequired && !pyroAck;

  if (!open) return null;

  const toggleFormat = (id: ExportFormatId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDept = (id: string) => {
    setDeptIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onExport = () => {
    if (selected.size === 0) {
      onStatus("Export: select at least one format.");
      return;
    }
    if (cueCount === 0) {
      onStatus("Export: no cues in the selected departments.");
      return;
    }
    if (pyroAckBlocksExport) {
      onStatus("Export: acknowledge pyro/SFX planning notice first.");
      return;
    }

    const exportOptions = {
      departmentIds: activeDepts,
      perDepartment,
      sequencePoolStart,
      timecodePoolSlot,
    };
    const files =
      scope === "song"
        ? buildExportPack(project, [...selected], exportOptions)
        : buildScopedExportPack(doc, scope, [...selected], exportOptions);

    if (files.length === 0) {
      onStatus("Export: nothing to download.");
      return;
    }

    if (needsPyroAck && pyroAck) {
      savePyroExportAck(true);
      setPyroAckStored(true);
    }

    // Browsers block rapid multi a.click() downloads — one file stays a single
    // download; two+ formats go in one ZIP so every selected format arrives.
    if (files.length === 1 && !multiSong) {
      const file = files[0]!;
      downloadBlob(
        file.filename,
        new Blob([file.content], { type: file.mimeType }),
      );
      onStatus(
        `Exported ${file.filename} (${cueCount} cue${cueCount === 1 ? "" : "s"}). Offline download — no network used.`,
      );
    } else {
      const scopeTag =
        scope === "setlist"
          ? `_${sanitizeFilename(getActiveSetlist(doc).name)}`
          : scope === "project"
            ? "_all_songs"
            : "";
      const zipName = `${sanitizeFilename(doc.name)}${scopeTag}_exports.zip`;
      const zip = buildZipBlob(
        files.map((f) => ({ filename: f.filename, content: f.content })),
      );
      downloadBlob(zipName, zip);
      onStatus(
        `Exported ${files.length} files in ${zipName} (${cueCount} cue${cueCount === 1 ? "" : "s"}). Offline download — no network used.`,
      );
    }
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal export-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-dialog-title"
      >
        <header className="modal-header">
          <h2 id="export-dialog-title">Export show</h2>
          <button type="button" className="modal-close" onClick={onClose}>
            Close
          </button>
        </header>

        <p className="modal-lead">
          Download cue lists for lighting desks and SFX controllers. Export-only
          — no live desk GO or hardware arming. {cueCount} cue
          {cueCount === 1 ? "" : "s"} selected.
        </p>

        <section className="export-section" data-testid="export-scope">
          <h3>Songs</h3>
          <ul className="export-scope-list">
            {scopeStats.map((s) => {
              const detail =
                s.id === "song"
                  ? project.songName
                  : s.id === "setlist"
                    ? getActiveSetlist(doc).name
                    : "pool";
              return (
                <li key={s.id}>
                  <label className="export-check">
                    <input
                      type="radio"
                      name="export-scope"
                      checked={scope === s.id}
                      onChange={() => setScope(s.id)}
                      data-testid={`export-scope-${s.id}`}
                    />
                    <span>
                      <strong>{s.label}</strong>
                      <span className="export-desc">
                        {s.id === "project"
                          ? `${s.songs} song${s.songs === 1 ? "" : "s"}`
                          : `${detail} · ${s.songs} song${s.songs === 1 ? "" : "s"}`}{" "}
                        · {s.cues} cue{s.cues === 1 ? "" : "s"}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {multiSong ? (
            <p className="export-desc export-scope-note">
              One folder per song (01_…, 02_…) in a single zip, with
              SETLIST_INDEX.txt. Each song uses its setlist Start TC; grandMA
              sequence and timecode slots count up per song.
            </p>
          ) : null}
        </section>

        <section className="export-section">
          <h3>Formats</h3>
          <ul className="export-format-list">
            {EXPORT_FORMATS.map((fmt) => (
              <li key={fmt.id}>
                <label className="export-check">
                  <input
                    type="checkbox"
                    checked={selected.has(fmt.id)}
                    onChange={() => toggleFormat(fmt.id)}
                  />
                  <span>
                    <strong>{fmt.label}</strong>
                    <span className="export-cert" data-cert={fmt.certification}>
                      {fmt.certification === "certified"
                        ? "Certified format"
                        : "Best-effort"}
                    </span>
                    {fmt.pyroSafety ? (
                      <span className="export-pyro-tag">Planning only</span>
                    ) : null}
                    <span className="export-desc">{fmt.description}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section className="export-section">
          <h3>Departments</h3>
          <ul className="export-dept-list">
            {project.departments.map((d) => (
              <li key={d.id}>
                <label className="export-check">
                  <input
                    type="checkbox"
                    checked={deptIds.has(d.id)}
                    onChange={() => toggleDept(d.id)}
                  />
                  <span
                    className="export-dept-swatch"
                    style={{ background: d.color }}
                    aria-hidden
                  />
                  <span>{d.name}</span>
                </label>
              </li>
            ))}
          </ul>
          <label className="export-check export-option">
            <input
              type="checkbox"
              checked={perDepartment}
              onChange={(e) => setPerDepartment(e.target.checked)}
            />
            <span>
              One file per department (MagicQ / Hog / Avolites / grandMA2 when
              selected)
            </span>
          </label>
        </section>

        {(selected.has("grandma3") || selected.has("grandma2")) && (
          <section className="export-section">
            <h3>grandMA pool slots</h3>
            <p className="export-safety-note">
              File export still writes the grandMA3 macro. Live Timecode-event
              sync is Window → grandMA3 Sync…
            </p>
            <div className="export-ma-fields">
              <label>
                Sequence start
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={sequencePoolStart}
                  onChange={(e) =>
                    setSequencePoolStart(
                      Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                    )
                  }
                />
              </label>
              <label>
                Timecode slot
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={timecodePoolSlot}
                  onChange={(e) =>
                    setTimecodePoolSlot(
                      Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                    )
                  }
                />
              </label>
            </div>
          </section>
        )}

        {needsPyroAck && (
          <section
            className="export-section export-safety"
            aria-label="Pyro and SFX safety notice"
          >
            <p className="safety">{PYRO_SAFETY_COPY}</p>
            <p className="export-safety-note">{PYRO_PLANNING_FIELDS_NOTE}</p>
            {pyroAckRequired ? (
              <label className="export-check export-ack">
                <input
                  type="checkbox"
                  checked={pyroAck}
                  onChange={(e) => setPyroAck(e.target.checked)}
                />
                <span>{PYRO_ACK_LABEL}</span>
              </label>
            ) : (
              <p className="export-ack-stored" role="status">
                Previously acknowledged on this device — {PYRO_ACK_LABEL}
              </p>
            )}
          </section>
        )}

        <footer className="modal-footer">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="primary"
            onClick={onExport}
            disabled={
              selected.size === 0 || cueCount === 0 || pyroAckBlocksExport
            }
          >
            {selected.size > 1 ? "Download zip" : "Download"}
          </button>
        </footer>
      </div>
    </div>
  );
}
