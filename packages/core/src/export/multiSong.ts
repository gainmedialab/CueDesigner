import { activeSlotIndex, getActiveSetlist, projectViewForSong, setlistSlots } from "../song.js";
import type { Project, ProjectView } from "../types.js";
import { buildExportPack, countExportCues } from "./index.js";
import { sanitizeFilename } from "./helpers.js";
import type { ExportFile, ExportFormatId, ExportOptions } from "./types.js";

/**
 * Multi-song export scopes:
 *  - `song`    — the active song only (single-song behaviour, unchanged names)
 *  - `setlist` — every slot of the active setlist, in order (reprises included)
 *  - `project` — every song in the project pool
 *
 * Multi-song packs put each song in its own `NN_Song_Name/` folder so desk
 * imports never collide, plus a `SETLIST_INDEX.txt` running order.
 */
export type ExportScope = "song" | "setlist" | "project";

export const EXPORT_SCOPES: readonly { id: ExportScope; label: string }[] = [
  { id: "song", label: "Active Song" },
  { id: "setlist", label: "Active Setlist" },
  { id: "project", label: "All Project Songs" },
];

export interface ExportScopeEntry {
  /** 1-based position in the exported running order. */
  slot: number;
  songId: string;
  name: string;
  /** Start TC (seconds) the export bakes in as the Show TC offset. */
  tcStartSec: number;
  view: ProjectView;
}

/** Songs a scope covers, as single-song views ready for the exporters. */
export function exportScopeEntries(
  project: Project,
  scope: ExportScope,
): ExportScopeEntry[] {
  if (scope === "song") {
    const view = projectViewForSong(project);
    return [
      {
        slot: Math.max(1, activeSlotIndex(project) + 1),
        songId: view.songId,
        name: view.songName,
        tcStartSec: view.settings.showTcOffsetSec,
        view,
      },
    ];
  }
  const rows =
    scope === "setlist"
      ? setlistSlots(project).map((s) => ({
          song: s.song,
          tcStartSec: s.tcStartSec,
        }))
      : project.songs.map((song) => ({
          song,
          tcStartSec: song.timecode.tcStartSec,
        }));
  return rows.map((row, i) => {
    const base = projectViewForSong(project, row.song.id);
    const view: ProjectView =
      base.settings.showTcOffsetSec === row.tcStartSec
        ? base
        : {
            ...base,
            settings: { ...base.settings, showTcOffsetSec: row.tcStartSec },
          };
    return {
      slot: i + 1,
      songId: row.song.id,
      name: row.song.name,
      tcStartSec: row.tcStartSec,
      view,
    };
  });
}

export function countScopedExportCues(
  project: Project,
  scope: ExportScope,
  departmentIds?: readonly string[],
): number {
  return exportScopeEntries(project, scope).reduce(
    (n, e) => n + countExportCues(e.view, departmentIds),
    0,
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Build desk exports for a scope (see {@link ExportScope}). */
export function buildScopedExportPack(
  project: Project,
  scope: ExportScope,
  formatIds: readonly ExportFormatId[],
  options: ExportOptions = {},
): ExportFile[] {
  const entries = exportScopeEntries(project, scope);
  if (scope === "song") {
    return buildExportPack(entries[0]!.view, formatIds, options);
  }

  const out: ExportFile[] = [];
  const sequenceStride = project.departments.length + 1;
  for (const entry of entries) {
    if (countExportCues(entry.view, options.departmentIds) === 0) continue;
    const view: ProjectView = {
      ...entry.view,
      name: `${project.name} - ${entry.name}`,
    };
    const files = buildExportPack(view, formatIds, {
      ...options,
      sequencePoolStart:
        Math.max(1, Math.floor(options.sequencePoolStart ?? 1)) +
        (entry.slot - 1) * sequenceStride,
      timecodePoolSlot:
        Math.max(1, Math.floor(options.timecodePoolSlot ?? 1)) +
        (entry.slot - 1),
    });
    const folder = `${pad2(entry.slot)}_${sanitizeFilename(entry.name)}`;
    for (const file of files) {
      out.push({ ...file, filename: `${folder}/${file.filename}` });
    }
  }
  if (out.length === 0) return out;

  const lines = [
    `${project.name} — ${scope === "setlist" ? getActiveSetlist(project).name : "All project songs"}`,
    "",
    "slot  start TC (s)  cues  song",
  ];
  for (const e of entries) {
    lines.push(
      `${pad2(e.slot)}    ${e.tcStartSec.toFixed(3).padStart(10)}  ${String(
        countExportCues(e.view, options.departmentIds),
      ).padStart(4)}  ${e.name}`,
    );
  }
  out.push({
    filename: "SETLIST_INDEX.txt",
    mimeType: "text/plain",
    content: `${lines.join("\n")}\n`,
    formatId: formatIds[0]!,
    label: "Setlist index",
  });
  return out;
}
